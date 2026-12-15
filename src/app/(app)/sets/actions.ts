"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/dal";
import { QUESTIONS_TAG } from "@/lib/data/question-cache";
import { draftsSchema, toDbRow, validateDraft } from "@/lib/sets/question";
import { createClient } from "@/lib/supabase/server";
import { isStaff } from "@/lib/auth/roles";

const subjectSchema = z.enum(["japanese", "math", "english", "science", "social", "info", "cross"]);

const metaSchema = z.object({
  title: z.string().trim().min(1, "タイトルを入力してください").max(100, "タイトルは 100 文字以内にしてください"),
  subject: subjectSchema,
  description: z.string().trim().max(500, "説明は 500 文字以内にしてください"),
  isPublic: z.boolean(),
  isPool: z.boolean(),
});

export type CreateSetState = { error?: string };

/** 空の問題集を作って編集画面へ */
export async function createSet(_prev: CreateSetState, formData: FormData): Promise<CreateSetState> {
  const user = await requireUser();
  const parsed = metaSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    subject: formData.get("subject"),
    description: "",
    isPublic: false,
    isPool: false,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("question_sets")
    .insert({
      title: parsed.data.title,
      subject: parsed.data.subject,
      description: "",
      is_public: false,
      is_official_test_pool: false,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error) return { error: "問題集を作成できませんでした。" };
  redirect(`/sets/${data.id}`);
}

export type SaveSetState =
  | { ok: true; count: number; message: string }
  | { ok: false; message: string; rowErrors?: Record<number, string> };

/**
 * 問題集の設定と問題をまとめて保存する。
 * 問題は打鍵できるかをタイピングエンジンで検証してから、DB の save_question_set で一括反映する。
 */
export async function saveSet(setId: string, meta: unknown, drafts: unknown): Promise<SaveSetState> {
  const user = await requireUser();
  const m = metaSchema.safeParse(meta);
  if (!m.success) return { ok: false, message: m.error.issues[0].message };
  if (m.data.isPool && !isStaff(user.role)) {
    return { ok: false, message: "評価テスト用プールにできるのは教員だけです。" };
  }
  const d = draftsSchema.safeParse(drafts);
  if (!d.success) return { ok: false, message: "問題の形式が正しくないか、500 問を超えています。" };

  const rowErrors: Record<number, string> = {};
  d.data.forEach((q, i) => {
    const e = validateDraft(q);
    if (e) rowErrors[i] = e;
  });
  if (Object.keys(rowErrors).length > 0) {
    return { ok: false, message: `${Object.keys(rowErrors).length} 問に直すところがあります。`, rowErrors };
  }

  const supabase = await createClient();
  const { error: metaError, count } = await supabase
    .from("question_sets")
    .update(
      {
        title: m.data.title,
        subject: m.data.subject,
        description: m.data.description,
        // 評価テスト用プールは公開できない（出題が事前に見えてしまうため）
        is_public: m.data.isPool ? false : m.data.isPublic,
        is_official_test_pool: m.data.isPool,
      },
      { count: "exact" },
    )
    // 自分の問題集（管理者は公式問題集も）だけが RLS で更新対象になる
    .eq("id", setId);
  if (metaError || count === 0) return { ok: false, message: "問題集の設定を保存できませんでした。" };

  const { data, error } = await supabase.rpc("save_question_set", {
    p_set_id: setId,
    p_questions: d.data.map(toDbRow),
  });
  if (error) {
    return {
      ok: false,
      message:
        error.code === "23514"
          ? "保存できない文字が含まれる問題があります。読みはひらがなで入力してください。"
          : "問題を保存できませんでした。",
    };
  }
  // 公式問題集（管理者が編集）の変更を出題にすぐ反映する（画面の描き直しも兼ねる）
  updateTag(QUESTIONS_TAG);
  return { ok: true, count: data, message: `${data} 問を保存しました。` };
}

/** 問題集を削除する（自分のもの。管理者は公式問題集も。RLS で制御） */
export async function deleteSet(setId: string): Promise<void> {
  const user = await requireUser();
  const supabase = await createClient();
  await supabase.from("question_sets").delete().eq("id", setId);
  updateTag(QUESTIONS_TAG);
  redirect(user.role === "admin" ? "/admin" : "/sets");
}

import "server-only";

import { requireUser } from "@/lib/auth/dal";
import type { QuestionDraft } from "@/lib/sets/question";
import type { SubjectCode } from "@/lib/subjects";
import { createClient } from "@/lib/supabase/server";

export type MySet = {
  id: string;
  subject: SubjectCode;
  title: string;
  description: string;
  isPublic: boolean;
  isPool: boolean;
  questionCount: number;
  updatedAt: string;
};

/** 自分が作った問題集（新しく更新した順） */
export async function listMySets(): Promise<MySet[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("question_sets")
    .select("id, subject, title, description, is_public, is_official_test_pool, updated_at, questions(count)")
    .eq("created_by", user.id)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`問題集の取得に失敗しました: ${error.message}`);
  return data.map((s) => ({
    id: s.id,
    subject: s.subject,
    title: s.title,
    description: s.description,
    isPublic: s.is_public,
    isPool: s.is_official_test_pool,
    questionCount: s.questions[0]?.count ?? 0,
    updatedAt: s.updated_at,
  }));
}

export type EditableSet = Omit<MySet, "questionCount"> & {
  questions: QuestionDraft[];
  /** 公式問題集（管理者が編集している） */
  isOfficial: boolean;
};

/** 編集できる問題集（自分が作ったもの。管理者は公式問題集・作成者なしの問題集も。それ以外は null） */
export async function getEditableSet(setId: string): Promise<EditableSet | null> {
  const user = await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(setId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("question_sets")
    .select(
      "id, subject, title, description, is_public, is_official, is_official_test_pool, created_by, updated_at, questions(id, display_text, reading_kana, input_type, prompt_hint, explanation, difficulty, unit, sort_order)",
    )
    .eq("id", setId)
    .maybeSingle();
  if (error) throw new Error(`問題集の取得に失敗しました: ${error.message}`);
  if (!data) return null;
  const isOfficial = data.is_official;
  // 管理者は公式問題集と、作成者のアカウントが削除された問題集を編集できる（DB の can_edit_set と同じ条件）
  if (!(data.created_by === user.id || ((isOfficial || data.created_by === null) && user.role === "admin"))) return null;
  return {
    id: data.id,
    subject: data.subject,
    title: data.title,
    description: data.description,
    isPublic: data.is_public,
    isPool: data.is_official_test_pool,
    updatedAt: data.updated_at,
    isOfficial,
    questions: [...data.questions]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((q) => ({
        id: q.id,
        display_text: q.display_text,
        reading_kana: q.reading_kana ?? "",
        input_type: q.input_type,
        prompt_hint: q.prompt_hint ?? "",
        explanation: q.explanation ?? "",
        difficulty: q.difficulty,
        unit: q.unit ?? "",
      })),
  };
}

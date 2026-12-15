"use server";

import { revalidateTag, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/dal";
import { QUESTIONS_TAG } from "@/lib/data/question-cache";
import {
  findExistingForImport,
  getCurriculum,
  getEditorSubjects,
  listCourseQuestions,
  toCourseUnits,
} from "@/lib/data/official-questions";
import { diffImport, parseOfficialCsv, toRpcRows, type Issue } from "@/lib/questions/official-csv";
import { KIND_LABEL } from "@/lib/questions/kinds";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

const MAX_CSV_BYTES = 3 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const importSchema = z.object({
  courseId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/),
  csv: z.string().min(1).max(MAX_CSV_BYTES),
});

export type ImportPreview = {
  ok: boolean;
  message?: string;
  errors: Issue[];
  warnings: Issue[];
  added: Array<{ line: number; unit: string; kind: string; display: string; origin: string }>;
  changed: Array<{ line: number; display: string; fields: Array<{ field: string; before: string; after: string }> }>;
  unchanged: number;
  missing: Array<{ key: string | null; display: string; status: string }>;
};

const empty = (message: string): ImportPreview => ({
  ok: false,
  message,
  errors: [],
  warnings: [],
  added: [],
  changed: [],
  unchanged: 0,
  missing: [],
});

/** CSV を検証して、差分（追加・変更・停止）を返す。DB は変えない */
async function buildDiff(courseIdRaw: string, csvRaw: string) {
  const user = await requireStaff();
  const parsed = importSchema.safeParse({ courseId: courseIdRaw, csv: csvRaw });
  if (!parsed.success) return { error: "科目と CSV を確かめてください（CSV は 3 MB まで）。" } as const;
  const { courseId, csv } = parsed.data;
  const [curriculum, subjects] = await Promise.all([getCurriculum(), getEditorSubjects(user)]);
  const course = curriculum.find((c) => c.id === courseId);
  if (!course) return { error: "科目が見つかりません。" } as const;
  if (!subjects.includes(course.subject)) return { error: "この教科の担当ではありません。管理者に担当教科の設定を依頼してください。" } as const;

  const units = toCourseUnits(course);
  const result = parseOfficialCsv(csv, units);
  const courseNames = new Map(curriculum.map((c) => [c.id, c.name]));
  const [existing, inCourse] = await Promise.all([
    findExistingForImport(
      result.rows.filter((r) => !r.isNew).map((r) => r.key),
      [...new Set(result.rows.map((r) => r.display_text))],
      course.subject,
      courseNames,
    ),
    listCourseQuestions(courseId),
  ]);
  const diff = diffImport(result, existing.byKey, inCourse, existing.sameDisplay, courseId);
  return { diff, course, units } as const;
}

export async function previewImport(courseId: string, csv: string): Promise<ImportPreview> {
  const r = await buildDiff(courseId, csv);
  if ("error" in r) return empty(r.error ?? "");
  const { diff, units } = r;
  const unitName = new Map(units.units.map((u) => [u.id, u.name]));
  return {
    ok: diff.errors.length === 0,
    errors: diff.errors.slice(0, 300),
    warnings: diff.warnings.slice(0, 300),
    added: diff.added.map((a) => ({
      line: a.line,
      unit: unitName.get(a.unit_id) ?? a.unit_id,
      kind: KIND_LABEL[a.kind],
      display: a.display_text,
      origin: a.origin === "ai_draft" ? "AI 下書き" : "先生",
    })),
    changed: diff.changed.map((c) => ({ line: c.row.line, display: c.row.display_text, fields: c.fields })),
    unchanged: diff.unchanged,
    missing: diff.missing.map((m) => ({ key: m.key, display: m.display_text, status: m.status })),
  };
}

export type ApplyResult = { ok: boolean; message: string };

/** CSV を反映する（もう一度すべて検証し、エラーが 1 件でもあれば何も変えない） */
export async function applyImport(courseId: string, csv: string, suspendMissing: boolean): Promise<ApplyResult> {
  const r = await buildDiff(courseId, csv);
  if ("error" in r) return { ok: false, message: r.error ?? "" };
  const { diff, course } = r;
  if (diff.errors.length > 0) return { ok: false, message: `エラーが ${diff.errors.length} 件あるので反映していません。` };
  const rows = toRpcRows([...diff.added, ...diff.changed.map((c) => c.row)]);
  if (rows.length === 0 && !(suspendMissing && diff.missing.length > 0)) {
    return { ok: true, message: "変更はありませんでした。" };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("import_official_questions", {
    p_course_id: course.id,
    p_rows: rows as unknown as Json,
    p_suspend_missing: suspendMissing,
  });
  if (error) {
    const message = error.message.includes("another question set")
      ? "ほかの問題集で使われているキーがあります。キーを消して新しい問題として取り込んでください。"
      : error.message.includes("forbidden")
        ? "この教科の担当ではありません。"
        : `反映に失敗しました（${error.message}）。`;
    return { ok: false, message };
  }
  const res = data as { added: number; updated: number; suspended: number };
  // 停止した問題を生徒の出題からすぐ外す（公開中の問題のキャッシュを作り直す。画面の描き直しも兼ねる）
  updateTag(QUESTIONS_TAG);
  return {
    ok: true,
    message: `${course.name}: 追加 ${res.added} 問・変更 ${res.updated} 問・停止 ${res.suspended} 問。追加・変更した問題は「確認待ち」になりました。`,
  };
}

const reviewSchema = z.object({
  ids: z.array(z.string().regex(UUID_RE)).min(1).max(500),
  action: z.enum(["publish", "reject", "suspend"]),
  note: z.string().trim().max(500).optional(),
});

/** 公開・差し戻し・停止 */
export async function reviewQuestions(
  ids: string[],
  action: "publish" | "reject" | "suspend",
  note?: string,
): Promise<ApplyResult> {
  await requireStaff();
  const parsed = reviewSchema.safeParse({ ids, action, note });
  if (!parsed.success) return { ok: false, message: "対象の問題を選んでください。" };
  if (parsed.data.action === "reject" && !parsed.data.note) return { ok: false, message: "差し戻す理由を書いてください。" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("review_questions", {
    p_ids: parsed.data.ids,
    p_action: parsed.data.action,
    p_note: parsed.data.note,
  });
  if (error) {
    return { ok: false, message: error.message.includes("forbidden") ? "担当教科の問題だけ確認できます。" : "保存に失敗しました。" };
  }
  // 公開・停止を生徒の出題にすぐ反映する。
  // updateTag だと確認画面そのものも描き直して 1 問ずつの操作が止まるため、サーバーのキャッシュだけを捨てる
  // （expire: 1 = 1 秒後の読み込みからは必ず新しい内容。0 にすると updateTag と同じく画面を描き直す）
  revalidateTag(QUESTIONS_TAG, { expire: 1 });
  const label = { publish: "公開しました", reject: "差し戻しました", suspend: "停止しました" }[parsed.data.action];
  return { ok: true, message: `${data} 問を${label}。` };
}

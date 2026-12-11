"use server";

import { refresh } from "next/cache";
import { writeAudit } from "@/lib/accounts/audit";
import { requireStaff } from "@/lib/auth/dal";
import { toFieldErrors, type FormState } from "@/lib/auth/validation";
import { examFormSchema } from "@/lib/evaluation/exams";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELDS = ["title", "subject", "timeLimitSec", "opensAt", "closesAt", "maxAttempts", "scorePolicy"] as const;

/** 評価テストの実施回を作る（担任のクラスだけ。RLS でも確認する） */
export async function createExam(classId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireStaff();
  const values = Object.fromEntries(FIELDS.map((k) => [k, String(formData.get(k) ?? "")]));
  if (!UUID_RE.test(classId)) return { status: "error", message: "クラスが見つかりません。", values };
  const parsed = examFormSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  const v = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("evaluation_exams")
    .insert({
      class_id: classId,
      created_by: user.id,
      title: v.title,
      subject: v.subject === "all" ? null : v.subject,
      time_limit_sec: v.timeLimitSec,
      opens_at: v.opensAt,
      closes_at: v.closesAt,
      max_attempts: v.maxAttempts,
      score_policy: v.scorePolicy,
    })
    .select("id")
    .single();
  if (error) return { status: "error", message: "実施回を作成できませんでした。", values };

  await writeAudit(user, "create_exam", 1, { exam_id: data.id, class_id: classId, title: v.title });
  refresh();
  return { status: "success", message: `実施回「${v.title}」を作成しました。` };
}

/** 実施回を削除する（受験記録は「練習の評価テスト」として残る） */
export async function deleteExam(examId: string): Promise<void> {
  const user = await requireStaff();
  if (!UUID_RE.test(examId)) return;
  const supabase = await createClient();
  const { data } = await supabase.from("evaluation_exams").delete().eq("id", examId).select("id, title");
  if (data?.length) await writeAudit(user, "delete_exam", 1, { exam_id: examId, title: data[0].title });
  refresh();
}

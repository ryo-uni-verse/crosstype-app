import "server-only";
import { getCurrentUser } from "@/lib/auth/dal";
import { isStaff } from "@/lib/auth/roles";
import type { Period, PeriodSummaryRow } from "@/lib/analytics/period-summary";
import { createClient } from "@/lib/supabase/server";

export type PeriodSummary = { className: string; rows: PeriodSummaryRow[] } | { className: string; rows: null; error: string };

const n = (v: number | string | null) => (v === null ? null : Number(v));

/**
 * 担任クラスの期間の集計（get_class_period_summary を 1 回呼ぶ）。担任でなければ null。
 * DB の更新（Step 2-D）の前なら rows: null とエラーの説明を返す。
 */
export async function getClassPeriodSummary(classId: string, period: Period): Promise<PeriodSummary | null> {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role) || !/^[0-9a-f-]{36}$/i.test(classId)) return null;
  const supabase = await createClient();
  const { data: cls } = await supabase.from("classes").select("name, teacher_id").eq("id", classId).maybeSingle();
  if (!cls || cls.teacher_id !== user.id) return null;
  const { data, error } = await supabase.rpc("get_class_period_summary", { p_class_id: classId, p_from: period.from, p_to: period.to });
  if (error) {
    return {
      className: cls.name,
      rows: null,
      error: error.code === "PGRST202" ? "データベースの更新（Step 2-D）がまだのため集計できません。" : "集計できませんでした。期間を確認してください。",
    };
  }
  return {
    className: cls.name,
    rows: (data ?? []).map((r) => ({
      ...r,
      total_keys: Number(r.total_keys),
      exam_effective_wpm: n(r.exam_effective_wpm),
      exam_wpm: n(r.exam_wpm),
      exam_accuracy: n(r.exam_accuracy),
    })),
  };
}

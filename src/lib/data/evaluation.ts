import "server-only";

import { evaluationReportSchema, type EvaluationReport } from "@/lib/evaluation/report";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

/** 評価レポート（本人・担任のみ。それ以外・存在しない受験は null） */
export async function getEvaluationReport(attemptId: string): Promise<EvaluationReport | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(attemptId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_evaluation_report", { p_attempt_id: attemptId });
  if (error) throw new Error(`評価レポートの取得に失敗しました: ${error.message}`);
  if (data === null) return null;
  const parsed = evaluationReportSchema.safeParse(data);
  if (!parsed.success) throw new Error("評価レポートの形式が正しくありません");
  return parsed.data;
}

export type AttemptSummary = {
  id: string;
  subject: Enums<"subject_code"> | null;
  timeLimitSec: number;
  status: Enums<"attempt_status">;
  startedAt: string;
  leaveCount: number;
  rank: Enums<"eval_rank"> | null;
  effectiveWpm: number | null;
  accuracy: number | null;
};

/** 自分の受験履歴（新しい順） */
export async function listMyAttempts(userId: string, limit = 10): Promise<AttemptSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("evaluation_attempts")
    .select(
      "id, subject, time_limit_sec, status, started_at, leave_count, play_sessions!evaluation_attempts_play_session_fkey(eval_rank, effective_wpm, accuracy)",
    )
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`受験履歴の取得に失敗しました: ${error.message}`);
  return (data ?? []).map((r) => {
    const s = r.play_sessions;
    return {
      id: r.id,
      subject: r.subject,
      timeLimitSec: r.time_limit_sec,
      status: r.status,
      startedAt: r.started_at,
      leaveCount: r.leave_count,
      rank: s?.eval_rank ?? null,
      effectiveWpm: s ? Number(s.effective_wpm) : null,
      accuracy: s ? Number(s.accuracy) : null,
    };
  });
}

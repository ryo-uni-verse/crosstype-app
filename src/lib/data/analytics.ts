import "server-only";

import { cache } from "react";
import type { DailyRow } from "@/lib/analytics/growth";
import type { KeyStatRow } from "@/lib/analytics/heatmap";
import type { MasteryRow } from "@/lib/analytics/mastery";
import { requireUser } from "@/lib/auth/dal";
import type { SessionMode, PlayFormat } from "@/lib/game/modes";
import type { SubjectCode } from "@/lib/subjects";
import { createClient } from "@/lib/supabase/server";
import { isStaff } from "@/lib/auth/roles";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AnalyticsTarget = { id: string; displayName: string; isSelf: boolean };

/**
 * 分析の対象。自分、または担任しているクラスの生徒（RLS で見えるプロフィールだけ）。
 * 見えない生徒を指定したときは null。
 */
export const resolveTarget = cache(async (studentId?: string | null): Promise<AnalyticsTarget | null> => {
  const user = await requireUser();
  if (!studentId || studentId === user.id) return { id: user.id, displayName: user.displayName, isSelf: true };
  if (!isStaff(user.role) || !UUID_RE.test(studentId)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, display_name").eq("id", studentId).maybeSingle();
  return data ? { id: data.id, displayName: data.display_name, isSelf: false } : null;
});

export async function getDailyProgress(userId: string, days = 365): Promise<DailyRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_daily_progress", { p_user_id: userId, p_days: days });
  if (error) throw new Error(`成長の記録の取得に失敗しました: ${error.message}`);
  return data.map((r) => ({
    day: r.day,
    plays: Number(r.plays),
    correctKeys: Number(r.correct_keys),
    misses: Number(r.misses),
    durationSec: Number(r.duration_sec),
    bestEffectiveWpm: Number(r.best_effective_wpm ?? 0),
  }));
}

export type SessionRow = {
  id: string;
  createdAt: string;
  mode: SessionMode;
  format: PlayFormat;
  subject: SubjectCode | null;
  durationSec: number;
  correctKeys: number;
  missCount: number;
  maxCombo: number;
  questionsAnswered: number;
  wpm: number;
  accuracy: number;
  effectiveWpm: number;
  xpGained: number;
  isEvaluation: boolean;
  evalRank: string | null;
  tabBlurCount: number;
  timeSeriesWpm: number[];
};

const SESSION_COLUMNS =
  "id, created_at, mode, format, subject, duration_sec, correct_keys, miss_count, max_combo, questions_answered, wpm, accuracy, effective_wpm, xp_gained, is_evaluation_test, eval_rank, tab_blur_count, time_series_wpm";

/** プレイ履歴（新しい順） */
export async function getSessions(userId: string, limit: number): Promise<SessionRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("play_sessions")
    .select(SESSION_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`プレイ履歴の取得に失敗しました: ${error.message}`);
  return data.map((r) => ({
    id: r.id,
    createdAt: r.created_at,
    mode: r.mode,
    format: r.format,
    subject: r.subject,
    durationSec: Number(r.duration_sec),
    correctKeys: r.correct_keys,
    missCount: r.miss_count,
    maxCombo: r.max_combo,
    questionsAnswered: r.questions_answered,
    wpm: Number(r.wpm),
    accuracy: Number(r.accuracy),
    effectiveWpm: Number(r.effective_wpm),
    xpGained: r.xp_gained,
    isEvaluation: r.is_evaluation_test,
    evalRank: r.eval_rank,
    tabBlurCount: r.tab_blur_count,
    timeSeriesWpm: Array.isArray(r.time_series_wpm) ? r.time_series_wpm.map(Number) : [],
  }));
}

export async function getSubjectMastery(userId: string): Promise<MasteryRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_subject_mastery", { p_user_id: userId });
  if (error) throw new Error(`教科別習熟度の取得に失敗しました: ${error.message}`);
  return data.map((r) => ({
    subject: r.subject,
    totalQuestions: Number(r.total_questions),
    practicedQuestions: Number(r.practiced_questions),
    attempts: Number(r.attempts),
    wrongAttempts: Number(r.wrong_attempts),
  }));
}

export async function getKeyStats(userId: string): Promise<KeyStatRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_key_stats")
    .select("key_char, hit_count, miss_count, latency_samples, total_latency_ms")
    .eq("user_id", userId)
    .order("key_char");
  if (error) throw new Error(`キー別統計の取得に失敗しました: ${error.message}`);
  return data.map((r) => ({
    key: r.key_char,
    hits: Number(r.hit_count),
    misses: Number(r.miss_count),
    latencySamples: Number(r.latency_samples),
    totalLatencyMs: Number(r.total_latency_ms),
  }));
}

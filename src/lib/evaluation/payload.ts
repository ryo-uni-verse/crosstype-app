import { z } from "zod";
import type { GameResult } from "@/lib/game/session";

/**
 * submit_evaluation_test に送る値。教科・形式などは DB が受験記録から決めるので送らない。
 * 問題別結果は出題した問題のものだけが DB に残る。
 */
export const evaluationPayloadSchema = z
  .object({
    mode: z.literal("evaluation"),
    format: z.literal("learning"),
    evaluation_attempt_id: z.guid(),
    duration_sec: z.number().positive().max(1805),
    correct_keys: z.number().int().min(0),
    miss_count: z.number().int().min(0),
    max_combo: z.number().int().min(0),
    questions_answered: z.number().int().min(0),
    first_try_correct: z.literal(0),
    no_miss_questions: z.number().int().min(0),
    score: z.number().int().min(0).max(10_000_000),
    tab_blur_count: z.number().int().min(0).max(10_000),
    time_series_wpm: z.array(z.number().min(0).max(1000)).max(182),
    key_stats: z
      .array(
        z.object({
          key: z.string().min(1).max(16),
          hits: z.number().int().min(0),
          misses: z.number().int().min(0),
          latency_samples: z.number().int().min(0),
          total_latency_ms: z.number().int().min(0),
        }),
      )
      .max(300),
    question_stats: z
      .array(
        z.object({
          question_id: z.guid(),
          misses: z.number().int().min(0),
          hint_level: z.literal(0),
          first_try: z.literal(false),
          completed: z.boolean(),
          correct_keys: z.number().int().min(0),
          elapsed_ms: z.number().int().min(0),
        }),
      )
      .max(500),
    /** 打鍵の間隔（ms）。機械的に一定すぎる入力の検出に使う */
    key_intervals: z.array(z.number().int().min(0).max(60_000)).max(5000),
    /** スクリプトが作ったキー入力（isTrusted = false）の数。入力には使わない */
    synthetic_keys: z.number().int().min(0).max(100_000),
  })
  .refine((p) => p.max_combo <= p.correct_keys && p.questions_answered <= p.correct_keys, {
    message: "inconsistent counters",
  });

export type EvaluationPayload = z.infer<typeof evaluationPayloadSchema>;

export function buildEvaluationPayload(
  result: GameResult,
  attemptId: string,
  leaveCount: number,
  integrity: { keyIntervals: readonly number[]; syntheticKeys: number } = { keyIntervals: [], syntheticKeys: 0 },
): EvaluationPayload {
  const m = result.metrics;
  return {
    mode: "evaluation",
    format: "learning",
    evaluation_attempt_id: attemptId,
    duration_sec: Math.max(0.01, Math.round(m.elapsedMs / 10) / 100),
    correct_keys: m.correct,
    miss_count: m.misses,
    max_combo: m.maxCombo,
    questions_answered: result.questionsAnswered,
    first_try_correct: 0,
    no_miss_questions: result.noMissQuestions,
    score: result.score,
    tab_blur_count: leaveCount,
    time_series_wpm: result.timeSeriesWpm,
    key_stats: result.keyStats,
    question_stats: result.questionAttempts.map((q) => ({
      question_id: q.question_id,
      misses: q.misses,
      hint_level: 0,
      first_try: false,
      completed: q.completed,
      correct_keys: q.correct_keys,
      elapsed_ms: q.elapsed_ms,
    })),
    key_intervals: integrity.keyIntervals.slice(0, 5000).map((v) => Math.min(60_000, Math.max(0, Math.round(v)))),
    synthetic_keys: Math.min(100_000, integrity.syntheticKeys),
  };
}

/** start_evaluation_test の戻り値 */
export const startResultSchema = z.object({
  attempt_id: z.string(),
  time_limit_sec: z.number(),
  questions: z.array(
    z.object({
      id: z.string(),
      display_text: z.string(),
      reading_kana: z.string().nullable(),
      input_type: z.enum(["romaji", "english", "code"]),
      difficulty: z.number(),
    }),
  ),
  /** 実施回の固定の出題: 全員同じ順で、最後まで打ったら先頭からくり返す（8-C） */
  repeat: z.boolean().optional(),
});

/** 受験時間の選択肢（秒） */
export const TEST_TIME_OPTIONS = [60, 180, 300] as const;
export type TestTimeLimit = (typeof TEST_TIME_OPTIONS)[number];

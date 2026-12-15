import { z } from "zod";
import { GAME_MODES } from "./modes";
import type { GameResult } from "./session";

/**
 * submit_play_session に送る値（クライアントで組み立て、Server Action で検証する）。
 * WPM・正確率・XP などはサーバーが計算するので送らない。DB 側でも同じ範囲を検証している。
 */
const subjectSchema = z.enum(["japanese", "math", "english", "science", "social", "info", "cross"]);

export const playPayloadSchema = z
  .object({
    mode: z.enum(GAME_MODES),
    format: z.enum(["learning", "quiz"]),
    subject: subjectSchema.nullable(),
    question_set_id: z.guid().nullable(),
    /** プレイ開始時にサーバーが発行した ID（start_play_session）。1 回の保存にだけ使える */
    play_token: z.guid(),
    duration_sec: z.number().positive().max(7200),
    correct_keys: z.number().int().min(0),
    miss_count: z.number().int().min(0),
    max_combo: z.number().int().min(0),
    questions_answered: z.number().int().min(0),
    first_try_correct: z.number().int().min(0),
    no_miss_questions: z.number().int().min(0),
    score: z.number().int().min(0).max(10_000_000),
    cleared: z.boolean(),
    time_series_wpm: z.array(z.number().min(0).max(1000)).max(721),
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
          hint_level: z.number().int().min(0).max(3),
          /** 学習形式で隠して出した度合い（8-B-2）。サーバーが段階から計算し直す */
          fade: z.number().int().min(0).max(2).default(0),
          first_try: z.boolean(),
          completed: z.boolean(),
        }),
      )
      .max(2000),
  })
  .refine((p) => p.max_combo <= p.correct_keys && p.questions_answered <= p.correct_keys, {
    message: "inconsistent counters",
  });

export type PlayPayload = z.infer<typeof playPayloadSchema>;

/** 保存に値するプレイか（1 打鍵もしていない・1 秒未満は保存しない） */
export function isSavable(result: GameResult): boolean {
  return result.metrics.correct > 0 && result.metrics.elapsedMs >= 1000;
}

export function buildPayload(
  result: GameResult,
  meta: {
    mode: PlayPayload["mode"];
    format: PlayPayload["format"];
    subject: PlayPayload["subject"];
    questionSetId: string | null;
    playToken: string;
  },
): PlayPayload {
  const m = result.metrics;
  return {
    mode: meta.mode,
    format: meta.format,
    subject: meta.subject,
    question_set_id: meta.questionSetId,
    play_token: meta.playToken,
    duration_sec: Math.max(0.01, Math.round(m.elapsedMs / 10) / 100),
    correct_keys: m.correct,
    miss_count: m.misses,
    max_combo: m.maxCombo,
    questions_answered: result.questionsAnswered,
    first_try_correct: result.firstTryCorrect,
    no_miss_questions: result.noMissQuestions,
    score: result.score,
    cleared: result.cleared,
    time_series_wpm: result.timeSeriesWpm,
    key_stats: result.keyStats,
    question_stats: result.questionAttempts.map((a) => ({ ...a, fade: a.fade ?? 0 })),
  };
}

/** submit_practice_session（submit_play_session）の戻り値 */
export const submitResultSchema = z.object({
  session_id: z.string(),
  wpm: z.coerce.number(),
  accuracy: z.coerce.number(),
  effective_wpm: z.coerce.number(),
  xp_gained: z.number(),
  bonus_xp: z.number(),
  cleared: z.boolean(),
  xp_total: z.coerce.number(),
  level: z.number(),
  level_up: z.boolean(),
  streak_days: z.number(),
  achievements: z.array(
    z.object({ code: z.string(), name: z.string(), description: z.string(), is_title: z.boolean() }),
  ),
  /** flagged = 実効WPM が人の上限を超えたため、確認が済むまでランキングに載らない */
  ranking_status: z.enum(["ok", "flagged"]).default("ok"),
  /** 間隔反復の更新結果（問題ごと）。due_in = 次の復習まであと何日 */
  srs: z
    .array(
      z.object({
        question_id: z.string(),
        stage: z.number(),
        previous_stage: z.number(),
        due_on: z.string().nullable(),
        due_in: z.number().nullable(),
        /** 今回のプレイで卒業した（8-B-1 より前の DB では付かない） */
        graduated: z.boolean().default(false),
      }),
    )
    .default([]),
  /** 今日の復習の進み具合（復習モードのときだけ。8-B-1 より前の DB では付かない） */
  review: z
    .object({
      limit: z.number(),
      answered: z.number(),
      remaining: z.number(),
      due: z.number(),
      cleared: z.boolean(),
    })
    .nullable()
    .default(null),
});

export type SubmitResult = z.infer<typeof submitResultSchema>;

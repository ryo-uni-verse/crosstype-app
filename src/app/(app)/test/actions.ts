"use server";

import { z } from "zod";
import { requireSession } from "@/lib/auth/dal";
import { evaluationPayloadSchema, startResultSchema, TEST_TIME_OPTIONS } from "@/lib/evaluation/payload";
import type { GameQuestion } from "@/lib/game/session";
import { createClient } from "@/lib/supabase/server";

const startSchema = z.object({
  subject: z.enum(["japanese", "math", "english", "science", "social", "info"]).nullable(),
  timeLimitSec: z.union(TEST_TIME_OPTIONS.map((t) => z.literal(t))),
});

export type StartEvaluationState =
  | { ok: true; attemptId: string; timeLimitSec: number; questions: GameQuestion[]; repeat: boolean }
  | { ok: false; message: string };

/**
 * 評価テストを始める。出題はサーバー（start_evaluation_test）がランダム・層化抽出して固定する。
 * 受験中の別の受験は「中断」として記録に残る。
 */
export async function startEvaluation(input: unknown): Promise<StartEvaluationState> {
  await requireSession();
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "教科と制限時間を選んでください。" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_evaluation_test", {
    p_subject: parsed.data.subject ?? undefined,
    p_time_limit_sec: parsed.data.timeLimitSec,
  });
  if (error) {
    return {
      ok: false,
      message:
        error.code === "P0002"
          ? "この教科の評価テスト用の問題がまだ登録されていません。"
          : "テストを開始できませんでした。通信状態を確認して、もう一度お試しください。",
    };
  }
  return toStartState(data);
}

/**
 * 実施回（評定用）で受験を始める。期間・回数はサーバー（start_exam_attempt）が確かめる。
 * 出題は実施回を作ったときに固定したもの（全員同じ問題・同じ順番。Phase 8-C）。
 */
export async function startExam(examId: unknown): Promise<StartEvaluationState> {
  await requireSession();
  const id = z.guid().safeParse(examId);
  if (!id.success) return { ok: false, message: "実施回を選んでください。" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_exam_attempt", { p_exam_id: id.data });
  if (error) {
    const message =
      error.hint === "closed"
        ? "この実施回は受験期間外です。"
        : error.hint === "limit"
          ? "この実施回で受験できる回数を使い切りました。"
          : error.code === "P0002"
            ? "実施回が見つかりません。"
            : "テストを開始できませんでした。通信状態を確認して、もう一度お試しください。";
    return { ok: false, message };
  }
  return toStartState(data);
}

function toStartState(data: unknown): StartEvaluationState {
  const result = startResultSchema.safeParse(data);
  if (!result.success) return { ok: false, message: "出題を読み取れませんでした。" };
  return {
    ok: true,
    attemptId: result.data.attempt_id,
    timeLimitSec: result.data.time_limit_sec,
    repeat: result.data.repeat ?? false,
    questions: result.data.questions.map((q) => ({
      id: q.id,
      displayText: q.display_text,
      readingKana: q.reading_kana,
      promptHint: null,
      explanation: null,
      inputType: q.input_type,
      difficulty: q.difficulty,
    })),
  };
}

const eventSchema = z.object({
  attemptId: z.guid(),
  kind: z.enum(["hidden", "blur", "return", "paste"]),
  awayMs: z.number().int().min(0).max(3_600_000).optional(),
});

/** 受験中の画面離脱・復帰を記録する（時刻はサーバーが付ける）。戻り値はサーバー上の離脱回数 */
export async function logEvaluationEvent(input: unknown): Promise<{ ok: boolean; leaveCount?: number }> {
  await requireSession();
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("log_evaluation_event", {
    p_attempt_id: parsed.data.attemptId,
    p_kind: parsed.data.kind,
    p_away_ms: parsed.data.awayMs,
  });
  if (error) return { ok: false };
  return { ok: true, leaveCount: data };
}

export type SubmitEvaluationState = { ok: true; attemptId: string } | { ok: false; message: string; retryable: boolean };

/** 評価テストを提出する。速度・正確率・ランクの計算と検証は DB の submit_evaluation_test が行う */
export async function submitEvaluation(input: unknown): Promise<SubmitEvaluationState> {
  await requireSession();
  const parsed = evaluationPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "記録の形式が正しくないため提出できませんでした。", retryable: false };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_evaluation_test", { p: parsed.data });
  if (error) {
    return error.code === "22023"
      ? { ok: false, message: "記録の内容が不正、または提出済み・時間切れと判定されたため提出できませんでした。", retryable: false }
      : { ok: false, message: "提出に失敗しました。通信状態を確認して、もう一度お試しください。", retryable: true };
  }
  // 提出後は結果の画面へ移る（router.replace）ので、ここで今の画面を描き直さない
  return { ok: true, attemptId: parsed.data.evaluation_attempt_id };
}

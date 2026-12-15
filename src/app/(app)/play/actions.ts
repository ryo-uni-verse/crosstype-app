"use server";

import { requireSession } from "@/lib/auth/dal";
import { playPayloadSchema, submitResultSchema, type SubmitResult } from "@/lib/game/payload";
import { createClient } from "@/lib/supabase/server";

/**
 * プレイ開始をサーバーに記録し、保存用の ID を受け取る。
 * 保存時にサーバーが「開始からの経過時間」と申告されたプレイ時間を比べ、同じ ID での二重保存も防ぐ。
 */
export async function startPlay(): Promise<string | null> {
  await requireSession();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_play_session");
  return error || typeof data !== "string" ? null : data;
}

export type SubmitPlayState =
  | { ok: true; result: SubmitResult }
  /** retryable: 通信や DB の一時的な失敗で、同じ内容をあとで送り直せば保存できる見込みがある */
  | { ok: false; message: string; retryable: boolean };

/**
 * プレイ結果を保存する。値の検証と WPM・XP・実績の計算は DB の submit_practice_session が行う
 * （クライアントから成績を直接書き込む経路はない）。
 */
export async function submitPlay(input: unknown): Promise<SubmitPlayState> {
  await requireSession();
  const parsed = playPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "記録の形式が正しくないため保存できませんでした。", retryable: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_practice_session", { p: parsed.data });
  if (error) {
    // 22023: 内容が不正・保存用の ID が使用済み（送り直しても通らない）
    if (error.code === "22023") {
      return { ok: false, message: "記録の内容が不正と判定されたため保存できませんでした。", retryable: false };
    }
    return { ok: false, message: "記録の保存に失敗しました。通信状態を確認して、もう一度お試しください。", retryable: true };
  }

  const result = submitResultSchema.safeParse(data);
  if (!result.success) {
    return { ok: false, message: "保存結果を読み取れませんでした。", retryable: false };
  }
  return { ok: true, result: result.data };
}

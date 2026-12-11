"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth/dal";
import { playPayloadSchema, submitResultSchema, type SubmitResult } from "@/lib/game/payload";
import { createClient } from "@/lib/supabase/server";

/**
 * プレイ開始をサーバーに記録し、保存用の ID を受け取る。
 * 保存時にサーバーが「開始からの経過時間」と申告されたプレイ時間を比べ、同じ ID での二重保存も防ぐ。
 */
export async function startPlay(): Promise<string | null> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_play_session");
  return error || typeof data !== "string" ? null : data;
}

export type SubmitPlayState = { ok: true; result: SubmitResult } | { ok: false; message: string };

/**
 * プレイ結果を保存する。値の検証と WPM・XP・実績の計算は DB の submit_practice_session が行う
 * （クライアントから成績を直接書き込む経路はない）。
 */
export async function submitPlay(input: unknown): Promise<SubmitPlayState> {
  await requireUser();
  const parsed = playPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "記録の形式が正しくないため保存できませんでした。" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_practice_session", { p: parsed.data });
  if (error) {
    const message =
      error.code === "22023"
        ? "記録の内容が不正と判定されたため保存できませんでした。"
        : "記録の保存に失敗しました。通信状態を確認して、もう一度お試しください。";
    return { ok: false, message };
  }

  const result = submitResultSchema.safeParse(data);
  if (!result.success) {
    return { ok: false, message: "保存結果を読み取れませんでした。" };
  }
  // ヘッダーのレベル・XP 表示などを最新にする
  refresh();
  return { ok: true, result: result.data };
}

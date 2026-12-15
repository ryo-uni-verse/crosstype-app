"use client";

import { useEffect } from "react";
import { submitPlay, type SubmitPlayState } from "@/app/(app)/play/actions";
import {
  addPendingSave,
  listPendingSaves,
  lockSave,
  removePendingSave,
  unlockSave,
} from "@/lib/game/pending-saves";
import type { SubmitResult } from "@/lib/game/payload";
import { useLiveXp } from "@/stores/live-xp-store";

/** 保存待ちの記録が保存できたときに出すイベント（結果画面が受け取って表示を切り替える） */
export const PENDING_SAVED_EVENT = "crosstype:pending-saved";
export type PendingSavedDetail = { token: string; result: SubmitResult };

/** 自動で送り直す間隔 */
const RETRY_INTERVAL_MS = 60_000;

/**
 * 記録を 1 件送る。結果画面と自動の送り直しの両方から使う。
 * - 保存できた / 送り直しても通らない → 保存待ちから外す
 * - 通信の失敗など → 保存待ちに残す（userId が分かれば加える）
 * 同じ記録をすでに送信中なら何もせず "busy" を返す。
 */
export async function sendPlay(
  token: string,
  payload: Record<string, unknown>,
  userId: string | null,
): Promise<SubmitPlayState | "busy"> {
  if (!lockSave(token)) return "busy";
  try {
    const res: SubmitPlayState = await submitPlay(payload).catch(() => ({
      ok: false as const,
      message: "記録の保存に失敗しました。通信状態を確認して、もう一度お試しください。",
      retryable: true,
    }));
    if (res.ok) {
      removePendingSave(token);
      useLiveXp.getState().report(res.result.xp_total);
      window.dispatchEvent(new CustomEvent<PendingSavedDetail>(PENDING_SAVED_EVENT, { detail: { token, result: res.result } }));
    } else if (!res.retryable) {
      removePendingSave(token);
    } else if (userId) {
      addPendingSave({ token, userId, at: Date.now(), payload });
    }
    return res;
  } finally {
    unlockSave(token);
  }
}

/** このユーザーの保存待ちを古い順に送る */
export async function flushPendingSaves(userId: string) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  for (const entry of listPendingSaves(userId)) {
    const res = await sendPlay(entry.token, entry.payload, userId);
    // まだつながらないなら、残りも今は送らない
    if (res !== "busy" && !res.ok && res.retryable) return;
  }
}

/** ログイン後の画面に 1 つ置く: 開いたとき・通信が戻ったとき・1 分ごとに保存待ちを送り直す */
export function PendingSavesSync({ userId }: { userId: string }) {
  useEffect(() => {
    const flush = () => void flushPendingSaves(userId);
    flush();
    window.addEventListener("online", flush);
    const timer = window.setInterval(flush, RETRY_INTERVAL_MS);
    return () => {
      window.removeEventListener("online", flush);
      window.clearInterval(timer);
    };
  }, [userId]);
  return null;
}

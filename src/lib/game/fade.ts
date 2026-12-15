import type { GameMode, PlayFormat, SessionMode } from "./modes";
import { isQuizQuestion } from "./quiz";

/**
 * 段階的フェードアウト（Phase 8-B-2）: 学習形式で、問題ごとの記憶の段階に合わせて答えを隠す。
 *   0 = 全部見せる（未学習・段階 0）
 *   1 = 頭文字＋伏せ字（段階 1〜2）。読み・ローマ字の打鍵ガイドも隠す
 *   2 = お題・解説だけ（段階 3 以上。思い出して打つ）
 * Enter キー・「ヒント」ボタンで 1 文字ずつめくれる。1 文字でもめくると「ヒントあり」として記録する。
 * どの表示で出したかはサーバーが段階から計算し直し、ブラウザの申告より有利には扱わない（DB の apply_srs）。
 */
export type FadeLevel = 0 | 1 | 2;

/** 隠す対象のモード（計測モード・RPG バトル・評価テストは速さを測るので隠さない） */
export const FADE_MODES = ["precision", "endless", "weakness", "review"] as const satisfies readonly GameMode[];

export function fadeLevelForStage(stage: number): FadeLevel {
  if (stage >= 3) return 2;
  if (stage >= 1) return 1;
  return 0;
}

/** 隠せる問題か（クイズにできる問題と同じ。年代はまとめて打つ形なので対象外） */
export function isFadeable(q: Parameters<typeof isQuizQuestion>[0] & { layout?: { type: string } }): boolean {
  return isQuizQuestion(q) && q.layout?.type !== "year";
}

/** このモード・形式で隠すか */
export function fadeApplies(mode: SessionMode, format: PlayFormat): boolean {
  return format === "learning" && (FADE_MODES as readonly string[]).includes(mode);
}

/** 見せている文字数（頭文字 + めくった数） */
export function fadeShownChars(fade: FadeLevel, revealed: number): number {
  return fade === 0 ? Infinity : (fade === 1 ? 1 : 0) + revealed;
}

/** 問題の並びに合わせた段階の列（1 問 1 文字。"0"〜"5"）を読む。足りない分は 0 */
export function stageAt(stages: string | undefined, index: number): number {
  const c = stages?.charCodeAt(index);
  return c !== undefined && c >= 48 && c <= 53 ? c - 48 : 0;
}

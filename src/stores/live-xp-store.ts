"use client";

import { create } from "zustand";

/**
 * プレイ直後の XP をヘッダーに出すための小さな置き場。
 * 以前は保存のあとにページ全体をサーバーで描き直して（refresh）ヘッダーを更新していたが、
 * そのたびに問題データまで送り直していたため、保存結果の XP をここに入れてヘッダーだけを更新する。
 * 別のユーザーの値を出さないよう、ユーザー ID と組にして持つ。
 */
type LiveXp = {
  userId: string | null;
  xp: number | null;
  /** ヘッダーが、いま表示しているユーザーを知らせる */
  bind: (userId: string) => void;
  /** 保存結果の累積 XP（いまのユーザーのもの） */
  report: (xp: number) => void;
};

export const useLiveXp = create<LiveXp>()((set) => ({
  userId: null,
  xp: null,
  bind: (userId) => set((s) => (s.userId === userId ? s : { userId, xp: null })),
  report: (xp) => set((s) => (s.userId ? { xp: Math.max(xp, s.xp ?? 0) } : s)),
}));

/** サーバーが描いた XP と、プレイ直後に受け取った XP の新しいほう（XP は減らない） */
export function currentXp(serverXp: number, live: { userId: string | null; xp: number | null }, userId: string): number {
  return live.userId === userId && live.xp !== null ? Math.max(serverXp, live.xp) : serverXp;
}

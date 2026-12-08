import "server-only";

import { requireUser } from "@/lib/auth/dal";
import type { GameMode, PlayFormat } from "@/lib/game/modes";
import type { SubjectCode } from "@/lib/subjects";
import { createClient } from "@/lib/supabase/server";

export type RecentPlay = {
  id: string;
  mode: GameMode | "evaluation";
  format: PlayFormat;
  subject: SubjectCode | null;
  effectiveWpm: number;
  accuracy: number;
  score: number;
  cleared: boolean;
  xpGained: number;
  createdAt: string;
};

/** 自分の最近のプレイ */
export async function listRecentPlays(limit = 5): Promise<RecentPlay[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("play_sessions")
    .select("id, mode, format, subject, effective_wpm, accuracy, score, cleared, xp_gained, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error("プレイ履歴の取得に失敗しました");
  return data.map((r) => ({
    id: r.id,
    mode: r.mode,
    format: r.format,
    subject: r.subject,
    effectiveWpm: Number(r.effective_wpm),
    accuracy: Number(r.accuracy),
    score: r.score,
    cleared: r.cleared,
    xpGained: r.xp_gained,
    createdAt: r.created_at,
  }));
}

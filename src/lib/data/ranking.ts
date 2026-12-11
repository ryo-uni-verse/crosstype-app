import "server-only";

import { requireUser } from "@/lib/auth/dal";
import type { GameMode } from "@/lib/game/modes";
import type { SubjectCode } from "@/lib/subjects";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { isStaff } from "@/lib/auth/roles";

export type LeaderboardRow = Database["public"]["Functions"]["get_leaderboard"]["Returns"][number];

export type RankingFilter = {
  mode: GameMode | null;
  subject: SubjectCode | null;
  period: "weekly" | "all";
  classId: string | null;
};

export async function getLeaderboard(f: RankingFilter): Promise<LeaderboardRow[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_leaderboard", {
    p_mode: f.mode ?? undefined,
    p_subject: f.subject ?? undefined,
    p_period: f.period,
    p_limit: 50,
    p_class_id: f.classId ?? undefined,
  });
  if (error) throw new Error(`ランキングの取得に失敗しました: ${error.message}`);
  return data.map((r) => ({
    ...r,
    rank: Number(r.rank),
    effective_wpm: Number(r.effective_wpm),
    wpm: Number(r.wpm),
    accuracy: Number(r.accuracy),
  }));
}

/** 自分が参加している・担任しているクラス（ランキングの絞り込み用） */
export async function listMyClasses(): Promise<Array<{ id: string; name: string }>> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } =
    isStaff(user.role)
      ? await supabase.from("classes").select("id, name").eq("teacher_id", user.id).order("name")
      : await supabase.from("classes").select("id, name, class_members!inner(user_id)").eq("class_members.user_id", user.id).order("name");
  if (error) throw new Error(`クラスの取得に失敗しました: ${error.message}`);
  return data.map((c) => ({ id: c.id, name: c.name }));
}

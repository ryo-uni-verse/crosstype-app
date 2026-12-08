import "server-only";

import { requireUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export type AchievementItem = {
  code: string;
  name: string;
  description: string;
  category: string;
  isTitle: boolean;
  earnedAt: string | null;
};

/** 実績マスタと、自分の獲得状況（表示順） */
export async function listMyAchievements(): Promise<AchievementItem[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const [master, earned] = await Promise.all([
    supabase.from("achievements").select("code, name, description, category, is_title, sort_order").order("sort_order"),
    // 教員は担任する生徒の行も見えるので、自分の行に絞る
    supabase.from("user_achievements").select("achievement_code, earned_at").eq("user_id", user.id),
  ]);
  if (master.error || earned.error) throw new Error("実績の取得に失敗しました");

  const earnedAt = new Map(earned.data.map((e) => [e.achievement_code, e.earned_at]));
  return master.data.map((a) => ({
    code: a.code,
    name: a.name,
    description: a.description,
    category: a.category,
    isTitle: a.is_title,
    earnedAt: earnedAt.get(a.code) ?? null,
  }));
}

import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

/** クライアントに渡してよい範囲に絞ったログインユーザー情報 */
export type CurrentUser = {
  id: string;
  email: string | null;
  displayName: string;
  role: Enums<"user_role">;
  level: number;
  xp: number;
  streakDays: number;
  currentTitle: string | null;
  /** 装備中の称号の表示名（achievements.name） */
  currentTitleName: string | null;
  showInRanking: boolean;
};

/**
 * Data Access Layer: セッションを検証し、プロフィールを返す。
 * 1 リクエスト内では React の cache() で 1 回だけ実行される。
 * 未ログインなら null。Cookie を読むので呼び出し元は <Suspense> の内側に置くこと。
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (claimsError || !claims?.sub) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "id, display_name, role, level, xp, streak_days, current_title, show_in_ranking, title:achievements!profiles_current_title_fkey(name)",
    )
    .eq("id", claims.sub)
    .maybeSingle();

  if (error) throw new Error(`プロフィールの取得に失敗しました: ${error.message}`);
  if (!profile) {
    // auth.users はあるのに profiles がない（トリガー未適用など）。ログインし直してもらう
    redirect("/auth/signout?error=profile");
  }

  return {
    id: profile.id,
    email: typeof claims.email === "string" ? claims.email : null,
    displayName: profile.display_name,
    role: profile.role,
    level: profile.level,
    xp: Number(profile.xp),
    streakDays: profile.streak_days,
    currentTitle: profile.current_title,
    currentTitleName: profile.title?.name ?? null,
    showInRanking: profile.show_in_ranking,
  };
});

/** ログイン必須の画面で使う。未ログインならログイン画面へ。 */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

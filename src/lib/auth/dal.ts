import "server-only";

import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isStudentEmail } from "@/lib/accounts/login-id";
import { mustChangePassword } from "@/lib/auth/claims";
import { isStaff } from "@/lib/auth/roles";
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
  /** 教員が発行したアカウントのログインID（メール登録のアカウントは null） */
  loginId: string | null;
  /** 仮パスワードのまま（初回ログイン・再発行直後）。/account/setup で変更するまで他の画面を使えない */
  mustChangePassword: boolean;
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
      "id, display_name, role, level, xp, streak_days, current_title, show_in_ranking, login_id, title:achievements!profiles_current_title_fkey(name)",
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
    // 生徒の内部アドレス（@students.invalid）は表示に使わない
    email: typeof claims.email === "string" && !isStudentEmail(claims.email) ? claims.email : null,
    displayName: profile.display_name,
    role: profile.role,
    level: profile.level,
    xp: Number(profile.xp),
    streakDays: profile.streak_days,
    currentTitle: profile.current_title,
    currentTitleName: profile.title?.name ?? null,
    showInRanking: profile.show_in_ranking,
    loginId: profile.login_id,
    mustChangePassword: mustChangePassword(claims),
  };
});

/** ログイン必須の画面で使う。未ログインならログイン画面へ、仮パスワードのままなら変更画面へ。 */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/account/setup");
  return user;
}

/**
 * Server Action の入口で使う軽い確認: セッション（JWT）だけを検証し、プロフィールは読まない。
 * 署名キー（JWT Signing Keys）なら検証は手元で済み、通信が発生しない。
 * 権限の判定はしないので、ロールが要る操作には requireUser / requireStaff を使う（データの保護は RLS が担う）。
 */
export async function requireSession(): Promise<{ id: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) redirect("/login");
  if (mustChangePassword(claims)) redirect("/account/setup");
  return { id: claims.sub };
}

/**
 * 先読み（prefetch）できる画面用のセッション確認（Phase 8-A-2）。
 * "use cache: private" はこの利用者のブラウザの中だけで結果を持ち（サーバーには保存しない）、
 * 先読みの段階でもセッションを確かめられる。これでログイン必須のまま、問題を押す前に読み込める。
 */
async function sessionClaims(): Promise<{ id: string; mustChangePassword: boolean } | null> {
  "use cache: private";
  // 先読みは 30 秒以上（stale）有効でないと使われない
  cacheLife({ stale: 60, revalidate: 120, expire: 300 });
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, mustChangePassword: mustChangePassword(claims) };
}

/** requireSession の先読み対応版。画面（Server Component）で使う */
export async function requirePrefetchableSession(): Promise<{ id: string }> {
  const session = await sessionClaims();
  if (!session) redirect("/login");
  if (session.mustChangePassword) redirect("/account/setup");
  return { id: session.id };
}

/** 教員（または管理者）専用の操作で使う */
export async function requireStaff(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/home");
  return user;
}

/** 管理者専用の画面・操作で使う */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/home");
  return user;
}

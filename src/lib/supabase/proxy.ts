import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { mustChangePassword } from "@/lib/auth/claims";
import { isAuthPage, isPasswordSetupPath, isProtectedPath } from "@/lib/auth/routes";
import { getSupabaseEnv } from "./env";

/**
 * リクエストごとにセッションを更新（必要ならトークンをリフレッシュして Cookie を書き戻す）し、
 * ログイン状態に応じた「楽観的」リダイレクトを行う。
 * 本当の認可は各ページの DAL（lib/auth/dal.ts）と DB の RLS が担う。
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // createServerClient と getClaims の間に処理を挟まないこと（ランダムなログアウトの原因になる）
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (target: URL) => {
    const redirect = NextResponse.redirect(target);
    // リフレッシュ済み Cookie を引き継ぐ
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  if (!isSignedIn && isProtectedPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", pathname + search);
    return redirectTo(loginUrl);
  }

  // 仮パスワードのまま（初回ログイン・再発行直後）は、パスワードの設定が済むまで他の画面を開かせない
  if (isSignedIn && mustChangePassword(data?.claims) && isProtectedPath(pathname) && !isPasswordSetupPath(pathname)) {
    const setupUrl = request.nextUrl.clone();
    setupUrl.pathname = "/account/setup";
    setupUrl.search = "";
    return redirectTo(setupUrl);
  }

  if (isSignedIn && isAuthPage(pathname)) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/home";
    homeUrl.search = "";
    return redirectTo(homeUrl);
  }

  return response;
}

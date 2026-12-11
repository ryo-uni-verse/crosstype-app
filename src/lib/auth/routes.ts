/** ログイン必須の画面（(app) ルートグループ配下）のパス接頭辞 */
export const PROTECTED_PREFIXES = [
  "/home",
  "/play",
  "/test",
  "/dashboard",
  "/ranking",
  "/sets",
  "/classes",
  "/profile",
  "/account",
  "/admin",
] as const;

/** 仮パスワードのままでも開ける画面（パスワードの設定画面と、ログアウト） */
export const PASSWORD_SETUP_PATHS = ["/account/setup", "/auth/signout"] as const;

/** ログイン済みなら /home に送る画面 */
export const AUTH_PAGES = ["/login", "/signup", "/forgot-password"] as const;

const matchesPrefix = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => matchesPrefix(pathname, p));
}

export function isPasswordSetupPath(pathname: string): boolean {
  return PASSWORD_SETUP_PATHS.some((p) => matchesPrefix(pathname, p));
}

export function isAuthPage(pathname: string): boolean {
  return AUTH_PAGES.some((p) => matchesPrefix(pathname, p));
}

/**
 * ログイン後の遷移先（?next=）を検証する。オープンリダイレクト防止のため、
 * 同一オリジンの相対パス（"/" 始まり、"//" や "/\" 始まりでない）だけを許可する。
 */
export function safeNextPath(next: unknown, fallback = "/home"): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 512) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  // 認証画面へ戻すとループするので除外
  const pathname = next.split(/[?#]/, 1)[0];
  if (isAuthPage(pathname) || pathname.startsWith("/auth/")) return fallback;
  return next;
}

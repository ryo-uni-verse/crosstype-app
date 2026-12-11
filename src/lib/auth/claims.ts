/** JWT の app_metadata（サーバーの秘密鍵でしか書けない）にある「仮パスワード」の印 */
export function mustChangePassword(claims: { app_metadata?: unknown } | null | undefined): boolean {
  const meta = claims?.app_metadata;
  return typeof meta === "object" && meta !== null && (meta as Record<string, unknown>).must_change_password === true;
}

import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

/**
 * 認証コールバック（メール確認リンク / 将来の OAuth 共通の受け口）
 *   1. ?code=...                PKCE フロー。OAuth（Google 等）と、同じブラウザで開いた確認メール
 *   2. ?token_hash=...&type=... メールテンプレートを token_hash 形式にした場合（別端末で開いても可）
 *   3. ?error=...               プロバイダ側のエラー
 * 成功時は ?next=（検証済みの相対パス）へ、失敗時は /login?error=... へリダイレクトする。
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const fail = (code: "callback" | "expired") =>
    NextResponse.redirect(new URL(`/login?error=${code}`, request.url));

  if (searchParams.get("error")) {
    const expired = searchParams.get("error_code") === "otp_expired";
    return fail(expired ? "expired" : "callback");
  }

  const supabase = await createClient();

  const code = searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? fail("callback") : NextResponse.redirect(new URL(next, request.url));
  }

  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return fail(error.code === "otp_expired" ? "expired" : "callback");
    return NextResponse.redirect(new URL(next, request.url));
  }

  return fail("callback");
}

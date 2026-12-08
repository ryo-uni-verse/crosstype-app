import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PAGE_ERRORS } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/server";

/**
 * 異常時の復旧用サインアウト（プロフィール欠損など）。
 * 通常のログアウトは Server Action（logout）を使う。
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const error = request.nextUrl.searchParams.get("error") ?? "";
  const target = new URL("/login", request.url);
  if (error in LOGIN_PAGE_ERRORS) target.searchParams.set("error", error);
  return NextResponse.redirect(target);
}

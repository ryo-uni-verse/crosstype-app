"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { mustChangePassword } from "@/lib/auth/claims";
import { isLoginIdLike, loginIdSchema, loginIdToEmail } from "@/lib/accounts/login-id";
import { authErrorMessage } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/routes";
import { forgotPasswordSchema, loginSchema, toFieldErrors, type FormState } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

const str = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

/** ログイン。生徒はログインID、教員・管理者はメールアドレス */
export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { identifier: str(formData, "identifier") };
  const parsed = loginSchema.safeParse({ identifier: values.identifier, password: str(formData, "password") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  }

  let email = parsed.data.identifier;
  if (isLoginIdLike(email)) {
    const id = loginIdSchema.safeParse(email);
    if (!id.success) return { status: "error", fieldErrors: { identifier: id.error.issues[0].message }, values };
    email = loginIdToEmail(id.data);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: parsed.data.password });
  if (error) {
    return { status: "error", message: authErrorMessage(error), values };
  }

  // 仮パスワードのまま（初回・再発行直後）は、まずパスワードの設定へ。
  // サーバーアクションのリダイレクト先はプロキシを通らずに描画されるので、ここで振り分ける
  if (mustChangePassword(data.user)) redirect("/account/setup");
  redirect(safeNextPath(str(formData, "next")));
}

/** サイトの絶対 URL（メールのリンク先に使う） */
async function siteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * 教員・管理者: パスワード再設定のメールを送る。
 * 登録の有無を推測させないため、結果はいつも同じ文言にする。
 */
export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = str(formData, "email");
  if (raw.trim() && isLoginIdLike(raw)) {
    return {
      status: "error",
      message: "生徒のアカウント（ログインID）は、先生にパスワードの再発行を依頼してください。",
      values: { email: raw },
    };
  }
  const parsed = forgotPasswordSchema.safeParse({ email: raw });
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values: { email: raw } };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteUrl()}/auth/callback?next=/account/password`,
  });
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
    return { status: "error", message: authErrorMessage(error), values: { email: raw } };
  }
  return {
    status: "success",
    message: `${parsed.data.email} が登録されていれば、パスワード再設定のメールを送信しました。メール内のリンクを開いてください。`,
  };
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

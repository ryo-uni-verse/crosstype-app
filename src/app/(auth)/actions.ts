"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/routes";
import { loginSchema, signupSchema, toFieldErrors, type FormState } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

const str = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: str(formData, "email") };
  const parsed = loginSchema.safeParse({ email: values.email, password: str(formData, "password") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { status: "error", message: authErrorMessage(error), values };
  }

  redirect(safeNextPath(str(formData, "next")));
}

/** 確認メールのリンク先（/auth/callback）の絶対 URL を組み立てる */
async function callbackUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return `${configured}/auth/callback?next=/home`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}/auth/callback?next=/home`;
}

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    displayName: str(formData, "displayName"),
    email: str(formData, "email"),
  };
  const parsed = signupSchema.safeParse({
    ...values,
    password: str(formData, "password"),
    passwordConfirm: str(formData, "passwordConfirm"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // handle_new_user トリガーが profiles.display_name に使う
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: await callbackUrl(),
    },
  });

  const checkEmail: FormState = {
    status: "success",
    message: `${parsed.data.email} に確認メールを送信しました。メール内のリンクを開くと登録が完了します。`,
  };

  if (error) {
    // 登録済みアドレスかどうかを推測させないため、成功時と同じ表示にする
    if (error.code === "user_already_exists" || error.code === "email_exists") return checkEmail;
    return { status: "error", message: authErrorMessage(error), values };
  }

  // メール確認を無効にしているプロジェクトでは即ログイン状態になる
  if (data.session) redirect("/home");

  return checkEmail;
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

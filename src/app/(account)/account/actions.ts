"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/accounts/audit";
import { nicknameSchema } from "@/lib/accounts/nickname";
import { getCurrentUser } from "@/lib/auth/dal";
import { authErrorMessage } from "@/lib/auth/errors";
import { newPasswordSchema, toFieldErrors, type FormState } from "@/lib/auth/validation";
import { createAdminClient, createEphemeralClient, isAdminConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const str = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

/** パスワードを変更し、「仮パスワード」の印を外す。JWT を取り直して proxy の判定にも反映する */
async function changePassword(userId: string, password: string, mustChange: boolean): Promise<string | null> {
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return authErrorMessage(error);
  if (mustChange) {
    if (!isAdminConfigured()) return "サーバーの設定（SUPABASE_SECRET_KEY）が不足しています。管理者に連絡してください。";
    const { error: metaError } = await createAdminClient().auth.admin.updateUserById(userId, {
      app_metadata: { must_change_password: false },
    });
    if (metaError) return "パスワードは変更しましたが、設定の保存に失敗しました。もう一度ログインしてください。";
    await supabase.auth.refreshSession();
  }
  return null;
}

/** 初回ログイン・仮パスワードの再発行後: 新しいパスワードとニックネームを設定する */
export async function completeSetup(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const values = { displayName: str(formData, "displayName") };

  const pw = newPasswordSchema.safeParse({ password: str(formData, "password"), passwordConfirm: str(formData, "passwordConfirm") });
  const name = nicknameSchema(user.loginId).safeParse(values.displayName);
  if (!pw.success || !name.success) {
    return {
      status: "error",
      values,
      fieldErrors: {
        ...(pw.success ? {} : toFieldErrors(pw.error)),
        ...(name.success ? {} : { displayName: name.error.issues[0].message }),
      },
    };
  }

  const message = await changePassword(user.id, pw.data.password, user.mustChangePassword);
  if (message) return { status: "error", message, values };

  const supabase = await createClient();
  await supabase.from("profiles").update({ display_name: name.data }).eq("id", user.id);
  redirect("/home");
}

/** ログイン中のパスワード変更（教員・管理者がメールのリンクから再設定する場合も） */
export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const pw = newPasswordSchema.safeParse({ password: str(formData, "password"), passwordConfirm: str(formData, "passwordConfirm") });
  if (!pw.success) return { status: "error", fieldErrors: toFieldErrors(pw.error) };
  const message = await changePassword(user.id, pw.data.password, user.mustChangePassword);
  if (message) return { status: "error", message };
  return { status: "success", message: "パスワードを変更しました。" };
}

/**
 * 退会: パスワードを確認してから、アカウントと学習記録をすべて削除する。
 * 教員の場合は担任しているクラスも削除される（生徒のアカウントと記録は残る）。
 */
export async function withdraw(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (str(formData, "confirm") !== "on") {
    return { status: "error", fieldErrors: { confirm: "確認のチェックを入れてください" } };
  }
  if (!isAdminConfigured()) return { status: "error", message: "サーバーの設定が不足しているため削除できません。管理者に連絡してください。" };

  // パスワードの確認（Cookie を書かない一時的なクライアントで）
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const email = claims?.claims?.email;
  if (typeof email !== "string") return { status: "error", message: "アカウントの確認に失敗しました。" };
  const { error: pwError } = await createEphemeralClient().auth.signInWithPassword({ email, password: str(formData, "password") });
  if (pwError) return { status: "error", fieldErrors: { password: "パスワードが正しくありません" } };

  const admin = createAdminClient();
  if (user.role === "admin") {
    const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
    if ((count ?? 0) <= 1) {
      return { status: "error", message: "最後の管理者は退会できません。先に別の管理者を設定してください。" };
    }
  }

  await writeAudit(user, "withdraw", 1, { role: user.role });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { status: "error", message: "削除に失敗しました。時間をおいて再度お試しください。" };
  await supabase.auth.signOut();
  redirect("/login?error=deleted");
}

"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/accounts/audit";
import { generateTempPassword, isStudentEmail } from "@/lib/accounts/login-id";
import { requireAdmin } from "@/lib/auth/dal";
import { CURRICULUM_TAG } from "@/lib/data/official-questions";
import { QUESTIONS_TAG } from "@/lib/data/question-cache";
import { displayNameSchema, toFieldErrors, type FormState } from "@/lib/auth/validation";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_CONFIGURED = "サーバーの設定（SUPABASE_SECRET_KEY）が不足しています。";

const teacherSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("メールアドレスの形式が正しくありません")),
  displayName: displayNameSchema,
  role: z.enum(["teacher", "admin"]),
});

export type CreateStaffState = FormState & { created?: { email: string; password: string } };

/**
 * 教員（または管理者）のアカウントを作る。メールは送らず、仮パスワードをこの画面で 1 回だけ表示する。
 * 本人は初回ログインでパスワードを変更する。パスワードを忘れたときはメールで再設定できる。
 */
export async function createStaffAccount(_prev: CreateStaffState, formData: FormData): Promise<CreateStaffState> {
  const user = await requireAdmin();
  if (!isAdminConfigured()) return { status: "error", message: NOT_CONFIGURED };
  const values = { email: String(formData.get("email") ?? ""), displayName: String(formData.get("displayName") ?? "") };
  const parsed = teacherSchema.safeParse({ ...values, role: formData.get("role") });
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  if (isStudentEmail(parsed.data.email)) return { status: "error", fieldErrors: { email: "このアドレスは使えません" }, values };

  const admin = createAdminClient();
  const password = generateTempPassword(12);
  const { data, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password,
    email_confirm: true,
    user_metadata: { display_name: parsed.data.displayName },
    app_metadata: { must_change_password: true },
  });
  if (error || !data.user) {
    const exists = error?.code === "email_exists" || error?.code === "user_already_exists";
    return { status: "error", message: exists ? "このメールアドレスは登録済みです。" : "作成に失敗しました。", values };
  }

  const supabase = await createClient();
  const { error: roleError } = await supabase.rpc("admin_set_role", { p_user: data.user.id, p_role: parsed.data.role });
  if (roleError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { status: "error", message: "ロールの設定に失敗しました。", values };
  }
  await writeAudit(user, "invite_teacher", 1, { user_id: data.user.id, role: parsed.data.role });
  refresh();
  return {
    status: "success",
    message: `${parsed.data.displayName}（${parsed.data.email}）のアカウントを作成しました。`,
    created: { email: parsed.data.email, password },
  };
}

/** ロールの変更 */
export async function setRole(userId: string, role: Enums<"user_role">): Promise<{ ok: boolean; message: string }> {
  const user = await requireAdmin();
  if (!UUID_RE.test(userId)) return { ok: false, message: "対象が見つかりません。" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_role", { p_user: userId, p_role: role });
  if (error) {
    const message = error.message.includes("promoted")
      ? "ログインIDで発行した生徒アカウントは、教員・管理者にできません（教員はメールアドレスで作成してください）。"
      : error.message.includes("own role")
        ? "自分のロールは変更できません。"
        : "変更に失敗しました。";
    return { ok: false, message };
  }
  await writeAudit(user, "set_role", 1, { user_id: userId, role });
  refresh();
  return { ok: true, message: "ロールを変更しました。" };
}

/** アカウントの削除 */
export async function adminDeleteUser(userId: string): Promise<{ ok: boolean; message: string }> {
  const user = await requireAdmin();
  if (!isAdminConfigured()) return { ok: false, message: NOT_CONFIGURED };
  const supabase = await createClient();
  const { data: allowed } = await supabase.rpc("can_manage_user", { p_user: userId });
  if (allowed !== true) return { ok: false, message: "このアカウントは削除できません。" };
  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  if (error) return { ok: false, message: "削除に失敗しました。" };
  await writeAudit(user, "delete_user", 1, { user_id: userId });
  refresh();
  return { ok: true, message: "削除しました。" };
}

const subjectsSchema = z.array(z.enum(["japanese", "math", "english", "science", "social", "info", "cross"])).max(7);

/** 教科担当の設定（教員・管理者だけ） */
export async function setSubjectEditors(userId: string, subjects: string[]): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const parsed = subjectsSchema.safeParse(subjects);
  if (!UUID_RE.test(userId) || !parsed.success) return { ok: false, message: "対象が見つかりません。" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_subject_editors", { p_user: userId, p_subjects: parsed.data });
  if (error) {
    return { ok: false, message: error.message.includes("only teachers") ? "教員・管理者だけが教科担当になれます。" : "保存に失敗しました。" };
  }
  refresh();
  return { ok: true, message: parsed.data.length ? "担当教科を保存しました。" : "担当教科を外しました。" };
}

/**
 * 公開データ（科目・単元マスタと公開中の公式問題）のキャッシュを作り直す。
 * 管理画面からの公開・取り込み・停止はすぐ反映されるが、seed.sql を SQL Editor で直接流したときはこれを押す（押さなくても最大 1 時間で入れ替わる）。
 */
export async function refreshPublicCache(): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  updateTag(CURRICULUM_TAG);
  updateTag(QUESTIONS_TAG);
  return { ok: true, message: "公開データのキャッシュを更新しました。生徒の次の読み込みから新しい内容になります。" };
}

"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/accounts/audit";
import {
  buildLoginId,
  generateTempPassword,
  loginIdToEmail,
  loginPrefixSchema,
  parseNumberList,
} from "@/lib/accounts/login-id";
import { requireStaff, type CurrentUser } from "@/lib/auth/dal";
import type { FormState } from "@/lib/auth/validation";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_CONFIGURED = "サーバーの設定（SUPABASE_SECRET_KEY）が不足しているため、アカウントを操作できません。管理者に連絡してください。";

/** 自分が担任しているクラスか（RLS 付きで確認） */
async function ownClass(user: CurrentUser, classId: string) {
  if (!UUID_RE.test(classId)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("classes")
    .select("id, name, login_prefix")
    .eq("id", classId)
    .eq("teacher_id", user.id)
    .maybeSingle();
  return data;
}

/** 対象ユーザーを操作してよいか（教員: 自分のクラスの生徒 / 管理者: 自分以外） */
async function canManage(userId: string): Promise<boolean> {
  if (!UUID_RE.test(userId)) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("can_manage_user", { p_user: userId });
  return data === true;
}

/** クラスのログインIDの頭を設定する */
export async function setLoginPrefix(classId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireStaff();
  const raw = String(formData.get("prefix") ?? "");
  const parsed = loginPrefixSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", fieldErrors: { prefix: parsed.error.issues[0].message }, values: { prefix: raw } };
  if (!(await ownClass(user, classId))) return { status: "error", message: "クラスが見つかりません。" };

  const supabase = await createClient();
  const { error } = await supabase.from("classes").update({ login_prefix: parsed.data }).eq("id", classId);
  if (error) {
    const message = error.code === "23505" ? "このIDの頭はほかのクラスで使われています。" : "保存に失敗しました。";
    return { status: "error", fieldErrors: { prefix: message }, values: { prefix: raw } };
  }
  refresh();
  return { status: "success", message: `IDの頭を「${parsed.data}」にしました。` };
}

export type IssuedAccount = { loginId: string; password: string };
export type IssueState = FormState & { issued?: IssuedAccount[]; skipped?: string[]; className?: string };

/**
 * 生徒アカウントの一括発行。ログインID = <クラスのIDの頭>-<番号>。
 * 仮パスワードは DB に残さず、この応答で 1 回だけ返す。
 */
export async function issueStudents(classId: string, _prev: IssueState, formData: FormData): Promise<IssueState> {
  const user = await requireStaff();
  if (!isAdminConfigured()) return { status: "error", message: NOT_CONFIGURED };
  const cls = await ownClass(user, classId);
  if (!cls) return { status: "error", message: "クラスが見つかりません。" };
  if (!cls.login_prefix) return { status: "error", message: "先に「ログインIDの頭」を設定してください。" };

  const raw = String(formData.get("numbers") ?? "");
  const list = parseNumberList(raw);
  if ("error" in list) return { status: "error", fieldErrors: { numbers: list.error }, values: { numbers: raw } };

  const admin = createAdminClient();
  const ids = list.numbers.map((n) => buildLoginId(cls.login_prefix!, n));
  const { data: existing } = await admin.from("profiles").select("login_id").in("login_id", ids);
  const taken = new Set((existing ?? []).map((r) => r.login_id));

  const issued: IssuedAccount[] = [];
  const skipped: string[] = [];
  for (const loginId of ids) {
    if (taken.has(loginId)) {
      skipped.push(loginId);
      continue;
    }
    const password = generateTempPassword();
    const { error } = await admin.auth.admin.createUser({
      email: loginIdToEmail(loginId),
      password,
      email_confirm: true,
      app_metadata: { login_id: loginId, issued_class_id: cls.id, must_change_password: true },
    });
    if (error) skipped.push(loginId);
    else issued.push({ loginId, password });
  }

  if (issued.length > 0) await writeAudit(user, "issue_students", issued.length, { class_id: cls.id, from: ids[0], to: ids.at(-1) });
  refresh();
  return {
    status: issued.length > 0 ? "success" : "error",
    message:
      issued.length > 0
        ? `${issued.length} 人分のアカウントを発行しました。${skipped.length ? `（${skipped.length} 件は発行済みなどのため飛ばしました）` : ""}`
        : "発行できたアカウントはありません（すべて発行済みです）。",
    issued,
    skipped,
    className: cls.name,
  };
}

export type ResetResult = { ok: true; loginId: string | null; password: string } | { ok: false; message: string };

/** 仮パスワードの再発行（次のログインで本人が変更する） */
export async function resetStudentPassword(userId: string): Promise<ResetResult> {
  const user = await requireStaff();
  if (!isAdminConfigured()) return { ok: false, message: NOT_CONFIGURED };
  if (!(await canManage(userId))) return { ok: false, message: "この利用者は操作できません。" };

  const admin = createAdminClient();
  const password = generateTempPassword();
  const { error } = await admin.auth.admin.updateUserById(userId, {
    password,
    app_metadata: { must_change_password: true },
  });
  if (error) return { ok: false, message: "再発行に失敗しました。" };
  const { data: profile } = await admin.from("profiles").select("login_id").eq("id", userId).maybeSingle();
  await writeAudit(user, "reset_password", 1, { user_id: userId });
  return { ok: true, loginId: profile?.login_id ?? null, password };
}

/** 不適切なニックネームを初期化する */
export async function resetNickname(userId: string): Promise<{ ok: boolean; message: string }> {
  const user = await requireStaff();
  if (!UUID_RE.test(userId)) return { ok: false, message: "この利用者は操作できません。" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("reset_display_name", { p_user: userId });
  if (error) return { ok: false, message: "この利用者は操作できません。" };
  await writeAudit(user, "reset_display_name", 1, { user_id: userId });
  refresh();
  return { ok: true, message: `ニックネームを「${data}」に戻しました。` };
}

/** 生徒のアカウントを削除する（学習記録もすべて消える） */
export async function deleteStudentAccount(userId: string): Promise<{ ok: boolean; message: string }> {
  const user = await requireStaff();
  if (!isAdminConfigured()) return { ok: false, message: NOT_CONFIGURED };
  if (!(await canManage(userId))) return { ok: false, message: "この利用者は操作できません。" };
  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  if (error) return { ok: false, message: "削除に失敗しました。" };
  await writeAudit(user, "delete_user", 1, { user_id: userId });
  refresh();
  return { ok: true, message: "アカウントを削除しました。" };
}

/**
 * 年度末の一括削除。確認のためクラス名を入力してもらう。
 *   このクラスにしか所属していない生徒 → アカウントごと削除
 *   ほかのクラスにも所属している生徒 → このクラスから外すだけ
 * 最後にクラス自体も削除する。
 */
export async function deleteClassAccounts(classId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireStaff();
  if (!isAdminConfigured()) return { status: "error", message: NOT_CONFIGURED };
  const cls = await ownClass(user, classId);
  if (!cls) return { status: "error", message: "クラスが見つかりません。" };
  if (String(formData.get("confirmName") ?? "").trim() !== cls.name) {
    return { status: "error", fieldErrors: { confirmName: "クラス名が一致しません" } };
  }

  const supabase = await createClient();
  const { data: plan, error } = await supabase.rpc("class_deletion_plan", { p_class_id: classId });
  if (error || !plan) return { status: "error", message: "削除の準備に失敗しました。" };

  const admin = createAdminClient();
  let deleted = 0;
  let failed = 0;
  for (const p of plan.filter((p) => p.delete_account)) {
    const { error: e } = await admin.auth.admin.deleteUser(p.user_id);
    if (e) failed++;
    else deleted++;
  }
  const kept = plan.length - deleted - failed;
  if (failed === 0) await supabase.from("classes").delete().eq("id", classId);

  await writeAudit(user, "delete_class_accounts", deleted, { class_id: classId, class_name: cls.name, kept, failed });
  if (failed > 0) {
    refresh();
    return { status: "error", message: `${failed} 件の削除に失敗しました。もう一度実行してください。` };
  }
  // クラスのカードごと消えるので、結果はページ上部に出す
  const qs = new URLSearchParams({ deleted: cls.name, n: String(deleted), kept: String(kept) });
  redirect(`/classes?${qs}`);
}

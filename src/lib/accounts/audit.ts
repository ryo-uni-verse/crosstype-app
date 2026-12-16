import "server-only";

import type { CurrentUser } from "@/lib/auth/dal";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import type { Json } from "@/types/database";

export type AuditAction =
  | "issue_students"
  | "reset_password"
  | "delete_user"
  | "delete_class_accounts"
  | "withdraw"
  | "set_role"
  | "invite_teacher"
  | "reset_display_name"
  | "set_display_name"
  | "set_attendance_no"
  | "remove_member"
  | "move_member"
  | "disable_join_code"
  | "enable_join_code"
  | "reissue_join_code"
  | "review_record"
  | "create_exam"
  | "delete_exam";

/** 操作記録（管理者だけが閲覧できる）。パスワードなどの秘密は detail に入れないこと */
export async function writeAudit(actor: CurrentUser, action: AuditAction, targetCount: number, detail: { [key: string]: Json | undefined } = {}) {
  if (!isAdminConfigured()) return; // 秘密鍵が未設定の環境では記録しない（アカウント操作もできない）
  const { error } = await createAdminClient()
    .from("audit_logs")
    .insert({ actor_id: actor.id, actor_label: actor.loginId ?? actor.email ?? actor.displayName, action, target_count: targetCount, detail });
  if (error) console.error("audit log failed", error.message);
}

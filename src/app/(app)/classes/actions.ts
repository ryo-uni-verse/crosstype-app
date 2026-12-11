"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth/dal";
import { isStaff } from "@/lib/auth/roles";
import { classNameSchema, joinCodeSchema, type FormState } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

/** 教員: クラスを作成する（1人の教員が複数作成可。作成権限は RLS でも教員に限定） */
export async function createClass(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isStaff(user.role)) return { status: "error", message: "クラスを作成できるのは教員のみです。" };

  const raw = String(formData.get("name") ?? "");
  const parsed = classNameSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: { name: parsed.error.issues[0].message }, values: { name: raw } };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("classes").insert({ name: parsed.data, teacher_id: user.id });
  if (error) return { status: "error", message: "クラスの作成に失敗しました。", values: { name: raw } };

  refresh();
  return { status: "success", message: `「${parsed.data}」を作成しました。続けて生徒のアカウントを発行してください。` };
}

/** 生徒: 参加コードでクラスに参加する（join_class RPC） */
export async function joinClass(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const raw = String(formData.get("code") ?? "");
  const parsed = joinCodeSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: { code: parsed.error.issues[0].message }, values: { code: raw } };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("join_class", { p_join_code: parsed.data });
  if (error) {
    const message =
      error.code === "P0002"
        ? "参加コードに一致するクラスが見つかりません。コードを確認してください。"
        : "クラスへの参加に失敗しました。";
    return { status: "error", fieldErrors: { code: message }, values: { code: raw } };
  }

  refresh();
  return { status: "success", message: "クラスに参加しました。" };
}

/** 教員: クラスを削除する（RLS により自分のクラスのみ） */
export async function deleteClass(classId: string): Promise<void> {
  await requireUser();
  const supabase = await createClient();
  await supabase.from("classes").delete().eq("id", classId);
  refresh();
}

/** 教員: 生徒をクラスから外す / 生徒: 自分がクラスから退出する（どちらも RLS で制御） */
export async function removeMember(classId: string, userId: string): Promise<void> {
  await requireUser();
  const supabase = await createClient();
  await supabase.from("class_members").delete().eq("class_id", classId).eq("user_id", userId);
  refresh();
}

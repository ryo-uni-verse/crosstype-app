"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/accounts/audit";
import { requireUser } from "@/lib/auth/dal";
import { isStaff } from "@/lib/auth/roles";
import { attendanceNoSchema, classNameSchema, joinCodeSchema, type FormState } from "@/lib/auth/validation";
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
  const { data, error } = await supabase.from("classes").insert({ name: parsed.data, teacher_id: user.id }).select("id").single();
  if (error) return { status: "error", message: "クラスの作成に失敗しました。", values: { name: raw } };

  // 作ったクラスのタブを開く（メッセージはクラス画面が出す）
  redirect(`/classes?class=${data.id}&created=1`);
}

/** 生徒: 参加コードでクラスに参加する（join_class RPC） */
export async function joinClass(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const raw = String(formData.get("code") ?? "");
  const rawNo = String(formData.get("attendanceNo") ?? "");
  const values = { code: raw, attendanceNo: rawNo };
  const parsed = joinCodeSchema.safeParse(raw);
  const no = attendanceNoSchema.safeParse(rawNo);
  if (!parsed.success || !no.success) {
    return {
      status: "error",
      fieldErrors: {
        ...(parsed.success ? {} : { code: parsed.error.issues[0].message }),
        ...(no.success ? {} : { attendanceNo: no.error.issues[0].message }),
      },
      values,
    };
  }

  const supabase = await createClient();
  let { error } = await supabase.rpc("join_class", { p_join_code: parsed.data, p_attendance_no: no.data });
  // 本番の DB がまだ Step 2-B の前（出席番号の引数がない）なら、コードだけで参加する
  if (error?.code === "PGRST202") ({ error } = await supabase.rpc("join_class", { p_join_code: parsed.data }));
  if (error) {
    if (error.hint === "attendance_taken") {
      return {
        status: "error",
        fieldErrors: { attendanceNo: "この出席番号はクラスのほかの人が使っています。番号を確認し、まちがいなければ先生に伝えてください。" },
        values,
      };
    }
    const message =
      error.code === "P0002"
        ? "参加コードに一致するクラスが見つかりません。コードを確認してください。"
        : error.hint === "archived"
          ? "このクラスは参加の受付を終了しています。先生に確認してください。"
          : error.hint === "code_disabled"
            ? "この参加コードは現在使えません（受付停止中）。先生に確認してください。"
            : "クラスへの参加に失敗しました。";
    return { status: "error", fieldErrors: { code: message }, values };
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

/**
 * 教員: 生徒をクラスから外す / 生徒: 自分がクラスから退出する（どちらも RLS で制御）。
 * アカウントと学習記録は残る（そのクラスの名簿・実施回の成績一覧から外れるだけ）。教員が外したときは操作記録に残す。
 */
export async function removeMember(classId: string, userId: string): Promise<void> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("class_members").delete().eq("class_id", classId).eq("user_id", userId).select("user_id");
  if (data?.length && userId !== user.id && isStaff(user.role)) {
    await writeAudit(user, "remove_member", 1, { class_id: classId, user_id: userId });
  }
  refresh();
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 教員: クラスをアーカイブする / アーカイブから戻す（RLS で担任だけ）。
 * アーカイブ中は参加コードで参加できない。クラス・生徒・記録はそのまま。
 */
export async function setClassArchived(classId: string, archived: boolean): Promise<void> {
  const user = await requireUser();
  if (!isStaff(user.role) || !UUID_RE.test(classId)) return;
  const supabase = await createClient();
  await supabase
    .from("classes")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", classId)
    .eq("teacher_id", user.id);
  // アーカイブしたクラスは「過去のクラス」を表示した状態で開き直す
  redirect(`/classes?class=${classId}${archived ? "&archived=1&done=archived" : "&done=restored"}`);
}

/**
 * 教員: 参加コードの受付を止める / 再開する（担任だけ。アーカイブとは別に、使用中のクラスでも止められる）。
 */
export async function setJoinCodeEnabled(classId: string, enabled: boolean): Promise<void> {
  const user = await requireUser();
  if (!isStaff(user.role) || !UUID_RE.test(classId)) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_join_code_enabled", { p_class_id: classId, p_enabled: enabled });
  if (error) redirect(`/classes?class=${classId}&done=code_error`);
  await writeAudit(user, enabled ? "enable_join_code" : "disable_join_code", 1, { class_id: classId });
  redirect(`/classes?class=${classId}&done=${enabled ? "code_enabled" : "code_disabled"}`);
}

/** 教員: 参加コードを新しいものに切り替える（古いコードは使えなくなる。止めていた受付も再開する） */
export async function reissueJoinCode(classId: string): Promise<void> {
  const user = await requireUser();
  if (!isStaff(user.role) || !UUID_RE.test(classId)) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("reissue_join_code", { p_class_id: classId });
  if (error) redirect(`/classes?class=${classId}&done=code_error`);
  // 新しいコードそのものは操作記録に残さない（画面で確認できる）
  await writeAudit(user, "reissue_join_code", 1, { class_id: classId });
  redirect(`/classes?class=${classId}&done=code_reissued`);
}

"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth/dal";
import { profileSchema, toFieldErrors, type FormState } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser(); // Server Action ごとにセッションを再検証する
  const raw = {
    displayName: String(formData.get("displayName") ?? ""),
    showInRanking: formData.get("showInRanking") === "on",
  };
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values: { displayName: raw.displayName } };
  }

  const supabase = await createClient();
  // 更新できる列は DB 側の列 GRANT で display_name / current_title / show_in_ranking に限定されている
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName, show_in_ranking: parsed.data.showInRanking })
    .eq("id", user.id);

  if (error) {
    return { status: "error", message: "保存に失敗しました。時間をおいて再度お試しください。" };
  }
  refresh();
  return { status: "success", message: "プロフィールを保存しました。" };
}

export type TitleState = { status: "idle" | "success" | "error"; message?: string };

/** 称号を装備する（空文字で外す）。獲得済みかつ称号の実績しか設定できないことは DB のトリガーでも検証している */
export async function equipTitle(_prev: TitleState, formData: FormData): Promise<TitleState> {
  const user = await requireUser();
  const raw = String(formData.get("title") ?? "");
  if (raw !== "" && !/^[a-z0-9_]{2,40}$/.test(raw)) {
    return { status: "error", message: "称号を選び直してください。" };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ current_title: raw === "" ? null : raw })
    .eq("id", user.id);
  if (error) {
    return { status: "error", message: "この称号はまだ獲得していないため装備できません。" };
  }
  refresh();
  return { status: "success", message: raw === "" ? "称号を外しました。" : "称号を装備しました。" };
}

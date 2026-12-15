"use server";

import { refresh } from "next/cache";
import { requireSession } from "@/lib/auth/dal";
import { parseUnitParam } from "@/lib/game/curriculum-progress";
import { createClient } from "@/lib/supabase/server";

export type RangeFormState = { ok: boolean; message: string } | null;

const unitsFrom = (formData: FormData) => parseUnitParam(formData.getAll("unit").map(String).join(","));

/** 選んだ単元に名前を付けて保存する（同じ名前なら上書き） */
export async function saveRange(_prev: RangeFormState, formData: FormData): Promise<RangeFormState> {
  await requireSession();
  const units = unitsFrom(formData);
  const name = String(formData.get("name") ?? "").trim();
  if (units.length === 0) return { ok: false, message: "保存する単元を 1 つ以上選んでください。" };
  if (!name) return { ok: false, message: "範囲の名前を入力してください（例：1学期中間）。" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_practice_range", { p_unit_ids: units, p_name: name });
  if (error) return { ok: false, message: error.code === "22023" ? error.message : "範囲を保存できませんでした。" };
  refresh();
  return { ok: true, message: `「${name.slice(0, 30)}」を保存しました。` };
}

/** 保存した範囲を削除する */
export async function deleteRange(formData: FormData): Promise<void> {
  const user = await requireSession();
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const supabase = await createClient();
  await supabase.from("practice_ranges").delete().eq("id", id).eq("user_id", user.id);
  refresh();
}

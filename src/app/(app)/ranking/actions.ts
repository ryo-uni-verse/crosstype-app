"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/accounts/audit";
import { requireStaff } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  sessionId: z.guid(),
  status: z.enum(["ok", "excluded"]),
  note: z.string().max(200).optional(),
});

/**
 * ランキングの記録を除外する / 戻す（承認する）。
 * 教員は自分のクラスの生徒の記録だけ、管理者は全員の記録を操作できる（DB の can_manage_user で判定）。
 */
export async function setRankingStatus(input: unknown): Promise<{ ok: boolean; message: string }> {
  const user = await requireStaff();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "入力が正しくありません。" };
  const { sessionId, status, note } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_ranking_status", { p_session_id: sessionId, p_status: status, p_note: note });
  if (error) return { ok: false, message: "この記録は操作できません。" };

  await writeAudit(user, "review_record", 1, { session_id: sessionId, status, note: note ?? null });
  refresh();
  return { ok: true, message: status === "excluded" ? "ランキングから除外しました。" : "ランキングの対象に戻しました。" };
}

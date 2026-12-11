import "server-only";
import { getCurrentUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { isStaff } from "@/lib/auth/roles";

export type ClassOverviewRow = Database["public"]["Functions"]["get_class_overview"]["Returns"][number];

/** 担任クラスの生徒ごとの概況。担任でなければ null（生徒・他の教員には空の表ではなく「見つからない」） */
export async function getClassOverview(classId: string): Promise<ClassOverviewRow[] | null> {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) return null;
  const supabase = await createClient();
  const { data: cls } = await supabase.from("classes").select("teacher_id").eq("id", classId).maybeSingle();
  if (!cls || cls.teacher_id !== user.id) return null;
  const { data, error } = await supabase.rpc("get_class_overview", { p_class_id: classId });
  if (error) return null;
  return data ?? [];
}

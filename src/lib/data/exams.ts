import "server-only";

import { requireUser } from "@/lib/auth/dal";
import type { ExamResultRow } from "@/lib/evaluation/exams";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type Exam = Database["public"]["Tables"]["evaluation_exams"]["Row"];
export type MyExam = Database["public"]["Functions"]["list_my_exams"]["Returns"][number];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** クラスの実施回（担任・生徒とも RLS で自分のクラスのものだけ） */
export async function listClassExams(classId: string): Promise<Exam[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("evaluation_exams")
    .select("*")
    .eq("class_id", classId)
    .order("opens_at", { ascending: false });
  if (error) throw new Error(`実施回の取得に失敗しました: ${error.message}`);
  return data;
}

/** 担任している実施回とクラス名。担任でなければ null */
export async function getOwnExam(classId: string, examId: string) {
  const user = await requireUser();
  if (!UUID_RE.test(classId) || !UUID_RE.test(examId)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("evaluation_exams")
    .select("*, classes!inner(name, teacher_id)")
    .eq("id", examId)
    .eq("class_id", classId)
    .eq("classes.teacher_id", user.id)
    .maybeSingle();
  return data ? { ...data, className: data.classes.name } : null;
}

export async function getExamResults(examId: string): Promise<ExamResultRow[] | null> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_exam_results", { p_exam_id: examId });
  if (error) return null;
  return data.map((r) => ({
    ...r,
    effective_wpm: r.effective_wpm === null ? null : Number(r.effective_wpm),
    wpm: r.wpm === null ? null : Number(r.wpm),
    accuracy: r.accuracy === null ? null : Number(r.accuracy),
  }));
}

export type ExamQuestion = {
  id: string;
  display_text: string;
  reading_kana: string | null;
  input_type: "romaji" | "english" | "code";
  difficulty: number;
  target_length: number;
};

/**
 * 担任: 実施回の固定の出題（出題順）。RLS で担任だけが読める。
 * 出題を固定していない実施回（8-C より前に終わったもの）・migration 前の DB では null
 */
export async function getExamQuestions(examId: string): Promise<ExamQuestion[] | null> {
  await requireUser();
  if (!UUID_RE.test(examId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("evaluation_exam_questions").select("questions").eq("exam_id", examId).maybeSingle();
  if (error || !data || !Array.isArray(data.questions)) return null;
  return data.questions as ExamQuestion[];
}

/** 生徒: 自分のクラスの実施回（終了から 14 日以内） */
export async function listMyExams(): Promise<MyExam[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_my_exams");
  if (error) throw new Error(`実施回の取得に失敗しました: ${error.message}`);
  return data;
}

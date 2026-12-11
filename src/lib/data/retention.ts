import "server-only";

import { requireUser } from "@/lib/auth/dal";
import type { GameQuestion } from "@/lib/game/session";
import { REVIEW_SESSION_SIZE, type RetentionCounts } from "@/lib/game/srs";
import type { SubjectCode } from "@/lib/subjects";
import { createClient } from "@/lib/supabase/server";

export type ReviewQuestion = GameQuestion & {
  subject: SubjectCode;
  stage: number;
  dueOn: string | null;
  isNew: boolean;
};

/** 今日の復習の出題（復習日が来た問題 → 足りない分を新しい公式問題で埋める） */
export async function getReviewQueue(subject: SubjectCode | null, limit = REVIEW_SESSION_SIZE): Promise<ReviewQuestion[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_review_queue", {
    ...(subject ? { p_subject: subject } : {}),
    p_limit: limit,
  });
  if (error) throw new Error(`復習の問題を取得できませんでした: ${error.message}`);
  const rows = data.map((r) => ({
    id: r.id,
    displayText: r.display_text,
    readingKana: r.reading_kana ?? null,
    promptHint: r.prompt_hint ?? null,
    explanation: r.explanation ?? null,
    inputType: r.input_type,
    difficulty: r.difficulty,
    unit: r.unit ?? null,
    kind: r.kind,
    extra: r.extra,
    subject: r.subject,
    stage: r.srs_stage,
    dueOn: r.srs_due_on ?? null,
    isNew: r.is_new,
  }));
  // 復習日が来た問題が先（SQL の UNION は順番を保証しないので並べ直す）
  return [...rows.filter((r) => !r.isNew), ...rows.filter((r) => r.isNew)];
}

export type SubjectRetention = RetentionCounts & { subject: SubjectCode };

/** 教科ごとの記憶の段階（自分、または担任している生徒） */
export async function getRetentionSummary(userId?: string): Promise<SubjectRetention[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_retention_summary", userId ? { p_user_id: userId } : {});
  if (error) throw new Error(`定着の集計に失敗しました: ${error.message}`);
  return data.map((r) => ({
    subject: r.subject,
    total: Number(r.total_questions),
    stages: [r.stage_0, r.stage_1, r.stage_2, r.stage_3, r.stage_4, r.stage_5].map(Number) as RetentionCounts["stages"],
    dueToday: Number(r.due_today),
  }));
}

export type ClassRetentionRow = {
  subject: SubjectCode;
  totalQuestions: number;
  memberCount: number;
  mastered: number;
  learning: number;
  dueToday: number;
};

/** クラス全体の定着（担任・管理者）。見られない場合は null */
export async function getClassRetention(classId: string): Promise<ClassRetentionRow[] | null> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_class_retention", { p_class_id: classId });
  if (error) return null;
  return data.map((r) => ({
    subject: r.subject,
    totalQuestions: Number(r.total_questions),
    memberCount: Number(r.member_count),
    mastered: Number(r.mastered),
    learning: Number(r.learning),
    dueToday: Number(r.due_today),
  }));
}

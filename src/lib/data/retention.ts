import "server-only";

import { requireUser } from "@/lib/auth/dal";
import type { GameQuestion } from "@/lib/game/session";
import { REVIEW_DAILY_LIMIT, type RetentionCounts, type ReviewDayStatus } from "@/lib/game/srs";
import type { SubjectCode } from "@/lib/subjects";
import { createClient } from "@/lib/supabase/server";

export type ReviewQuestion = GameQuestion & {
  subject: SubjectCode;
  stage: number;
  dueOn: string | null;
  isNew: boolean;
};

type ReviewRow = {
  id: string;
  display_text: string;
  reading_kana: string | null;
  prompt_hint: string | null;
  explanation: string | null;
  input_type: ReviewQuestion["inputType"];
  difficulty: number;
  unit: string | null;
  kind: ReviewQuestion["kind"];
  extra: ReviewQuestion["extra"];
  subject: SubjectCode;
  srs_stage: number;
  srs_due_on: string | null;
  is_new: boolean;
};

function toReviewQuestion(r: ReviewRow): ReviewQuestion {
  return {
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
  };
}

export type TodayReview = {
  /** 今日の進み具合。DB の更新（Phase 8-B-1）がまだのときは null */
  status: ReviewDayStatus | null;
  questions: ReviewQuestion[];
};

/**
 * 今日の復習（1 日 REVIEW_DAILY_LIMIT 問まで。復習日が来た問題 → 足りない分を新しい公式問題で、1 回 3 問まで）
 * 上限はサーバーで数える（今日すでに復習で答えた数）ので、別の端末から開いても同じ
 */
export async function getTodayReview(subject: SubjectCode | null): Promise<TodayReview> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_today_review", subject ? { p_subject: subject } : {});
  if (error?.code === "PGRST202") return { status: null, questions: await legacyReviewQueue(subject) };
  if (error) throw new Error(`復習の問題を取得できませんでした: ${error.message}`);
  const d = data as ReviewDayStatus & { questions: ReviewRow[] };
  return {
    status: { limit: d.limit, answered: d.answered, remaining: d.remaining, due: d.due, cleared: d.cleared },
    questions: d.questions.map(toReviewQuestion),
  };
}

/** DB の更新前（get_today_review がない）: 以前の出題を 1 日の上限の数だけ */
async function legacyReviewQueue(subject: SubjectCode | null): Promise<ReviewQuestion[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_review_queue", {
    ...(subject ? { p_subject: subject } : {}),
    p_limit: REVIEW_DAILY_LIMIT,
  });
  if (error) throw new Error(`復習の問題を取得できませんでした: ${error.message}`);
  const rows = data.map(toReviewQuestion);
  // 復習日が来た問題が先（SQL の UNION は順番を保証しないので並べ直す）
  return [...rows.filter((r) => !r.isNew), ...rows.filter((r) => r.isNew)];
}

export type SubjectRetention = RetentionCounts & { subject: SubjectCode };

/** 教科ごとの記憶の段階（自分、または担任している生徒） */
export async function getRetentionSummary(userId?: string): Promise<SubjectRetention[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_retention_summary", userId ? { p_user_id: userId } : {});
  if (error) throw new Error(`記憶の段階の集計に失敗しました: ${error.message}`);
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

/** クラス全体の卒業（定着）の状況（担任・管理者）。見られない場合は null */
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

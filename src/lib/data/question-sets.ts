import "server-only";

import { requireUser } from "@/lib/auth/dal";
import type { SubjectCode } from "@/lib/subjects";
import { createClient } from "@/lib/supabase/server";
import type { GameQuestion } from "@/lib/game/session";

export type QuestionSetSummary = {
  id: string;
  subject: SubjectCode;
  title: string;
  description: string;
  isOfficial: boolean;
  questionCount: number;
};

/** 練習に使える問題集（RLS で見えるもののうち、評価テスト用プールを除く） */
export async function listPracticeSets(): Promise<QuestionSetSummary[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("question_sets")
    .select("id, subject, title, description, is_official, questions(count)")
    .eq("is_official_test_pool", false)
    // 公開中の問題だけを数える（下書き・確認待ち・停止中の問題は出題しない）
    .eq("questions.status", "published")
    .order("is_official", { ascending: false })
    .order("title", { ascending: true });
  if (error) throw new Error(`問題集の取得に失敗しました: ${error.message}`);

  return data.map((s) => ({
    id: s.id,
    subject: s.subject,
    title: s.title,
    description: s.description,
    isOfficial: s.is_official,
    questionCount: s.questions[0]?.count ?? 0,
  }));
}

/** 問題集と問題（存在しない・見えない場合は null） */
export async function getPracticeSet(
  setId: string,
): Promise<{ set: QuestionSetSummary; questions: GameQuestion[] } | null> {
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(setId)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("question_sets")
    .select(
      "id, subject, title, description, is_official, is_official_test_pool, questions(id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, kind, extra, sort_order)",
    )
    .eq("id", setId)
    .eq("questions.status", "published")
    .maybeSingle();
  if (error) throw new Error(`問題集の取得に失敗しました: ${error.message}`);
  if (!data || data.is_official_test_pool) return null;

  const questions = [...data.questions]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((q) => ({
      id: q.id,
      displayText: q.display_text,
      readingKana: q.reading_kana,
      promptHint: q.prompt_hint,
      explanation: q.explanation,
      inputType: q.input_type,
      difficulty: q.difficulty,
      unit: q.unit,
      kind: q.kind,
      extra: q.extra,
    }));

  return {
    set: {
      id: data.id,
      subject: data.subject,
      title: data.title,
      description: data.description,
      isOfficial: data.is_official,
      questionCount: questions.length,
    },
    questions,
  };
}

import "server-only";

import { requireUser } from "@/lib/auth/dal";
import type { GameQuestion } from "@/lib/game/session";
import { analyzeWeakKeys, pickWeaknessQuestions, type WeakKey, type WeaknessReason } from "@/lib/game/weakness";
import type { SubjectCode } from "@/lib/subjects";
import { createClient } from "@/lib/supabase/server";

export const WEAKNESS_QUESTION_COUNT = 15;

export type WeaknessPlan = {
  questions: GameQuestion[];
  reasons: Record<string, WeaknessReason>;
  missKeys: WeakKey[];
  slowKeys: WeakKey[];
  wrongTerms: Array<{ text: string; wrongRate: number }>;
  /** 分析に使えるデータがあったか（なければランダム出題） */
  hasData: boolean;
};

/** 自分のプレイデータから苦手克服モードの出題を組み立てる（教科を指定すると、その教科の問題だけ） */
export async function getWeaknessPlan(subject: SubjectCode | null): Promise<WeaknessPlan> {
  const user = await requireUser();
  const supabase = await createClient();

  // 教員は担任する生徒の行も見えるので、自分の行に絞る
  const [keyRes, wrongRes, candRes] = await Promise.all([
    supabase
      .from("user_key_stats")
      .select("key_char, hit_count, miss_count, latency_samples, avg_latency_ms")
      .eq("user_id", user.id),
    supabase
      .from("user_question_stats")
      .select("question_id, attempts, wrong_attempts, last_played_at")
      .eq("user_id", user.id)
      .gt("wrong_attempts", 0)
      .order("wrong_attempts", { ascending: false })
      .limit(200),
    (() => {
      let q = supabase
        .from("questions")
        .select(
          "id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, kind, extra, question_sets!inner(subject, is_official_test_pool)",
        )
        .eq("question_sets.is_official_test_pool", false)
        .eq("status", "published")
        .limit(3000);
      if (subject) q = q.eq("question_sets.subject", subject);
      return q;
    })(),
  ]);
  if (keyRes.error || wrongRes.error || candRes.error) {
    throw new Error("苦手データの取得に失敗しました");
  }

  const candidates: GameQuestion[] = candRes.data.map((q) => ({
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
  const candidateIds = new Set(candidates.map((q) => q.id));

  // 間違えた割合（同率なら最近のもの）の高い順
  const wrong = wrongRes.data
    .filter((r) => candidateIds.has(r.question_id))
    .map((r) => ({ id: r.question_id, rate: r.wrong_attempts / Math.max(r.attempts, 1), at: r.last_played_at }))
    .sort((a, b) => b.rate - a.rate || b.at.localeCompare(a.at));

  const analysis = analyzeWeakKeys(
    keyRes.data.map((r) => ({ ...r, avg_latency_ms: r.avg_latency_ms === null ? null : Number(r.avg_latency_ms) })),
  );
  const picks = pickWeaknessQuestions({
    candidates,
    wrongQuestionIds: wrong.map((w) => w.id),
    weights: analysis.weights,
    count: WEAKNESS_QUESTION_COUNT,
  });

  const byId = new Map(candidates.map((q) => [q.id, q]));
  return {
    questions: picks.map((p) => p.question),
    reasons: Object.fromEntries(picks.map((p) => [p.question.id, p.reason])),
    missKeys: analysis.missKeys,
    slowKeys: analysis.slowKeys,
    wrongTerms: wrong.slice(0, 8).map((w) => ({ text: byId.get(w.id)?.displayText ?? "", wrongRate: w.rate })),
    hasData: analysis.weights.size > 0 || wrong.length > 0,
  };
}

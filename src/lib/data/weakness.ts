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
  const [keyRes, wrongRows, sample] = await Promise.all([
    supabase
      .from("user_key_stats")
      .select("key_char, hit_count, miss_count, latency_samples, avg_latency_ms")
      .eq("user_id", user.id),
    wrongQuestions(supabase, user.id, subject),
    sampleCandidates(supabase, subject),
  ]);
  if (keyRes.error) {
    throw new Error("苦手データの取得に失敗しました");
  }
  // 間違えた問題は、無作為の候補に入っていなくても必ず候補にする（Step 3-0）
  const sampled = new Set(sample.map((q) => q.id));
  const candidates = [...sample, ...wrongRows.map((r) => r.question).filter((q) => !sampled.has(q.id))];
  const candidateIds = new Set(candidates.map((q) => q.id));

  // 間違えた割合（同率なら最近のもの）の高い順
  const wrong = wrongRows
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

type Client = Awaited<ReturnType<typeof createClient>>;

/** 候補の問題（出題に使う列。教科の絞り込みのために問題集の教科も読む） */
const CANDIDATE_COLUMNS =
  "id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, kind, extra, question_sets!inner(subject, is_official_test_pool)";

type CandidateRow = {
  id: string;
  display_text: string;
  reading_kana: string | null;
  prompt_hint: string | null;
  explanation: string | null;
  input_type: GameQuestion["inputType"];
  difficulty: number;
  unit: string | null;
  kind: GameQuestion["kind"];
  extra: unknown;
};

const toQuestion = (q: CandidateRow): GameQuestion => ({
  id: q.id,
  displayText: q.display_text,
  readingKana: q.reading_kana,
  promptHint: q.prompt_hint,
  explanation: q.explanation,
  inputType: q.input_type,
  difficulty: q.difficulty,
  unit: q.unit,
  kind: q.kind,
  extra: q.extra as GameQuestion["extra"],
});

/** 苦手練習の候補の数（公開中の問題から無作為に。問題が何万問になっても読む量は変わらない） */
export const WEAKNESS_CANDIDATE_COUNT = 400;

/**
 * 候補の問題を無作為に選ぶ（Step 3-0 の get_weakness_candidates）。
 * 以前は公開中の問題を先頭から読んでいたため、1 回に読める上限（1,000 行）を超えると後ろの問題が候補に入らなかった
 */
async function sampleCandidates(supabase: Client, subject: SubjectCode | null): Promise<GameQuestion[]> {
  const { data, error } = await supabase.rpc("get_weakness_candidates", {
    ...(subject ? { p_subject: subject } : {}),
    p_limit: WEAKNESS_CANDIDATE_COUNT,
  });
  if (!error) return data.map((r) => toQuestion(r as CandidateRow));
  if (error.code !== "PGRST202") throw new Error("苦手データの取得に失敗しました");
  // migration の前: 以前と同じ読み方
  let q = supabase
    .from("questions")
    .select(CANDIDATE_COLUMNS)
    .eq("question_sets.is_official_test_pool", false)
    .eq("status", "published")
    .limit(1000);
  if (subject) q = q.eq("question_sets.subject", subject);
  const legacy = await q;
  if (legacy.error) throw new Error("苦手データの取得に失敗しました");
  return (legacy.data as unknown as CandidateRow[]).map(toQuestion);
}

/**
 * 自分が間違えたことのある問題（間違えた回数の多い順に 200 問まで）と、その問題の内容を 1 回で読む。
 * 公開中・評価テスト用でない（教科を指定したらその教科の）問題だけ
 */
async function wrongQuestions(supabase: Client, userId: string, subject: SubjectCode | null) {
  let q = supabase
    .from("user_question_stats")
    .select(`question_id, attempts, wrong_attempts, last_played_at, questions!inner(${CANDIDATE_COLUMNS})`)
    .eq("user_id", userId)
    .gt("wrong_attempts", 0)
    .eq("questions.status", "published")
    .eq("questions.question_sets.is_official_test_pool", false);
  if (subject) q = q.eq("questions.question_sets.subject", subject);
  const { data, error } = await q.order("wrong_attempts", { ascending: false }).limit(200);
  if (error) throw new Error("苦手データの取得に失敗しました");
  return (data as unknown as Array<{ question_id: string; attempts: number; wrong_attempts: number; last_played_at: string; questions: CandidateRow }>).map(
    (r) => ({ ...r, question: toQuestion(r.questions) }),
  );
}

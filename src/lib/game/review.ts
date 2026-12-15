import type { PlayFormat } from "./modes";
import { isQuizQuestion } from "./quiz";
import type { GameQuestion, QuestionAttempt } from "./session";

/**
 * 結果画面の「今回の用語の振り返り」。出題 1 回ごとの記録を、問題ごとにまとめる。
 *   first_try   クイズ: ヒントなし・ミスなしで答えた
 *   with_help   クイズ: ミスした・ヒントを見たが、最後まで答えた
 *   unfinished  途中で終わった（ミス・ヒントがあった問題だけ記録に残る）
 *   typed       学習形式（見ながら打った）・クイズにできない問題（隠して出した問題はクイズと同じに分ける）
 */
export type TermStatus = "first_try" | "with_help" | "unfinished" | "typed";

export type TermReview = {
  question: GameQuestion;
  status: TermStatus;
  /** 出題された回数 */
  count: number;
  misses: number;
  maxHint: number;
};

export function summarizeTerms(
  attempts: readonly QuestionAttempt[],
  questions: readonly GameQuestion[],
  format: PlayFormat,
): TermReview[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const out = new Map<string, TermReview>();
  for (const a of attempts) {
    const question = byId.get(a.question_id);
    if (!question) continue;
    // 学習形式でも、答えを隠して出した問題（フェードアウト）は思い出せたかで分ける
    const quiz = (format === "quiz" && isQuizQuestion(question)) || (a.fade ?? 0) > 0;
    const status: TermStatus = !a.completed
      ? "unfinished"
      : !quiz
        ? "typed"
        : a.misses === 0 && a.hint_level === 0
          ? "first_try"
          : "with_help";
    const prev = out.get(question.id);
    if (!prev) {
      out.set(question.id, { question, status, count: 1, misses: a.misses, maxHint: a.hint_level });
      continue;
    }
    prev.count++;
    prev.misses += a.misses;
    prev.maxHint = Math.max(prev.maxHint, a.hint_level);
    // 1 回でもつまずいたら、つまずいた方を残す（DB の間隔反復と同じ考え方）
    if (STATUS_WEIGHT[status] > STATUS_WEIGHT[prev.status]) prev.status = status;
  }
  return [...out.values()];
}

const STATUS_WEIGHT: Record<TermStatus, number> = { typed: 0, first_try: 1, with_help: 2, unfinished: 3 };

/** 復習が必要な用語（クイズでつまずいた・途中で終わった）か */
export function needsReview(t: TermReview): boolean {
  return t.status === "with_help" || t.status === "unfinished";
}

export const TERM_STATUS_LABEL: Record<TermStatus, string> = {
  first_try: "◎ 初回正答",
  with_help: "△ ヒント・ミスあり",
  unfinished: "× 途中で終了",
  typed: "○ 入力",
};

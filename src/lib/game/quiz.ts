/**
 * クイズ（想起打ち）のヒント。
 *   0: 定義・ヒント文だけ
 *   1: 文字数と最初の 1 文字
 *   2: 前半を表示
 *   3: 答えをすべて表示（以降はガイドどおりに打てる。初回正答には数えない）
 * ミス 3 回ごと、または Enter キーで 1 段階ずつ進む。
 */
export const MAX_HINT_LEVEL = 3;
export const MISSES_PER_HINT = 3;

const MASK = "○";

/** 表示用の伏せ字（空白・記号はそのまま見せて、文字数が分かるようにする） */
export function maskAnswer(answer: string, level: number, revealedUpTo = 0): string {
  const length = [...answer].length;
  const visible = level >= MAX_HINT_LEVEL ? length : level === 2 ? Math.ceil(length / 2) : level === 1 ? 1 : 0;
  return maskFrom(answer, Math.max(visible, revealedUpTo));
}

/** 先頭から shown 文字だけ見せて、残りを伏せ字にする */
export function maskFrom(answer: string, shown: number): string {
  return [...answer].map((c, i) => (i < shown || !isMaskable(c) ? c : MASK)).join("");
}

function isMaskable(c: string): boolean {
  return !/[\s、。・,.!?！？'"()（）-]/.test(c);
}

/** ミス数から自動で上がるヒント段階 */
export function hintLevelForMisses(misses: number): number {
  return Math.min(MAX_HINT_LEVEL, Math.floor(Math.max(misses, 0) / MISSES_PER_HINT));
}

/** ヒントなし・ミスなしで答えられたか */
export function isFirstTryCorrect(hintLevel: number, misses: number): boolean {
  return hintLevel === 0 && misses === 0;
}

/**
 * クイズ形式で出題できる問題か。コード・ヒントのない問題・説明文（模範解答を写して打つ）は表示打ちにする。
 * DB の apply_srs / get_review_queue と同じ条件
 */
export function isQuizQuestion(q: { inputType: string; promptHint: string | null; kind?: string }): boolean {
  return q.inputType !== "code" && q.kind !== "explain" && !!q.promptHint;
}

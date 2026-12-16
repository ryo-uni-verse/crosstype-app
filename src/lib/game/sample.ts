import { stageAt } from "./fade";

/**
 * 1 回の練習でブラウザへ送る問題の数（Step 3-0）。
 * 範囲の問題が多くても、この数だけを選んで送る（通信量を問題数に比例させない）。
 * 出題数の選択肢（5・10・20 問）と、時間制限・エンドレス（問題を巡回する）の 1 回分に足りる数。
 */
export const SESSION_QUESTION_COUNT = 50;

/**
 * 文字列から決まる乱数（同じ文字列なら同じ並び）。
 * サーバーの描画で Math.random() を使うと、先読み（8-A-2）の内容と実際の表示が食い違うため、
 * 「問題の並び・記憶の段階・選び直しの番号」から乱数を作る。段階が変われば（練習すれば）選ばれる問題も変わる。
 */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 選び直しの番号（URL の s=）。0〜999999 */
export function parseShuffle(raw: string | string[] | undefined): number {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n >= 0 && n < 1_000_000 ? n : 0;
}

/**
 * 範囲の問題から 1 回の練習の分を選ぶ。
 *   - まだ覚えていない問題（記憶の段階 0〜4）を優先し、足りなければ卒業した問題（段階 5）から足す
 *   - 同じ優先度の中では無作為（開き直すたびに入れ替わる）
 *   - 選んだ問題は元の並び（科目・単元の順）のまま返す。stages も同じ並びに揃える
 * 問題が size 以下なら、すべてをそのまま返す。
 */
export function pickSessionQuestions<T>(
  questions: readonly T[],
  stages: string,
  size: number,
  random: () => number,
): { questions: T[]; stages: string } {
  if (questions.length <= size) return { questions: [...questions], stages };
  const shuffled = (xs: number[]) => {
    for (let i = xs.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [xs[i], xs[j]] = [xs[j], xs[i]];
    }
    return xs;
  };
  const learning: number[] = [];
  const graduated: number[] = [];
  questions.forEach((_, i) => (stageAt(stages, i) >= 5 ? graduated : learning).push(i));
  const picked = [...shuffled(learning), ...shuffled(graduated)].slice(0, size).sort((a, b) => a - b);
  return {
    questions: picked.map((i) => questions[i]),
    stages: stages ? picked.map((i) => String(stageAt(stages, i))).join("") : "",
  };
}

/** 問題（id のあるもの）から 1 回分を選ぶ。乱数は「問題の並び・段階・選び直しの番号」から決める */
export function pickForSession<T extends { id: string }>(
  questions: readonly T[],
  stages: string,
  shuffle: number,
  size: number = SESSION_QUESTION_COUNT,
): { questions: T[]; stages: string } {
  if (questions.length <= size) return { questions: [...questions], stages };
  const seed = `${shuffle}|${stages}|${questions.map((q) => q.id).join(",")}`;
  return pickSessionQuestions(questions, stages, size, seededRandom(seed));
}

/**
 * モードごとの得点規則（純粋関数。play_sessions.score に保存する値）。
 * ランキングの順位は得点ではなくサーバーが計算する実効 WPM で決めるため、得点は演出・自己ベスト用。
 */
export const SCORE = {
  /** 1 打鍵の基本点 */
  key: 10,
  /** 1 問打ち終えたときのボーナス */
  questionClear: 50,
  /** ノーミスで打ち終えたときの追加ボーナス */
  noMissBonus: 50,
  /** 丁寧モード: ノーミスの追加ボーナス（精度重視なので大きい） */
  precisionNoMissBonus: 100,
  /** 丁寧モード: 1 ミスの減点 */
  precisionMissPenalty: 100,
} as const;

/** 計測モードのコンボ倍率: 10 コンボごとに +0.1、最大 2.0 倍 */
export function comboMultiplier(combo: number): number {
  return Math.min(2, 1 + Math.floor(Math.max(combo, 0) / 10) * 0.1);
}

export type ScoreEvent =
  | { type: "key"; combo: number }
  | { type: "miss" }
  | { type: "question"; misses: number };

export type ScoringMode = "score_attack" | "precision" | "standard";

/** 1 つの出来事による得点の増減（負になりうる） */
export function scoreDelta(mode: ScoringMode, event: ScoreEvent): number {
  switch (event.type) {
    case "key":
      return mode === "score_attack" ? Math.round(SCORE.key * comboMultiplier(event.combo)) : SCORE.key;
    case "miss":
      return mode === "precision" ? -SCORE.precisionMissPenalty : 0;
    case "question": {
      if (event.misses > 0) return SCORE.questionClear;
      return SCORE.questionClear + (mode === "precision" ? SCORE.precisionNoMissBonus : SCORE.noMissBonus);
    }
  }
}

/** 得点は 0 未満にしない */
export function applyScore(score: number, delta: number): number {
  return Math.max(0, score + delta);
}

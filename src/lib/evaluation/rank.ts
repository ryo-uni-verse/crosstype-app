import type { Enums } from "@/types/database";

export type EvalRank = Enums<"eval_rank">;

/**
 * 評価ランクの基準（DB の compute_eval_rank と同じ値）。
 * 実効WPM と 最低正確率 の両方を満たした最上位のランクになる。
 */
export const RANK_THRESHOLDS: ReadonlyArray<{ rank: Exclude<EvalRank, "D">; effectiveWpm: number; accuracy: number }> = [
  { rank: "S", effectiveWpm: 55, accuracy: 97 },
  { rank: "A", effectiveWpm: 42, accuracy: 95 },
  { rank: "B", effectiveWpm: 30, accuracy: 92 },
  { rank: "C", effectiveWpm: 18, accuracy: 85 },
];

export const RANK_ORDER: readonly EvalRank[] = ["S", "A", "B", "C", "D"];

export const RANK_LABEL: Record<EvalRank, string> = {
  S: "たいへん優れている",
  A: "優れている",
  B: "おおむね満足できる",
  C: "もう少し",
  D: "努力を要する",
};

export function computeRank(effectiveWpm: number, accuracy: number): EvalRank {
  for (const t of RANK_THRESHOLDS) {
    if (effectiveWpm >= t.effectiveWpm && accuracy >= t.accuracy) return t.rank;
  }
  return "D";
}

export type RankBasis = {
  rank: EvalRank;
  /** 各基準を満たしたか */
  rows: Array<{ rank: EvalRank; effectiveWpm: number; accuracy: number; speedOk: boolean; accuracyOk: boolean }>;
  /** 1 つ上のランクに足りない分（S なら null） */
  next: { rank: EvalRank; effectiveWpmGap: number; accuracyGap: number } | null;
};

const gap = (need: number, have: number) => Math.max(0, Math.round((need - have) * 10) / 10);

/** ランクの根拠（基準表と、1 つ上のランクまでの差） */
export function rankBasis(effectiveWpm: number, accuracy: number): RankBasis {
  const rank = computeRank(effectiveWpm, accuracy);
  const rows = RANK_THRESHOLDS.map((t) => ({
    rank: t.rank,
    effectiveWpm: t.effectiveWpm,
    accuracy: t.accuracy,
    speedOk: effectiveWpm >= t.effectiveWpm,
    accuracyOk: accuracy >= t.accuracy,
  }));
  const index = RANK_ORDER.indexOf(rank);
  const up = index > 0 ? RANK_THRESHOLDS[index - 1] : null;
  return {
    rank,
    rows,
    next: up
      ? { rank: up.rank, effectiveWpmGap: gap(up.effectiveWpm, effectiveWpm), accuracyGap: gap(up.accuracy, accuracy) }
      : null,
  };
}

/**
 * 長期の成長（日次・週次）。DB の get_daily_progress が返す日ごとの合計から計算する。
 * 平均は「プレイごとの WPM の平均」ではなく、合計打鍵 ÷ 合計時間（長いプレイほど重く数える）。
 */
export type DailyRow = {
  /** 日本時間の日付 YYYY-MM-DD */
  day: string;
  plays: number;
  correctKeys: number;
  misses: number;
  durationSec: number;
  bestEffectiveWpm: number;
};

export type Granularity = "day" | "week";
export type GrowthMetric = "effectiveWpm" | "wpm" | "accuracy";

export type PeriodPoint = {
  /** 期間の初日 YYYY-MM-DD */
  start: string;
  /** 軸の表示（日次 12/8、週次 12/8〜） */
  label: string;
  plays: number;
  correctKeys: number;
  wpm: number;
  accuracy: number;
  effectiveWpm: number;
  bestEffectiveWpm: number;
};

const round1 = (v: number) => Math.round(v * 10) / 10;

/** YYYY-MM-DD の週の月曜日 */
export function weekStart(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // 月曜 = 0
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

const shortLabel = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;

export function toPeriods(rows: readonly DailyRow[], granularity: Granularity): PeriodPoint[] {
  const groups = new Map<string, DailyRow[]>();
  for (const r of [...rows].sort((a, b) => a.day.localeCompare(b.day))) {
    const key = granularity === "week" ? weekStart(r.day) : r.day;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups.entries()].map(([start, rs]) => {
    const correct = rs.reduce((n, r) => n + r.correctKeys, 0);
    const misses = rs.reduce((n, r) => n + r.misses, 0);
    const minutes = rs.reduce((n, r) => n + r.durationSec, 0) / 60;
    const wpm = minutes > 0 ? correct / 5 / minutes : 0;
    const accuracy = correct + misses > 0 ? (correct * 100) / (correct + misses) : 0;
    return {
      start,
      label: granularity === "week" ? `${shortLabel(start)}〜` : shortLabel(start),
      plays: rs.reduce((n, r) => n + r.plays, 0),
      correctKeys: correct,
      wpm: round1(wpm),
      accuracy: round1(accuracy),
      effectiveWpm: round1(wpm * (accuracy / 100) ** 2),
      bestEffectiveWpm: Math.max(...rs.map((r) => r.bestEffectiveWpm)),
    };
  });
}

/** 単純移動平均（データが window 個そろうまでは、そこまでの平均） */
export function movingAverage(values: readonly number[], window: number): number[] {
  return values.map((_, i) => {
    const from = Math.max(0, i - window + 1);
    const slice = values.slice(from, i + 1);
    return round1(slice.reduce((a, b) => a + b, 0) / slice.length);
  });
}

/** 上昇率（%）。基準が 0 なら null */
export function changeRate(current: number, base: number): number | null {
  if (!(base > 0)) return null;
  return round1(((current - base) / base) * 100);
}

export type GrowthSummary = {
  latest: number | null;
  /** 直前の期間からの上昇率 */
  vsPrevious: number | null;
  /** 最初の期間からの上昇率 */
  vsFirst: number | null;
};

export function growthSummary(points: readonly PeriodPoint[], metric: GrowthMetric): GrowthSummary {
  if (points.length === 0) return { latest: null, vsPrevious: null, vsFirst: null };
  const latest = points[points.length - 1][metric];
  return {
    latest,
    vsPrevious: points.length >= 2 ? changeRate(latest, points[points.length - 2][metric]) : null,
    vsFirst: points.length >= 2 ? changeRate(latest, points[0][metric]) : null,
  };
}

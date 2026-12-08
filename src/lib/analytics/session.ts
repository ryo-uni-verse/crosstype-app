/**
 * 1 プレイ内の 10 秒ごとの WPM から、立ち上がり・中盤の安定性・終盤の疲労度を読む。
 * 区間が 3 つ（30 秒）未満のプレイは null。
 */
export type SessionPhases = {
  /** 序盤 1/3 の平均 ÷ 全体平均 × 100（100 未満 = 立ち上がりが遅い） */
  startup: number;
  /** 中盤 1/3 の (1 − 標準偏差 ÷ 平均) × 100（100 に近いほど一定のリズム） */
  stability: number;
  /** 終盤 1/3 が中盤 1/3 よりどれだけ落ちたか（%。0 以下 = 落ちていない） */
  fatigue: number;
  /** 区間の平均 WPM */
  average: number;
  /** 最高・最低の区間 */
  peak: { index: number; wpm: number };
  low: { index: number; wpm: number };
};

const mean = (xs: readonly number[]) => (xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length);
const round1 = (v: number) => Math.round(v * 10) / 10;

/** 長さ n の配列を前・中・後の 3 つに分ける（余りは中盤に寄せる） */
export function thirds<T>(xs: readonly T[]): [T[], T[], T[]] {
  const k = Math.floor(xs.length / 3);
  return [xs.slice(0, k), xs.slice(k, xs.length - k), xs.slice(xs.length - k)];
}

export function sessionPhases(series: readonly number[]): SessionPhases | null {
  if (series.length < 3) return null;
  const [first, middle, last] = thirds(series);
  const average = mean(series);
  const mid = mean(middle);
  const sd = Math.sqrt(mean(middle.map((x) => (x - mid) ** 2)));
  let peak = { index: 0, wpm: series[0] };
  let low = { index: 0, wpm: series[0] };
  series.forEach((wpm, index) => {
    if (wpm > peak.wpm) peak = { index, wpm };
    if (wpm < low.wpm) low = { index, wpm };
  });
  return {
    startup: average > 0 ? Math.round((mean(first) / average) * 100) : 0,
    stability: mid > 0 ? Math.max(0, Math.round((1 - sd / mid) * 100)) : 0,
    fatigue: mid > 0 ? round1(((mid - mean(last)) / mid) * 100) : 0,
    average: round1(average),
    peak,
    low,
  };
}

/** 持久力（後半 1/3 ÷ 前半 1/3 × 100、上限 100）。評価レポートの式と同じ。30 秒未満は null */
export function endurance(series: readonly number[]): number | null {
  if (series.length < 3) return null;
  const third = Math.ceil(series.length / 3);
  const first = mean(series.slice(0, third));
  const last = mean(series.slice(series.length - third));
  if (first <= 0) return last > 0 ? 100 : 0;
  return Math.round(Math.min(100, (last / first) * 100));
}

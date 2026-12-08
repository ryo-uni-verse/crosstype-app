/**
 * 評価レポートのレーダーチャート（5 軸・各 0〜100）。
 * すべて保存済みの記録（実効WPM・正確率・10 秒ごとの WPM・問題別結果）から計算するので、
 * 担任が後から開いても同じ値になる。
 */
export type RadarAxisKey = "speed" | "accuracy" | "endurance" | "stability" | "hard";

export type RadarAxis = {
  key: RadarAxisKey;
  label: string;
  /** 0〜100。計測できなかった軸は null */
  value: number | null;
  /** 何から計算したか（レポートに載せる） */
  description: string;
};

export type RadarInput = {
  effectiveWpm: number;
  accuracy: number;
  timeSeriesWpm: readonly number[];
  questions: ReadonlyArray<{ difficulty: number; correctKeys: number; misses: number }>;
};

/** 実効WPM 60 で満点（S ランクの基準 55 は 92 点） */
export const SPEED_FULL_MARK = 60;
/** 難問とみなす難易度 */
export const HARD_DIFFICULTY = 4;

const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)));
const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** 正確率 80% で 0、100% で満点 */
const accuracyScore = (accuracy: number) => clamp((accuracy - 80) * 5);

export function radarAxes(input: RadarInput): RadarAxis[] {
  const s = input.timeSeriesWpm;
  const third = Math.ceil(s.length / 3);

  let endurance: number | null = null;
  let stability: number | null = null;
  if (s.length >= 3) {
    const first = mean(s.slice(0, third));
    const last = mean(s.slice(s.length - third));
    endurance = first > 0 ? clamp((last / first) * 100) : last > 0 ? 100 : 0;
    const m = mean(s);
    const sd = Math.sqrt(mean(s.map((x) => (x - m) ** 2)));
    stability = m > 0 ? clamp((1 - sd / m) * 100) : 0;
  }

  const hard = input.questions.filter((q) => q.difficulty >= HARD_DIFFICULTY && q.correctKeys + q.misses > 0);
  const hardKeys = hard.reduce((n, q) => n + q.correctKeys, 0);
  const hardMisses = hard.reduce((n, q) => n + q.misses, 0);
  const hardScore = hardKeys + hardMisses > 0 ? accuracyScore((hardKeys * 100) / (hardKeys + hardMisses)) : null;

  return [
    {
      key: "speed",
      label: "速度",
      value: clamp((input.effectiveWpm / SPEED_FULL_MARK) * 100),
      description: `実効WPM ÷ ${SPEED_FULL_MARK} × 100`,
    },
    { key: "accuracy", label: "正確性", value: accuracyScore(input.accuracy), description: "正確率 80% で 0、100% で 100" },
    {
      key: "endurance",
      label: "持久力",
      value: endurance,
      description: "後半 1/3 の平均WPM ÷ 前半 1/3 の平均WPM（30 秒以上で計測）",
    },
    {
      key: "stability",
      label: "安定性",
      value: stability,
      description: "10 秒ごとの WPM のばらつきの小ささ（1 − 標準偏差 ÷ 平均）",
    },
    {
      key: "hard",
      label: "難問対応",
      value: hardScore,
      description: `難易度 ${HARD_DIFFICULTY} 以上の問題での正確率（80% で 0、100% で 100）`,
    },
  ];
}

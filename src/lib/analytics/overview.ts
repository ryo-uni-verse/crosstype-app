import { SPEED_FULL_MARK } from "@/lib/evaluation/radar";
import { endurance } from "./session";

/** ダッシュボードの総合レーダー（直近のプレイと教科別習熟度から。各 0〜100） */
export type OverviewInput = {
  recent: ReadonlyArray<{ effectiveWpm: number; accuracy: number; correctKeys: number; timeSeriesWpm: readonly number[] }>;
  /** 取り組んだ教科の習熟度 */
  masteryScores: readonly number[];
};

export type OverviewAxis = { key: string; label: string; value: number | null; description: string };

const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)));
const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function overviewAxes({ recent, masteryScores }: OverviewInput): OverviewAxis[] {
  const plays = recent.filter((r) => r.correctKeys >= 20);
  const keys = plays.reduce((n, r) => n + r.correctKeys, 0);
  // 打鍵数で重み付けした平均（数打鍵のプレイに引っ張られない）
  const weighted = (f: (r: (typeof plays)[number]) => number) =>
    keys > 0 ? plays.reduce((n, r) => n + f(r) * r.correctKeys, 0) / keys : null;
  const eff = weighted((r) => r.effectiveWpm);
  const acc = weighted((r) => r.accuracy);
  const endurances = plays.map((r) => endurance(r.timeSeriesWpm)).filter((v): v is number => v !== null);

  return [
    {
      key: "speed",
      label: "速度",
      value: eff === null ? null : clamp((eff / SPEED_FULL_MARK) * 100),
      description: `直近のプレイの実効WPM（打鍵数で加重平均）÷ ${SPEED_FULL_MARK} × 100`,
    },
    {
      key: "accuracy",
      label: "正確性",
      value: acc === null ? null : clamp((acc - 80) * 5),
      description: "直近のプレイの正確率（加重平均）。80% で 0、100% で 100",
    },
    {
      key: "endurance",
      label: "持久力",
      value: endurances.length === 0 ? null : clamp(mean(endurances)),
      description: "30 秒以上のプレイの「後半 1/3 ÷ 前半 1/3」の速度維持率の平均",
    },
    {
      key: "mastery",
      label: "教科別習熟度",
      value: masteryScores.length === 0 ? null : clamp(mean(masteryScores)),
      description: "取り組んだ教科の習熟度（カバー率 × 50 + 定着率 × 50）の平均",
    },
  ];
}

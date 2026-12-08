"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  growthSummary,
  movingAverage,
  toPeriods,
  type DailyRow,
  type Granularity,
  type GrowthMetric,
} from "@/lib/analytics/growth";
import { CHART, TOOLTIP_STYLE } from "./chart-theme";
import { formatRate, Segmented, StatTile } from "./segmented";

const METRICS: ReadonlyArray<{ value: GrowthMetric; label: string; unit: string }> = [
  { value: "effectiveWpm", label: "実効WPM", unit: "" },
  { value: "wpm", label: "WPM", unit: "" },
  { value: "accuracy", label: "正確率", unit: "%" },
];
const WINDOW: Record<Granularity, number> = { day: 7, week: 4 };

/** 日次・週次の推移と移動平均、前回比・初回比 */
export function GrowthChart({ daily }: { daily: DailyRow[] }) {
  const [granularity, setGranularity] = useState<Granularity>("day");
  const [metric, setMetric] = useState<GrowthMetric>("effectiveWpm");
  const points = useMemo(() => toPeriods(daily, granularity), [daily, granularity]);
  const window = WINDOW[granularity];
  const ma = useMemo(() => movingAverage(points.map((p) => p[metric]), window), [points, metric, window]);
  const data = points.map((p, i) => ({ label: p.label, value: p[metric], ma: ma[i], plays: p.plays }));
  const summary = growthSummary(points, metric);
  const info = METRICS.find((m) => m.value === metric)!;
  const unitName = granularity === "day" ? "日" : "週";
  const prev = formatRate(summary.vsPrevious);
  const first = formatRate(summary.vsFirst);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="集計の単位"
          value={granularity}
          onChange={setGranularity}
          options={[
            { value: "day", label: "日次" },
            { value: "week", label: "週次" },
          ]}
        />
        <Segmented label="指標" value={metric} onChange={setMetric} options={METRICS} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <StatTile
          label={`最新の${unitName}`}
          value={summary.latest === null ? "—" : `${summary.latest.toFixed(1)}${info.unit}`}
          testId="growth-latest"
        />
        <StatTile label={`前回比（前の${unitName}から）`} value={prev.text} tone={prev.tone} testId="growth-prev" />
        <StatTile label={`初回比（最初の${unitName}から）`} value={first.text} tone={first.tone} testId="growth-first" />
      </div>
      {points.length < 2 ? (
        <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          2 {unitName}分以上の記録がたまると推移のグラフが表示されます。
        </p>
      ) : (
        <div className="h-64" data-testid="growth-chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: CHART.ink, fontSize: 11 }} stroke={CHART.grid} minTickGap={16} />
              <YAxis
                tick={{ fill: CHART.ink, fontSize: 11 }}
                stroke={CHART.grid}
                domain={metric === "accuracy" ? ["dataMin - 2", 100] : [0, "auto"]}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(v, name) => [`${Number(v).toFixed(1)}${info.unit}`, name]}
              />
              <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
              <Line
                name={info.label}
                dataKey="value"
                stroke={CHART.brand}
                strokeWidth={2}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
              <Line
                name={`移動平均（${window}${unitName}）`}
                dataKey="ma"
                stroke={CHART.compare}
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="text-xs text-slate-500">
        {unitName}ごとに「合計打鍵数 ÷ 合計時間」で集計しています（20 打鍵未満のプレイは除外）。
      </p>
    </div>
  );
}

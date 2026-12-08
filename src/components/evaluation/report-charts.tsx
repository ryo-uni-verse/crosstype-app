"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RadarAxis } from "@/lib/evaluation/radar";

/** 系列は 1 つだけなので凡例は付けない。色はブランド色 1 色、目盛り・グリッドは控えめに */
const BRAND = "#4338ca";
const GRID = "#e2e8f0";
const INK = "#475569";

export function ReportRadar({ axes }: { axes: RadarAxis[] }) {
  const data = axes.map((a) => ({ label: a.label, value: a.value ?? 0, measured: a.value !== null }));
  return (
    <RadarChart width={300} height={260} data={data} outerRadius={90} aria-label="評価レーダーチャート">
      <PolarGrid stroke={GRID} />
      <PolarAngleAxis dataKey="label" tick={{ fill: INK, fontSize: 12, fontWeight: 600 }} />
      <PolarRadiusAxis domain={[0, 100]} tickCount={5} tick={false} axisLine={false} />
      <Radar dataKey="value" stroke={BRAND} strokeWidth={2} fill={BRAND} fillOpacity={0.18} isAnimationActive={false} dot={{ r: 3, fill: BRAND }} />
      <Tooltip
        formatter={(v, _n, item) => [(item.payload as { measured: boolean }).measured ? `${v} 点` : "計測不足", "得点"]}
        contentStyle={{ fontSize: 12, borderRadius: 8 }}
      />
    </RadarChart>
  );
}

export function ReportSeries({ series, durationSec }: { series: number[]; durationSec: number }) {
  const data = series.map((wpm, i) => ({ t: Math.min((i + 1) * 10, Math.round(durationSec)), wpm }));
  return (
    <LineChart width={340} height={180} data={data} margin={{ top: 8, right: 12, bottom: 4, left: -12 }} aria-label="10秒ごとのWPM">
      <CartesianGrid stroke={GRID} vertical={false} />
      <XAxis dataKey="t" tick={{ fill: INK, fontSize: 10 }} tickFormatter={(t) => `${t}秒`} stroke={GRID} />
      <YAxis tick={{ fill: INK, fontSize: 10 }} stroke={GRID} allowDecimals={false} />
      <Line type="monotone" dataKey="wpm" stroke={BRAND} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
      <Tooltip formatter={(v) => [`${v} WPM`, "速度"]} labelFormatter={(t) => `${t} 秒まで`} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
    </LineChart>
  );
}

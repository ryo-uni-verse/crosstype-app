"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { OverviewAxis } from "@/lib/analytics/overview";
import { CHART, TOOLTIP_STYLE } from "./chart-theme";

export function OverviewRadar({ axes }: { axes: OverviewAxis[] }) {
  const data = axes.map((a) => ({ label: a.label, value: a.value ?? 0, measured: a.value !== null }));
  return (
    <div className="space-y-3">
      <div className="h-60" data-testid="overview-radar">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} outerRadius="68%" margin={{ top: 8, right: 48, bottom: 8, left: 48 }}>
            <PolarGrid stroke={CHART.grid} />
            <PolarAngleAxis dataKey="label" tick={{ fill: CHART.ink, fontSize: 12, fontWeight: 600 }} />
            <PolarRadiusAxis domain={[0, 100]} tickCount={5} tick={false} axisLine={false} />
            <Radar dataKey="value" stroke={CHART.brand} strokeWidth={2} fill={CHART.brand} fillOpacity={0.18} dot={{ r: 3, fill: CHART.brand }} isAnimationActive={false} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(v, _n, item) => [(item.payload as { measured: boolean }).measured ? `${v} 点` : "データ不足", "得点"]}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <table className="w-full text-sm" data-testid="overview-table">
        <tbody>
          {axes.map((a) => (
            <tr key={a.key} className="border-b border-slate-100 align-top">
              <th className="py-1.5 pr-2 text-left font-semibold whitespace-nowrap text-slate-700">{a.label}</th>
              <td className="py-1.5 pr-2 text-right font-mono font-bold tabular-nums">{a.value ?? "—"}</td>
              <td className="py-1.5 text-[11px] text-slate-500">{a.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type MasteryBar = { subject: string; name: string; score: number; coverage: number; retention: number };

/** 教科別習熟度（横棒。値は 1 つなので 1 色） */
export function MasteryBars({ rows }: { rows: MasteryBar[] }) {
  return (
    <div className="h-56" data-testid="mastery-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 24, bottom: 0, left: 8 }} barCategoryGap={6}>
          <CartesianGrid stroke={CHART.grid} horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tick={{ fill: CHART.ink, fontSize: 11 }} stroke={CHART.grid} />
          <YAxis type="category" dataKey="name" width={64} tick={{ fill: CHART.ink, fontSize: 12 }} stroke={CHART.grid} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: "#f1f5f9" }}
            formatter={(v, _n, item) => {
              const r = item.payload as MasteryBar;
              return [`${v}（カバー率 ${r.coverage}%・定着率 ${r.retention}%）`, "習熟度"];
            }}
          />
          <Bar dataKey="score" fill={CHART.brand} radius={[0, 4, 4, 0]} isAnimationActive={false} label={{ position: "right", fontSize: 11, fill: CHART.ink }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { modeLabel, subjectName } from "@/lib/analytics/export";
import { sessionPhases, thirds } from "@/lib/analytics/session";
import { formatDateTimeJst } from "@/lib/evaluation/format";
import type { SessionMode } from "@/lib/game/modes";
import type { SubjectCode } from "@/lib/subjects";
import { CHART, TOOLTIP_STYLE } from "./chart-theme";
import { StatTile } from "./segmented";

export type SessionOption = {
  id: string;
  createdAt: string;
  mode: SessionMode;
  subject: SubjectCode | null;
  durationSec: number;
  effectiveWpm: number;
  timeSeriesWpm: number[];
};

/** 1 プレイ内の 10 秒ごとの WPM と、立ち上がり・中盤の安定性・終盤の疲労度 */
export function SessionChart({ sessions }: { sessions: SessionOption[] }) {
  const [id, setId] = useState(sessions[0]?.id ?? "");
  const s = sessions.find((x) => x.id === id) ?? sessions[0];
  if (!s) {
    return (
      <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        30 秒以上のプレイをすると、区間ごとの速度の変化が表示されます。
      </p>
    );
  }
  const series = s.timeSeriesWpm;
  const phases = sessionPhases(series);
  const data = series.map((wpm, i) => ({ t: Math.min((i + 1) * 10, Math.round(s.durationSec)), wpm }));
  const [first, middle] = thirds(data);
  const midStart = middle[0]?.t;
  const lastStart = data[first.length + middle.length]?.t;

  return (
    <div className="space-y-3">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-slate-700">プレイを選ぶ</span>
        <select
          value={s.id}
          onChange={(e) => setId(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
          data-testid="session-select"
        >
          {sessions.map((x) => (
            <option key={x.id} value={x.id}>
              {formatDateTimeJst(x.createdAt)}・{modeLabel(x.mode)}・{subjectName(x.subject)}・実効
              {x.effectiveWpm.toFixed(1)}
            </option>
          ))}
        </select>
      </label>
      {phases && (
        <div className="grid grid-cols-3 gap-2" data-testid="session-phases">
          <StatTile
            label="立ち上がり（序盤 ÷ 平均）"
            value={`${phases.startup}%`}
            sub={phases.startup < 90 ? "出だしがゆっくり" : "すぐに速度が出ている"}
          />
          <StatTile
            label="中盤の安定性"
            value={`${phases.stability}`}
            sub={phases.stability >= 80 ? "一定のリズム" : "速度にむらがある"}
          />
          <StatTile
            label="終盤の疲労度（中盤からの低下）"
            value={`${phases.fatigue > 0 ? "−" : "+"}${Math.abs(phases.fatigue).toFixed(1)}%`}
            sub={phases.fatigue > 10 ? "終盤に速度が落ちている" : "最後まで速度を維持"}
            tone={phases.fatigue > 10 ? "down" : undefined}
          />
        </div>
      )}
      <div className="h-56" data-testid="session-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
            <CartesianGrid stroke={CHART.grid} vertical={false} />
            {phases && midStart !== undefined && lastStart !== undefined && (
              <>
                <ReferenceArea x1={data[0].t} x2={midStart} fill="#f1f5f9" fillOpacity={0.8} label={{ value: "序盤", fontSize: 10, fill: CHART.ink, position: "insideTop" }} />
                <ReferenceArea x1={lastStart} x2={data[data.length - 1].t} fill="#f1f5f9" fillOpacity={0.8} label={{ value: "終盤", fontSize: 10, fill: CHART.ink, position: "insideTop" }} />
              </>
            )}
            <XAxis dataKey="t" tick={{ fill: CHART.ink, fontSize: 11 }} tickFormatter={(t) => `${t}秒`} stroke={CHART.grid} />
            <YAxis tick={{ fill: CHART.ink, fontSize: 11 }} stroke={CHART.grid} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v} WPM`, "速度"]} labelFormatter={(t) => `${t} 秒まで`} />
            <Line dataKey="wpm" stroke={CHART.brand} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {phases && (
        <p className="text-xs text-slate-500">
          最高 {phases.peak.wpm} WPM（{(phases.peak.index + 1) * 10} 秒まで）・最低 {phases.low.wpm} WPM（
          {(phases.low.index + 1) * 10} 秒まで）・平均 {phases.average} WPM。区間を 3 つに分け、序盤・中盤・終盤を比べています。
        </p>
      )}
    </div>
  );
}

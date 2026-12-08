"use client";

import { useMemo, useState } from "react";
import { cn } from "@/components/ui/cn";
import { useSettingsHydration } from "@/hooks/use-settings-hydration";
import {
  aggregateByKey,
  HEAT_RAMP,
  heatColor,
  heatDomain,
  heatTextColor,
  MIN_KEY_SAMPLES,
  worstKeys,
  type HeatMetric,
  type KeyCell,
  type KeyStatRow,
} from "@/lib/analytics/heatmap";
import { LAYOUTS, type KeyDef } from "@/lib/keyboard/layout";
import { useSettings } from "@/stores/settings-store";
import { Segmented } from "./segmented";

const UNIT = 44;
const GAP = 4;
const ROW_H = 44;
const METRIC_LABEL: Record<HeatMetric, string> = { missRate: "ミス率", avgLatency: "平均反応時間" };
const format = (metric: HeatMetric, v: number) => (metric === "missRate" ? `${v.toFixed(1)}%` : `${v} ms`);

/** キーボード・ヒートマップ（カスタム SVG）。配列はプレイ設定の JIS / US に合わせる */
export function KeyHeatmap({ rows }: { rows: KeyStatRow[] }) {
  useSettingsHydration();
  const layoutId = useSettings((s) => s.layout);
  const [metric, setMetric] = useState<HeatMetric>("missRate");
  const [hover, setHover] = useState<string | null>(null);
  const cells = useMemo(() => aggregateByKey(rows, layoutId), [rows, layoutId]);
  const list = [...cells.values()];
  const domain = heatDomain(list, metric);
  const layout = LAYOUTS[layoutId];

  // キーの座標（1 行目の幅を基準に、スペースキーは中央に置く）
  const rowWidth = (row: KeyDef[]) => row.reduce((w, k) => w + k.width * UNIT + GAP, -GAP);
  const fullWidth = Math.max(...layout.rows.map(rowWidth));
  const placed = layout.rows.flatMap((row, r) => {
    let x = row.length === 1 ? (fullWidth - rowWidth(row)) / 2 : 0;
    return row.map((k) => {
      const item = { def: k, x, y: r * (ROW_H + GAP), w: k.width * UNIT };
      x += k.width * UNIT + GAP;
      return item;
    });
  });
  const height = layout.rows.length * (ROW_H + GAP) - GAP;
  const hovered = hover ? cells.get(hover) : undefined;
  const hoveredDef = hover ? placed.find((p) => p.def.id === hover)?.def : undefined;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label="ヒートマップの指標"
          value={metric}
          onChange={setMetric}
          options={[
            { value: "missRate", label: "ミス率" },
            { value: "avgLatency", label: "平均反応時間" },
          ]}
        />
        <p className="text-xs text-slate-500">{layout.name}（設定で切り替え）</p>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${fullWidth} ${height}`}
          className="mx-auto block w-full min-w-[560px] max-w-3xl"
          role="img"
          aria-label={`キーボード・ヒートマップ（${METRIC_LABEL[metric]}）`}
          data-testid="key-heatmap"
          onMouseLeave={() => setHover(null)}
        >
          {placed.map(({ def, x, y, w }) => {
            if (def.id === "EnterSpacer") return null;
            const cell = cells.get(def.id);
            const value = cell?.[metric] ?? null;
            const fill = value !== null && domain ? heatColor(value, domain[0], domain[1]) : "#f8fafc";
            const text = value !== null ? heatTextColor(fill) : "#94a3b8";
            return (
              <g
                key={def.id}
                onMouseEnter={() => setHover(def.id)}
                onFocus={() => setHover(def.id)}
                tabIndex={cell ? 0 : -1}
                data-key={def.id}
                data-value={value ?? ""}
              >
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={w - 2}
                  height={ROW_H - 2}
                  rx={6}
                  fill={fill}
                  stroke={hover === def.id ? "#0f172a" : "#e2e8f0"}
                  strokeWidth={hover === def.id ? 2 : 1}
                />
                <text x={x + w / 2} y={y + 18} textAnchor="middle" fontSize={13} fontWeight={600} fill={text} fontFamily="ui-monospace, monospace">
                  {def.label}
                </text>
                {value !== null && (
                  <text x={x + w / 2} y={y + 34} textAnchor="middle" fontSize={9.5} fill={text}>
                    {metric === "missRate" ? `${value.toFixed(1)}%` : value}
                  </text>
                )}
                <title>
                  {`${def.label || "Space"}: ${
                    cell
                      ? `${METRIC_LABEL[metric]} ${value === null ? "データ不足" : format(metric, value)}（打鍵 ${cell.hits}・ミス ${cell.misses}）`
                      : "データなし"
                  }`}
                </title>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {domain ? (
          <div className="flex items-center gap-2 text-xs text-slate-600" aria-hidden>
            <span>{format(metric, Math.round(domain[0] * 10) / 10)}</span>
            <span className="h-2.5 w-40 rounded-full" style={{ background: `linear-gradient(to right, ${HEAT_RAMP.join(",")})` }} />
            <span>{format(metric, Math.round(domain[1] * 10) / 10)} 以上</span>
            <span className="ml-2 inline-block size-3 rounded border border-slate-200 bg-slate-50" />
            <span>データ不足（{MIN_KEY_SAMPLES} 回未満）</span>
          </div>
        ) : (
          <p className="text-sm text-slate-500">まだキーの記録がありません。プレイすると表示されます。</p>
        )}
        <p className="h-5 text-xs text-slate-700" aria-live="polite">
          {hovered && hoveredDef
            ? `${hoveredDef.label || "Space"}: ミス率 ${hovered.missRate === null ? "—" : `${hovered.missRate}%`}・平均反応時間 ${hovered.avgLatency === null ? "—" : `${hovered.avgLatency} ms`}（打鍵 ${hovered.hits}・ミス ${hovered.misses}）`
            : ""}
        </p>
      </div>

      <WorstKeys cells={list} metric={metric} labelOf={(id) => placed.find((p) => p.def.id === id)?.def.label || "Space"} />
    </div>
  );
}

function WorstKeys({ cells, metric, labelOf }: { cells: KeyCell[]; metric: HeatMetric; labelOf: (id: string) => string }) {
  const worst = worstKeys(cells, metric);
  if (worst.length === 0) return null;
  return (
    <div>
      <h3 className="text-xs font-bold text-slate-700">{METRIC_LABEL[metric]}が大きいキー（上位 5）</h3>
      <ol className="mt-1 flex flex-wrap gap-2 text-sm" data-testid="worst-keys">
        {worst.map((c, i) => (
          <li key={c.keyId} className={cn("rounded-md border border-slate-200 bg-white px-2 py-1", i === 0 && "border-slate-400")}>
            <span className="font-mono font-bold">{labelOf(c.keyId)}</span>
            <span className="ml-1.5 text-xs text-slate-600 tabular-nums">{format(metric, c[metric] as number)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

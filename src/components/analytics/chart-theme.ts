/** グラフの共通色。系列はブランド色、比較用（移動平均など）は灰色の破線で区別する（色だけに頼らない） */
export const CHART = {
  brand: "#4338ca",
  compare: "#64748b",
  grid: "#e2e8f0",
  ink: "#475569",
  muted: "#94a3b8",
} as const;

export const TOOLTIP_STYLE = { fontSize: 12, borderRadius: 8, borderColor: "#e2e8f0" } as const;

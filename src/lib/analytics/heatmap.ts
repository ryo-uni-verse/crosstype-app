import { LAYOUTS, locateChar, type LayoutId } from "@/lib/keyboard/layout";

/** user_key_stats の 1 行（文字ごと） */
export type KeyStatRow = {
  key: string;
  hits: number;
  misses: number;
  latencySamples: number;
  totalLatencyMs: number;
};

/** 物理キーごとの集計（Shift の有無は同じキーにまとめる） */
export type KeyCell = {
  keyId: string;
  hits: number;
  misses: number;
  latencySamples: number;
  totalLatencyMs: number;
  /** ミス率（%）。打鍵が少ないキーは null */
  missRate: number | null;
  /** 平均反応時間（ms）。サンプルが少ないキーは null */
  avgLatency: number | null;
};

export type HeatMetric = "missRate" | "avgLatency";

/** これより少ないキーは「データ不足」として色を付けない */
export const MIN_KEY_SAMPLES = 10;

export function aggregateByKey(rows: readonly KeyStatRow[], layout: LayoutId): Map<string, KeyCell> {
  const cells = new Map<string, KeyCell>();
  for (const r of rows) {
    const loc = locateChar(layout, r.key);
    if (!loc) continue;
    const id = loc.key.id;
    const c = cells.get(id) ?? {
      keyId: id,
      hits: 0,
      misses: 0,
      latencySamples: 0,
      totalLatencyMs: 0,
      missRate: null,
      avgLatency: null,
    };
    c.hits += r.hits;
    c.misses += r.misses;
    c.latencySamples += r.latencySamples;
    c.totalLatencyMs += r.totalLatencyMs;
    cells.set(id, c);
  }
  for (const c of cells.values()) {
    const total = c.hits + c.misses;
    c.missRate = total >= MIN_KEY_SAMPLES ? Math.round((c.misses * 1000) / total) / 10 : null;
    c.avgLatency = c.latencySamples >= MIN_KEY_SAMPLES ? Math.round(c.totalLatencyMs / c.latencySamples) : null;
  }
  return cells;
}

/** 配列上のキーの順（ヒートマップの描画順） */
export function layoutKeyIds(layout: LayoutId): string[] {
  return LAYOUTS[layout].rows.flat().map((k) => k.id);
}

/** 単色（青）の連続スケール。薄い = 小さい、濃い = 大きい（ミス率・反応時間とも「濃いほど苦手」） */
export const HEAT_RAMP = [
  "#cce3fd",
  "#b6d5f8",
  "#9dc8f7",
  "#84b9f3",
  "#6aabf1",
  "#519ced",
  "#338ced",
  "#257de0",
  "#2370cd",
  "#1b64be",
  "#1757ac",
  "#0f4a96",
  "#0e3d7e",
] as const;

export function heatColor(value: number, min: number, max: number): string {
  if (!(max > min)) return HEAT_RAMP[0];
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return HEAT_RAMP[Math.round(t * (HEAT_RAMP.length - 1))];
}

/** 濃い色の上では白文字にする */
export function heatTextColor(color: string): string {
  return HEAT_RAMP.indexOf(color as (typeof HEAT_RAMP)[number]) >= 6 ? "#ffffff" : "#0f172a";
}

/** 色の範囲。ミス率は 0 から、反応時間は最小値から（外れ値に引っ張られないよう 95 パーセンタイルで頭打ち） */
export function heatDomain(cells: readonly KeyCell[], metric: HeatMetric): [number, number] | null {
  const values = cells.map((c) => c[metric]).filter((v): v is number => v !== null).sort((a, b) => a - b);
  if (values.length === 0) return null;
  const hi = values[Math.min(values.length - 1, Math.floor(values.length * 0.95))];
  const lo = metric === "missRate" ? 0 : values[0];
  return [lo, Math.max(hi, lo + (metric === "missRate" ? 1 : 10))];
}

/** 苦手キーの上位（表示用の表。色だけに頼らないため） */
export function worstKeys(cells: readonly KeyCell[], metric: HeatMetric, n = 5): KeyCell[] {
  return cells
    .filter((c) => c[metric] !== null)
    .sort((a, b) => (b[metric] as number) - (a[metric] as number))
    .slice(0, n);
}

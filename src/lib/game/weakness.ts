import { buildGraph, DEFAULT_PREFS } from "@/lib/typing";
import type { GameQuestion } from "./session";

/**
 * 苦手克服モードの出題選び（純粋関数）。
 *   1. ミス率が高いキー: ミス ÷（打鍵 + ミス + 10）。打鍵数が少ないキーが偶然の 1 ミスで上位に来ないよう、分母に 10 を足す
 *   2. 反応が遅いキー: サンプル 10 以上で、平均レイテンシが自分の中央値の 1.15 倍以上
 *   3. 間違えた用語: ミスした・ヒントを使った割合が高い問題
 * 出題は「間違えた用語」を最大で半分、残りを苦手キーを多く含む問題から選ぶ。
 */
export type KeyStatRow = {
  key_char: string;
  hit_count: number;
  miss_count: number;
  latency_samples: number;
  avg_latency_ms: number | null;
};

export type WeakKey = { key: string; value: number; label: string };

export type WeakKeyAnalysis = {
  missKeys: WeakKey[];
  slowKeys: WeakKey[];
  /** キー → 重み（出題選びに使う） */
  weights: Map<string, number>;
};

const MIN_MISSES = 2;
const MIN_LATENCY_SAMPLES = 10;
const SLOW_RATIO = 1.15;
const TOP_KEYS = 6;

function median(values: number[]): number {
  const v = [...values].sort((a, b) => a - b);
  if (v.length === 0) return 0;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/** 文字として打つキーだけを対象にする（Enter・Tab などの名前付きキーは除く） */
function isCharKey(key: string): boolean {
  return [...key].length === 1 || key === "Space";
}

export function analyzeWeakKeys(rows: readonly KeyStatRow[]): WeakKeyAnalysis {
  const charRows = rows.filter((r) => isCharKey(r.key_char));

  const missKeys = charRows
    .filter((r) => r.miss_count >= MIN_MISSES)
    .map((r) => ({ key: r.key_char, rate: r.miss_count / (r.hit_count + r.miss_count + 10) }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, TOP_KEYS)
    .map((r) => ({ key: r.key, value: r.rate, label: `ミス率 ${Math.round(r.rate * 100)}%` }));

  const timed = charRows.filter((r) => r.latency_samples >= MIN_LATENCY_SAMPLES && r.avg_latency_ms !== null);
  const med = median(timed.map((r) => Number(r.avg_latency_ms)));
  const slowKeys = timed
    .map((r) => ({ key: r.key_char, avg: Number(r.avg_latency_ms) }))
    .filter((r) => med > 0 && r.avg >= med * SLOW_RATIO)
    .sort((a, b) => b.avg - a.avg)
    .slice(0, TOP_KEYS)
    .map((r) => ({ key: r.key, value: r.avg, label: `平均 ${Math.round(r.avg)} ms` }));

  const weights = new Map<string, number>();
  const add = (key: string, w: number) => {
    const k = key === "Space" ? " " : key;
    weights.set(k, (weights.get(k) ?? 0) + w);
  };
  // 上位ほど重く（6 位 = 1、1 位 = 2）
  missKeys.forEach((k, i) => add(k.key, 2 - i / TOP_KEYS));
  slowKeys.forEach((k, i) => add(k.key, 1.5 - i / (TOP_KEYS * 2)));
  return { missKeys, slowKeys, weights };
}

/** 問題を打つときのキー列（ローマ字は既定の綴り） */
export function typingKeysFor(q: GameQuestion): string {
  try {
    const target = q.inputType === "romaji" ? (q.readingKana ?? "") : q.displayText;
    return buildGraph(target, q.inputType).preferredFrom(0, DEFAULT_PREFS);
  } catch {
    return "";
  }
}

/** 苦手キーをどれだけ含むか（長い問題が有利になりすぎないよう √長さ で割る） */
export function weaknessScore(keys: string, weights: ReadonlyMap<string, number>): number {
  if (keys.length === 0 || weights.size === 0) return 0;
  let sum = 0;
  for (const c of keys) sum += weights.get(c) ?? weights.get(c.toLowerCase()) ?? 0;
  return sum / Math.sqrt(keys.length);
}

export type WeaknessReason = "wrong" | "keys" | "random";

export type WeaknessPick = { question: GameQuestion; reason: WeaknessReason };

export function pickWeaknessQuestions(input: {
  candidates: readonly GameQuestion[];
  /** 間違えた割合が高い順の問題 ID */
  wrongQuestionIds: readonly string[];
  weights: ReadonlyMap<string, number>;
  count: number;
  random?: () => number;
}): WeaknessPick[] {
  const { candidates, wrongQuestionIds, weights, count } = input;
  const random = input.random ?? Math.random;
  const byId = new Map(candidates.map((q) => [q.id, q]));
  const picked: WeaknessPick[] = [];
  const used = new Set<string>();
  const take = (q: GameQuestion, reason: WeaknessReason) => {
    if (used.has(q.id) || picked.length >= count) return;
    used.add(q.id);
    picked.push({ question: q, reason });
  };

  // 1. 間違えた用語（最大で半分）
  const wrongQuota = Math.ceil(count / 2);
  for (const id of wrongQuestionIds) {
    if (picked.length >= wrongQuota) break;
    const q = byId.get(id);
    if (q) take(q, "wrong");
  }

  // 2. 苦手キーを多く含む問題: 上位 3 倍の候補からランダムに選ぶ（毎回同じ問題にならないように）
  const scored = candidates
    .filter((q) => !used.has(q.id))
    .map((q) => ({ q, score: weaknessScore(typingKeysFor(q), weights) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
  const pool = scored.slice(0, Math.max((count - picked.length) * 3, 1));
  while (picked.length < count && pool.length > 0) {
    const [s] = pool.splice(Math.floor(random() * pool.length), 1);
    take(s.q, "keys");
  }

  // 3. データが足りないときはランダムで補う
  const rest = candidates.filter((q) => !used.has(q.id));
  while (picked.length < count && rest.length > 0) {
    const [q] = rest.splice(Math.floor(random() * rest.length), 1);
    take(q, "random");
  }
  return picked;
}

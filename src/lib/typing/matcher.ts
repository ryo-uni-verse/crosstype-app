import { KANA_TABLE } from "./romaji/table";
import { DEFAULT_PREFS, type TypingGraph, type TypingPrefs } from "./types";

/** 判定中の仮説: pos から len 文字を cand の綴りで打っていて、offset 文字まで打ち終えている */
type Hypothesis = {
  pos: number;
  len: number;
  cand: string;
  offset: number;
  compound: boolean;
};

export type CompletedUnit = {
  /** 打ち終えた対象文字列（ローマ字モードではかな） */
  source: string;
  romaji: string;
  compound: boolean;
};

export type KeyResult =
  | { correct: true; expected: string; finished: boolean; completedUnits: CompletedUnit[] }
  | { correct: false; expected: string | null };

/**
 * 仮説集合（NFA）による入力判定。
 * キーごとに生きている仮説をすべて 1 文字進め、1 つでも残れば正打鍵、0 なら誤打鍵（状態は変えない）。
 * 単位を打ち終えた仮説は次の位置の全単位に展開されるので、si/shi、sha/si+lya、n/nn、kka/ltuka などの
 * 別解をすべて同時に追える。React や DOM には依存しない。
 */
export class TypingMatcher {
  private hyps: Hypothesis[];
  private typedKeys = "";
  private finished = false;
  private display: { remaining: string; progress: number } | null = null;

  constructor(
    readonly graph: TypingGraph,
    private prefs: TypingPrefs = DEFAULT_PREFS,
  ) {
    if (graph.text.length === 0) throw new Error("打鍵対象が空です");
    this.hyps = this.expand(0);
  }

  /** ここまでに正しく打った綴り */
  get typed(): string {
    return this.typedKeys;
  }

  get isFinished(): boolean {
    return this.finished;
  }

  /** 残りのおすすめ綴り（表示用。この通りに打てば必ず受理される） */
  get remaining(): string {
    return this.computeDisplay().remaining;
  }

  /** 次に打つおすすめのキー（終了後は null） */
  get nextKey(): string | null {
    return this.finished ? null : this.remaining[0] ?? null;
  }

  /** 打ち終えた対象文字数（かな／文字単位。表示の色分け用） */
  get progress(): number {
    return this.finished ? this.graph.text.length : this.computeDisplay().progress;
  }

  setPrefs(prefs: TypingPrefs): void {
    if (prefs !== this.prefs) {
      this.prefs = prefs;
      this.display = null;
    }
  }

  input(key: string): KeyResult {
    const expected = this.nextKey;
    if (this.finished || key.length !== 1) return { correct: false, expected };

    const next: Hypothesis[] = [];
    const seen = new Set<string>();
    const completedUnits: CompletedUnit[] = [];
    let finished = false;

    const push = (h: Hypothesis) => {
      const id = `${h.pos}|${h.len}|${h.cand}|${h.offset}`;
      if (!seen.has(id)) {
        seen.add(id);
        next.push(h);
      }
    };

    for (const h of this.hyps) {
      if (h.cand[h.offset] !== key) continue;
      if (h.offset + 1 < h.cand.length) {
        push({ ...h, offset: h.offset + 1 });
        continue;
      }
      // 単位を打ち終えた
      completedUnits.push({
        source: this.graph.text.slice(h.pos, h.pos + h.len),
        romaji: h.cand,
        compound: h.compound,
      });
      const nextPos = h.pos + h.len;
      if (nextPos >= this.graph.text.length) finished = true;
      else this.expand(nextPos).forEach(push);
    }

    if (!finished && next.length === 0) return { correct: false, expected };

    this.typedKeys += key;
    this.hyps = finished ? [] : next;
    this.finished = finished;
    this.display = null;
    return { correct: true, expected: expected ?? key, finished, completedUnits };
  }

  private expand(pos: number): Hypothesis[] {
    return this.graph
      .unitsAt(pos)
      .flatMap((u) => u.candidates.map((cand) => ({ pos, len: u.len, cand, offset: 0, compound: u.compound })));
  }

  /**
   * 表示に使う仮説を選ぶ:
   *   1. おすすめ綴りと矛盾しないもの（学習した好み・既定の表示を保つ）
   *   2. なければ残りが最短のもの（例: "sh" まで打ったら しゃ は "sha" と表示）
   */
  private computeDisplay(): { remaining: string; progress: number } {
    if (this.display) return this.display;
    const { graph, prefs } = this;

    let best: { h: Hypothesis; rest: string; score: number } | null = null;
    for (const h of this.hyps) {
      const rest = h.cand.slice(h.offset) + graph.preferredFrom(h.pos + h.len, prefs);
      const typedInUnit = h.cand.slice(0, h.offset);
      const pref = graph.preferredFrom(h.pos, prefs);
      const consistent = pref.startsWith(typedInUnit) && pref.slice(typedInUnit.length) === rest;
      const score = consistent ? -1 : rest.length;
      if (!best || score < best.score) best = { h, rest, score };
    }

    if (!best) {
      this.display = { remaining: "", progress: graph.text.length };
      return this.display;
    }

    const { h } = best;
    const literalPartial =
      graph.kind !== "romaji" && !h.compound && h.cand === graph.text.slice(h.pos, h.pos + h.len) ? h.offset : 0;
    this.display = { remaining: best.rest, progress: h.pos + literalPartial };
    return this.display;
  }
}

/**
 * 打ち終えた単位から表示の好みを学習する（ローマ字モードのみで呼ぶ）。
 * 変化がなければ同じオブジェクトを返す（再計算・再描画を避けるため）。
 */
export function learnPrefs(prefs: TypingPrefs, units: readonly CompletedUnit[]): TypingPrefs {
  // 同じ打鍵で複数の単位が完了した（解釈が曖昧な）ときは学習しない
  if (units.length !== 1) return prefs;
  let next = prefs;
  const update = (patch: Partial<TypingPrefs>) => {
    next = { ...next, ...patch };
  };

  for (const u of units) {
    const head = u.source[0];
    if (u.compound) {
      if (head === "ん" && next.nDisplay !== "n") update({ nDisplay: "n" });
      if (head === "っ" && next.sokuon !== "double") update({ sokuon: "double" });
      continue;
    }
    if (!(u.source in KANA_TABLE)) continue; // 英数字・記号

    if (u.source === "ん") {
      if (next.nDisplay !== "nn") update({ nDisplay: "nn" });
    } else if (u.source === "っ") {
      const sokuon = u.romaji.startsWith("x") ? "xtu" : "ltu";
      if (next.sokuon !== sokuon) update({ sokuon });
      continue;
    }
    if (next.choices[u.source] !== u.romaji) {
      update({ choices: { ...next.choices, [u.source]: u.romaji } });
    }
  }
  return next;
}

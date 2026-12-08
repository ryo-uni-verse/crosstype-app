import { buildLiteralGraph, type LiteralOptions } from "./literal";
import { buildRomajiGraph } from "./romaji/graph";
import type { InputKind, TypingGraph } from "./types";

export { TypingMatcher, learnPrefs, type CompletedUnit, type KeyResult } from "./matcher";
export { DEFAULT_PREFS, UntypeableTextError, type InputKind, type TypingGraph, type TypingPrefs } from "./types";

/** 問題の入力種別に応じたグラフを作る（romaji は読みがな、english/code は表示テキストが打鍵対象） */
export function buildGraph(target: string, kind: InputKind, options: LiteralOptions = {}): TypingGraph {
  return kind === "romaji" ? buildRomajiGraph(target) : buildLiteralGraph(target, kind, options);
}

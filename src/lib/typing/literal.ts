import { normalizeLiteral } from "./romaji/normalize";
import { UntypeableTextError, type InputKind, type TypingGraph, type Unit } from "./types";

export const INDENT = "    ";

export type LiteralOptions = {
  /** コードで Enter のあと行頭インデントを自動入力する（エディタ風） */
  autoIndent?: boolean;
};

const isTypeable = (ch: string) => ch === "\n" || /^[ -~]$/.test(ch);

/**
 * 英文・コード用のグラフ。基本は 1 文字 = 1 単位（大文字小文字・記号を厳密に判定）。
 * コードでは次の 2 つを追加する:
 *   - 行頭の 4 スペースは「スペース 4 回」でも「Tab 1 回」でも可
 *   - autoIndent 時、改行 + 次行のインデントを Enter 1 回で打てる合成単位
 */
export function buildLiteralGraph(
  input: string,
  kind: Exclude<InputKind, "romaji">,
  { autoIndent = false }: LiteralOptions = {},
): TypingGraph {
  const isCode = kind === "code";
  const text = normalizeLiteral(isCode ? input.replace(/\t/g, INDENT) : input, { collapseSpaces: !isCode });
  const n = text.length;
  const units: Unit[][] = new Array(n);

  for (let i = 0; i < n; i++) {
    if (!isTypeable(text[i])) throw new UntypeableTextError(text, i);
  }

  const lineStart = (i: number) => text.lastIndexOf("\n", i - 1) + 1;
  const indentLength = (from: number) => {
    let k = 0;
    while (text[from + k] === " ") k++;
    return k;
  };

  for (let i = 0; i < n; i++) {
    const list: Unit[] = [];
    const ch = text[i];

    if (isCode && ch === " ") {
      const start = lineStart(i);
      const isLeading = text.slice(start, i).trim() === "" && (i - start) % INDENT.length === 0;
      if (isLeading && text.startsWith(INDENT, i)) {
        list.push({ len: INDENT.length, candidates: ["\t", INDENT], compound: false });
      }
    }
    if (isCode && ch === "\n" && autoIndent) {
      const k = indentLength(i + 1);
      if (k > 0) list.push({ len: 1 + k, candidates: ["\n"], compound: true });
    }
    list.push({ len: 1, candidates: [ch], compound: false });
    units[i] = list;
  }

  const preferred: string[] = new Array(n + 1);
  preferred[n] = "";
  for (let i = n - 1; i >= 0; i--) {
    const best = units[i][0]; // 長い単位（Tab・自動インデント）を先頭に積んである
    preferred[i] = best.candidates[0] + preferred[i + best.len];
  }

  return {
    kind,
    text,
    unitsAt: (pos) => units[pos] ?? [],
    preferredFrom: (pos) => preferred[pos] ?? "",
  };
}

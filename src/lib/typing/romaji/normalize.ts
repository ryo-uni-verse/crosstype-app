/**
 * 打鍵対象テキストの正規化。
 *  - NFKC: 全角英数字・記号 → 半角、半角カナ → 全角カナ
 *  - カタカナ → ひらがな（ヴ → ゔ、ヵ/ヶ → ゕ/ゖ）
 *  - 波ダッシュ等の表記ゆれを統一
 *  - ローマ字モードでは英字を小文字にそろえる（CapsLock の影響を受けないように）
 */
const KATAKANA_START = 0x30a1; // ァ
const KATAKANA_END = 0x30f6; // ヶ
const KANA_OFFSET = 0x60;

const SYMBOL_MAP: Record<string, string> = {
  "〜": "~",
  "～": "~",
  "−": "-",
  "‐": "-",
  "―": "ー",
  "　": " ",
};

export function katakanaToHiragana(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    out += code >= KATAKANA_START && code <= KATAKANA_END ? String.fromCodePoint(code - KANA_OFFSET) : ch;
  }
  return out;
}

export function normalizeKana(text: string): string {
  const nfkc = text.normalize("NFKC");
  let out = "";
  for (const ch of katakanaToHiragana(nfkc)) {
    out += SYMBOL_MAP[ch] ?? ch;
  }
  return out.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * 英文・コードの正規化（スマートクォート等をキーボードで打てる文字へ）
 *   collapseSpaces: 英文では連続空白を 1 つにまとめる（コードでは保持）
 */
export function normalizeLiteral(text: string, { collapseSpaces }: { collapseSpaces: boolean }): string {
  let out = text
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐‑‒–—―−]/g, "-")
    .replace(/ /g, " ")
    .replace(/…/g, "...");
  if (collapseSpaces) out = out.replace(/\s+/g, " ").trim();
  else out = out.replace(/[ \t]+$/gm, "").replace(/^\n+|\n+$/g, "");
  return out;
}

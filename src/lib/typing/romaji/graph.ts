import { DEFAULT_PREFS, UntypeableTextError, type TypingGraph, type TypingPrefs, type Unit } from "../types";
import { normalizeKana } from "./normalize";
import { isLiteralChar, KANA_TABLE, MAX_UNIT_LENGTH } from "./table";

/** っ の重ね打ちに使える子音（n・母音・記号・l/x 始まりは不可） */
const DOUBLABLE = /^[bcdfghjkmpqrstvwyz]/;
/** ん を n 1 打で済ませられない次の文字（母音・y・n・'） */
const N_SINGLE_BLOCKERS = new Set(["a", "i", "u", "e", "o", "y", "n", "'"]);

const uniq = (xs: string[]) => [...new Set(xs)];

/**
 * ひらがな列 → 位置ごとの打鍵単位の集合。
 * 後ろから組み立てることで、「ん + (っ + か)」= nkka のような再帰的な合成も自然に扱える。
 */
export function buildRomajiGraph(input: string): TypingGraph {
  const text = normalizeKana(input);
  const n = text.length;
  const units: Unit[][] = new Array(n);

  for (let i = n - 1; i >= 0; i--) {
    const list: Unit[] = [];

    for (let len = Math.min(MAX_UNIT_LENGTH, n - i); len >= 1; len--) {
      const cands = KANA_TABLE[text.slice(i, i + len)];
      if (cands) list.push({ len, candidates: cands, compound: false });
    }
    if (list.length === 0) {
      if (!isLiteralChar(text[i])) throw new UntypeableTextError(text, i);
      list.push({ len: 1, candidates: [text[i]], compound: false });
    }

    const ch = text[i];
    if (i + 1 < n && (ch === "っ" || ch === "ん")) {
      // 次の位置の単位ごとに、長さの同じ合成単位へまとめる
      const byLen = new Map<number, string[]>();
      for (const next of units[i + 1]) {
        for (const c of next.candidates) {
          const made: string[] = [];
          if (ch === "っ" && DOUBLABLE.test(c)) {
            made.push(c[0] + c);
            if (c.startsWith("ch")) made.push(`t${c}`); // tchi
          } else if (ch === "ん" && !N_SINGLE_BLOCKERS.has(c[0])) {
            made.push(`n${c}`);
          }
          if (made.length) {
            const key = 1 + next.len;
            byLen.set(key, [...(byLen.get(key) ?? []), ...made]);
          }
        }
      }
      for (const [len, cands] of byLen) list.push({ len, candidates: uniq(cands), compound: true });
    }

    units[i] = list;
  }

  // 直近の prefs に対する表示綴りのキャッシュ（prefs は変更のたびに別オブジェクトになる）
  let memoPrefs: TypingPrefs | null = null;
  let cache = new Map<number, string>();

  /** 表示用の綴り（優先順: 学習した綴り → 既定）。長い単位（拗音を 1 単位で打つ）を優先 */
  const pickBase = (pos: number, prefs: TypingPrefs): { len: number; romaji: string } => {
    const base = units[pos].filter((u) => !u.compound).sort((a, b) => b.len - a.len)[0];
    const kana = text.slice(pos, pos + base.len);
    const chosen = prefs.choices[kana];
    return { len: base.len, romaji: chosen && base.candidates.includes(chosen) ? chosen : base.candidates[0] };
  };

  const preferredFrom = (pos: number, prefs: TypingPrefs = DEFAULT_PREFS): string => {
    if (memoPrefs !== prefs) {
      memoPrefs = prefs;
      cache = new Map();
    }
    // 後ろから埋める（再帰の深さを避ける）
    for (let p = n; p >= pos; p--) {
      if (cache.has(p)) continue;
      if (p === n) {
        cache.set(p, "");
        continue;
      }
      const ch = text[p];
      const rest = cache.get(p + 1);
      let value: string | undefined;
      if (ch === "っ" && prefs.sokuon === "double" && rest && DOUBLABLE.test(rest)) {
        value = rest[0] + rest;
      } else if (ch === "っ" && prefs.sokuon !== "double") {
        value = prefs.sokuon + rest;
      } else if (ch === "ん" && prefs.nDisplay === "n" && rest && !N_SINGLE_BLOCKERS.has(rest[0])) {
        value = `n${rest}`;
      }
      if (value === undefined) {
        const { len, romaji } = pickBase(p, prefs);
        value = romaji + cache.get(p + len)!;
      }
      cache.set(p, value);
    }
    return cache.get(pos)!;
  };

  return {
    kind: "romaji",
    text,
    unitsAt: (pos) => units[pos] ?? [],
    preferredFrom,
  };
}

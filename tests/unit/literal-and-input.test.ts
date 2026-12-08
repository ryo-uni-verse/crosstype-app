import { describe, expect, it } from "vitest";
import { buildGraph, TypingMatcher, UntypeableTextError } from "@/lib/typing";
import { interpretKey, type KeyLike } from "@/lib/typing/key-event";
import { normalizeLiteral } from "@/lib/typing/romaji/normalize";

function run(target: string, kind: "english" | "code", keys: string[], autoIndent = false) {
  const m = new TypingMatcher(buildGraph(target, kind, { autoIndent }));
  let misses = 0;
  for (const k of keys) if (!m.input(k).correct) misses++;
  return { misses, finished: m.isFinished, m };
}
const chars = (s: string) => [...s];

describe("英文", () => {
  it("大文字小文字・記号を厳密に判定する", () => {
    expect(run("Hello, World!", "english", chars("Hello, World!"))).toMatchObject({ misses: 0, finished: true });
    // 小文字 h はミス（ミスでは進まない）→ 大文字 H で続行できる
    expect(run("Hello", "english", chars("hHello"))).toMatchObject({ misses: 1, finished: true });
  });

  it("スマートクォート・連続空白を正規化する", () => {
    expect(normalizeLiteral("It’s  “ok” — yes", { collapseSpaces: true })).toBe(`It's "ok" - yes`);
    expect(run("We’re here.", "english", chars("We're here."))).toMatchObject({ misses: 0, finished: true });
  });

  it("ASCII 以外はエラー", () => {
    expect(() => buildGraph("こんにちは", "english")).toThrow(UntypeableTextError);
  });

  it("進捗は文字単位", () => {
    const { m } = run("abc", "english", chars("ab"));
    expect(m.progress).toBe(2);
    expect(m.nextKey).toBe("c");
  });
});

describe("Python コード", () => {
  const code = 'if x > 0:\n    print("positive")';

  it("インデントは Tab 1 回でもスペース 4 回でもよい", () => {
    const head = chars("if x > 0:\n");
    const tail = chars('print("positive")');
    expect(run(code, "code", [...head, "\t", ...tail])).toMatchObject({ misses: 0, finished: true });
    expect(run(code, "code", [...head, " ", " ", " ", " ", ...tail])).toMatchObject({ misses: 0, finished: true });
  });

  it("表示上のおすすめは Tab", () => {
    const m = new TypingMatcher(buildGraph(code, "code"));
    for (const k of chars("if x > 0:\n")) m.input(k);
    expect(m.nextKey).toBe("\t");
  });

  it("自動インデント: Enter だけで次行のインデントまで進む（手で打っても可）", () => {
    const head = chars("if x > 0:\n");
    const tail = chars('print("positive")');
    expect(run(code, "code", [...head, ...tail], true)).toMatchObject({ misses: 0, finished: true });
    expect(run(code, "code", [...head, "\t", ...tail], true)).toMatchObject({ misses: 0, finished: true });
  });

  it("行の途中のスペースは Tab で代用できない", () => {
    expect(run("a = 1", "code", ["a", "\t"]).misses).toBe(1);
  });

  it("8 スペースのインデントは Tab 2 回", () => {
    const src = "for i in a:\n    if i:\n        print(i)";
    const keys = [...chars("for i in a:\n"), "\t", ...chars("if i:\n"), "\t", "\t", ...chars("print(i)")];
    expect(run(src, "code", keys)).toMatchObject({ misses: 0, finished: true });
  });

  it("ソース中のタブ文字は 4 スペースとして扱う", () => {
    expect(buildGraph("if a:\n\tb", "code").text).toBe("if a:\n    b");
  });
});

describe("KeyboardEvent の解釈", () => {
  const ev = (key: string, extra: Partial<KeyLike> = {}): KeyLike => ({
    key,
    isComposing: false,
    keyCode: 0,
    repeat: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...extra,
  });

  it("IME 入力中を検出する", () => {
    expect(interpretKey(ev("a", { isComposing: true }), "romaji")).toEqual({ kind: "ime" });
    expect(interpretKey(ev("Process"), "romaji")).toEqual({ kind: "ime" });
    expect(interpretKey(ev("a", { keyCode: 229 }), "romaji")).toEqual({ kind: "ime" });
  });

  it("ローマ字では大文字を小文字に、英文では区別する", () => {
    expect(interpretKey(ev("A"), "romaji")).toEqual({ kind: "char", char: "a" });
    expect(interpretKey(ev("A"), "english")).toEqual({ kind: "char", char: "A" });
  });

  it("Enter・Tab はコードでのみ文字として扱う", () => {
    expect(interpretKey(ev("Enter"), "code")).toEqual({ kind: "char", char: "\n" });
    expect(interpretKey(ev("Tab"), "code")).toEqual({ kind: "char", char: "\t" });
    expect(interpretKey(ev("Enter"), "romaji")).toEqual({ kind: "ignore" });
  });

  it("修飾キー単体・ショートカット・自動リピート・Backspace は無視", () => {
    for (const e of [ev("Shift"), ev("c", { ctrlKey: true }), ev("a", { repeat: true }), ev("Backspace")]) {
      expect(interpretKey(e, "english")).toEqual({ kind: "ignore" });
    }
  });
});

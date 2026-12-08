import { describe, expect, it } from "vitest";
import { buildSeedSql, deterministicUuid, loadSeedSets } from "../../scripts/build-seed.mts";
import { buildGraph, TypingMatcher } from "@/lib/typing";

const sets = loadSeedSets();

describe("シードデータ", () => {
  it("6教科すべてに公式問題集がある", () => {
    const subjects = new Set(sets.map((s) => s.subject));
    expect([...subjects].sort()).toEqual(["english", "info", "japanese", "math", "science", "social"]);
  });

  it("問題集の key が重複しない", () => {
    const keys = sets.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("UUID は決定的で、形式が正しい", () => {
    expect(deterministicUuid("a")).toBe(deterministicUuid("a"));
    expect(deterministicUuid("a")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("SQL を生成できる（読みがなの文字種を検証）", () => {
    expect(() => buildSeedSql(sets)).not.toThrow();
  });

  for (const set of sets) {
    it(`${set.title}: 全問がガイドどおりにミスなしで打ち切れる`, () => {
      for (const q of set.questions) {
        const target = set.inputType === "romaji" ? q.reading! : q.display;
        const m = new TypingMatcher(buildGraph(target, set.inputType, { autoIndent: false }));
        let guard = 0;
        while (!m.isFinished && guard++ < 2000) {
          expect(m.input(m.nextKey!).correct, `${q.display}`).toBe(true);
        }
        expect(m.isFinished, q.display).toBe(true);
        expect(q.hint, `${q.display} のヒント`).toBeTruthy();
        expect(q.explanation, `${q.display} の解説`).toBeTruthy();
      }
    });
  }
});

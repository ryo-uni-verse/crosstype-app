import { describe, expect, it } from "vitest";
import { autoDifficulty, buildSeedSql, deterministicUuid, loadSeedSets } from "../../scripts/build-seed.mts";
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

  it("練習用の問題には全問に単元（「科目 > 単元」、60 文字以内）がある", () => {
    for (const set of sets.filter((s) => !s.testPool)) {
      for (const q of set.questions) {
        const unit = q.unit ?? set.unit;
        expect(unit, `${set.key}: ${q.display}`).toMatch(/^.+ > .+$/);
        expect(unit!.length).toBeLessThanOrEqual(60);
      }
    }
  });

  it("問題は ID ごとに上書きし、消えた問題だけを削除する（生徒の成績を消さない）", () => {
    const sql = buildSeedSql(sets.slice(0, 1));
    expect(sql).toMatch(/on conflict \(id\) do update set set_id = excluded\.set_id/);
    expect(sql).toMatch(/delete from public\.questions where set_id = '[0-9a-f-]+' and id not in \(/);
    expect(sql).not.toMatch(/delete from public\.questions where set_id = '[0-9a-f-]+';/);
  });

  for (const set of sets) {
    it(`${set.title}: 全問がガイドどおりにミスなしで打ち切れる`, () => {
      for (const q of set.questions) {
        const inputType = q.inputType ?? set.inputType;
        const target = inputType === "romaji" ? q.reading! : q.display;
        const m = new TypingMatcher(buildGraph(target, inputType, { autoIndent: false }));
        let guard = 0;
        while (!m.isFinished && guard++ < 2000) {
          expect(m.input(m.nextKey!).correct, `${q.display}`).toBe(true);
        }
        expect(m.isFinished, q.display).toBe(true);
        // 評価テストの出題は表示打ちだけなので、ヒント・解説は練習用の問題集だけに求める
        if (!set.testPool) {
          expect(q.hint, `${q.display} のヒント`).toBeTruthy();
          expect(q.explanation, `${q.display} の解説`).toBeTruthy();
        }
      }
    });
  }

  describe("評価テストの出題プール", () => {
    const pools = sets.filter((s) => s.testPool);
    const difficultyOf = (set: (typeof sets)[number], q: (typeof sets)[number]["questions"][number]) => {
      const inputType = q.inputType ?? set.inputType;
      const target = inputType === "romaji" ? q.reading! : q.display;
      return q.difficulty ?? autoDifficulty([...target].length, inputType);
    };

    it("6教科すべてにプールがある", () => {
      expect(pools.map((s) => s.subject).sort()).toEqual(["english", "info", "japanese", "math", "science", "social"]);
    });

    it("各プールに難易度 1〜5 がそろっている", () => {
      for (const set of pools) {
        const levels = new Set(set.questions.map((q) => difficultyOf(set, q)));
        expect([...levels].sort(), set.title).toEqual([1, 2, 3, 4, 5]);
      }
    });

    it("全体で かな と 英字 の両方を含み、どちらも 3 割以上ある", () => {
      const all = pools.flatMap((set) => set.questions.map((q) => q.inputType ?? set.inputType));
      const kana = all.filter((t) => t === "romaji").length / all.length;
      expect(kana).toBeGreaterThan(0.3);
      expect(kana).toBeLessThan(0.7);
    });

    it("プールは非公開・評価テスト用として出力される", () => {
      const sql = buildSeedSql(pools);
      expect(sql).toMatch(/, false, true, null\)/);
      expect(sql).not.toMatch(/, true, false, null\)/);
    });
  });
});

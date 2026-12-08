import { describe, expect, it } from "vitest";
import type { GameQuestion } from "@/lib/game/session";
import { analyzeWeakKeys, pickWeaknessQuestions, typingKeysFor, weaknessScore, type KeyStatRow } from "@/lib/game/weakness";

const row = (key: string, hits: number, misses: number, samples = 0, avg: number | null = null): KeyStatRow => ({
  key_char: key,
  hit_count: hits,
  miss_count: misses,
  latency_samples: samples,
  avg_latency_ms: avg,
});

const q = (id: string, reading: string, inputType: GameQuestion["inputType"] = "romaji"): GameQuestion => ({
  id,
  displayText: reading,
  readingKana: inputType === "romaji" ? reading : null,
  promptHint: null,
  explanation: null,
  inputType,
  difficulty: 1,
});

describe("苦手キーの分析", () => {
  it("ミスが 2 回未満のキーと、打鍵数が多く偶然のミスのキーは上位に来ない", () => {
    const a = analyzeWeakKeys([row("a", 500, 5), row("z", 20, 6), row("q", 3, 1), row("Enter", 10, 9)]);
    expect(a.missKeys.map((k) => k.key)).toEqual(["z", "a"]);
  });

  it("反応が遅いキーは中央値の 1.15 倍以上（サンプル 10 以上）", () => {
    const a = analyzeWeakKeys([
      row("a", 100, 0, 50, 150),
      row("s", 100, 0, 50, 160),
      row("d", 100, 0, 50, 170),
      row("p", 100, 0, 50, 260),
      row("x", 100, 0, 5, 900), // サンプル不足
    ]);
    expect(a.slowKeys.map((k) => k.key)).toEqual(["p"]);
    expect(a.weights.get("p")).toBeGreaterThan(0);
  });

  it("データがなければ重みは空", () => {
    expect(analyzeWeakKeys([]).weights.size).toBe(0);
  });
});

describe("出題選び", () => {
  it("打鍵キー列はローマ字の既定の綴り", () => {
    expect(typingKeysFor(q("1", "しゃしん"))).toBe("syasinn");
    expect(typingKeysFor(q("2", "Hello", "english"))).toBe("Hello");
  });

  it("苦手キーを多く含む問題ほど高得点", () => {
    const w = new Map([["z", 2]]);
    expect(weaknessScore("zazz", w)).toBeGreaterThan(weaknessScore("zaaa", w));
    expect(weaknessScore("aaaa", w)).toBe(0);
  });

  it("間違えた用語は最大で半分、残りは苦手キー、足りなければランダム", () => {
    const candidates = [
      q("w1", "かき"),
      q("w2", "すし"),
      q("w3", "てら"),
      q("z1", "ぜんざい"),
      q("z2", "ずが"),
      q("n1", "あい"),
    ];
    const picks = pickWeaknessQuestions({
      candidates,
      wrongQuestionIds: ["w1", "w2", "w3", "missing"],
      weights: new Map([["z", 2]]),
      count: 4,
      random: () => 0,
    });
    expect(picks.map((p) => p.reason)).toEqual(["wrong", "wrong", "keys", "keys"]);
    expect(picks.slice(2).map((p) => p.question.id).sort()).toEqual(["z1", "z2"]);
    expect(new Set(picks.map((p) => p.question.id)).size).toBe(4);
  });

  it("データがないときはランダムに出題数ぶん選ぶ", () => {
    const candidates = [q("a", "あ"), q("b", "い"), q("c", "う")];
    const picks = pickWeaknessQuestions({ candidates, wrongQuestionIds: [], weights: new Map(), count: 5 });
    expect(picks).toHaveLength(3);
    expect(picks.every((p) => p.reason === "random")).toBe(true);
  });
});

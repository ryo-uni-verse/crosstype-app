import { describe, expect, it } from "vitest";
import { announceAnswered, announceHint, announceMiss, announceQuestion, describeKey } from "@/lib/a11y/announce";
import { DISPLAY_INIT_SCRIPT, DISPLAY_STORAGE_KEY, parseDisplayPrefs } from "@/lib/a11y/display";

const term = {
  displayText: "ビット",
  readingKana: "びっと",
  promptHint: "情報量の最小単位",
  explanation: "0 か 1",
  inputType: "romaji" as const,
};

describe("display prefs", () => {
  it("parses the persisted zustand shape and falls back on bad values", () => {
    expect(parseDisplayPrefs({ state: { fontScale: "large", motion: "reduce", announceKeys: true }, version: 1 })).toEqual({
      fontScale: "large",
      motion: "reduce",
      announceKeys: true,
    });
    expect(parseDisplayPrefs({ state: { fontScale: "huge", motion: 1 } })).toEqual({
      fontScale: "normal",
      motion: "system",
      announceKeys: false,
    });
    expect(parseDisplayPrefs(null).fontScale).toBe("normal");
  });

  it("the init script reads the same storage key and is self-contained", () => {
    expect(DISPLAY_INIT_SCRIPT).toContain(JSON.stringify(DISPLAY_STORAGE_KEY));
    expect(() => new Function(DISPLAY_INIT_SCRIPT)).not.toThrow();
  });
});

describe("typing announcements", () => {
  it("names keys for a screen reader", () => {
    expect(describeKey(" ")).toBe("スペース");
    expect(describeKey("k")).toBe("K");
    expect(describeKey("K")).toBe("大文字のK");
    expect(describeKey("(")).toBe("左かっこ");
    expect(describeKey("7")).toBe("7");
  });

  it("reads a learning question with its reading", () => {
    expect(announceQuestion(term, { index: 0, total: 10, quiz: false, target: "びっと" })).toBe(
      "第1問、全10問。ビット、読み びっと。情報量の最小単位。",
    );
  });

  it("reads a quiz question without revealing the answer", () => {
    const text = announceQuestion(term, { index: 2, total: null, quiz: true, target: "びっと" });
    expect(text).toBe("第3問。この用語は？ 情報量の最小単位。読みは3文字。");
    expect(text).not.toContain("ビット");
  });

  it("reads code questions by line count", () => {
    const code = { ...term, inputType: "code" as const, promptHint: "変数に代入", displayText: "x = 1\nprint(x)" };
    expect(announceQuestion(code, { index: 0, total: null, quiz: false, target: "x = 1\nprint(x)" })).toBe(
      "第1問。変数に代入。コード 2 行。",
    );
  });

  it("gives the answer and meaning after a missed quiz question", () => {
    expect(announceAnswered(term, { firstTry: true, quiz: true })).toBe("初回正答、ビット。");
    expect(announceAnswered(term, { firstTry: false, quiz: true })).toBe("もう一度覚えよう。答えは ビット。意味は 情報量の最小単位。");
    expect(announceAnswered(term, { firstTry: false, quiz: false })).toBe("完了。");
  });

  it("reads hints step by step", () => {
    expect(announceHint(term, 1, "びっと", 0)).toBe("ヒント1。最初は び。");
    expect(announceHint(term, 3, "びっと", 0)).toBe("答えは ビット、読み びっと。");
  });

  it("reads misses with or without the next key", () => {
    expect(announceMiss(" ")).toBe("ミス。次は スペース。");
    expect(announceMiss(null)).toBe("ミス。");
  });
});

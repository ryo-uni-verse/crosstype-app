import { describe, expect, it } from "vitest";
import {
  answerLabel,
  formulaLabel,
  formulaParts,
  prepareQuestion,
  quizLabel,
  quizPrompt,
  reorderUsed,
} from "@/lib/game/question-kinds";
import { isQuizQuestion } from "@/lib/game/quiz";
import type { GameQuestion } from "@/lib/game/session";
import { checkKind, parseYear, reorderChunks, splitCloze } from "@/lib/questions/kinds";

const base = (over: Partial<GameQuestion>): GameQuestion => ({
  id: "q1",
  displayText: "",
  readingKana: null,
  promptHint: null,
  explanation: null,
  inputType: "english",
  difficulty: 1,
  ...over,
});

describe("formulaParts", () => {
  const show = (f: string) => formulaParts(f).map((p) => (p.kind === "base" ? p.text : `${p.kind}(${p.text})`)).join("");
  it("元素の後の数字は下付き、^ の後と式の終わりの + - は上付き", () => {
    expect(show("H2O")).toBe("Hsub(2)O");
    expect(show("H2SO4")).toBe("Hsub(2)SOsub(4)");
    expect(show("SO4^2-")).toBe("SOsub(4)sup(2-)");
    expect(show("NH4+")).toBe("NHsub(4)sup(+)");
    expect(show("Na^+")).toBe("Nasup(+)");
    expect(show("Cl-")).toBe("Clsup(-)");
    expect(show("Ca(OH)2")).toBe("Ca(OH)sub(2)");
    expect(show("2H2")).toBe("2Hsub(2)");
    expect(show("CO2")).toBe("COsub(2)");
  });
  it("読み上げ用の説明", () => {
    expect(formulaLabel("SO4^2-")).toBe("SO 下付き4 上付き2-");
  });
});

describe("年代", () => {
  const q = base({
    displayText: "1543年 鉄砲伝来",
    readingKana: "1543ねんてっぽうでんらい",
    inputType: "romaji",
    promptHint: "種子島に漂着したポルトガル人が鉄砲を伝えた",
    kind: "year",
  });

  it("parseYear: 年・出来事・出来事の読み", () => {
    expect(parseYear("1543年 鉄砲伝来", "1543ねんてっぽうでんらい")).toEqual({ year: "1543", event: "鉄砲伝来", eventReading: "てっぽうでんらい" });
    expect(parseYear("鉄砲伝来", null)).toBeNull();
    expect(parseYear("1543年 鉄砲伝来", "てっぽうでんらい")?.eventReading).toBeNull();
  });

  it("クイズ: 出来事 → 年（半角数字で打つ）", () => {
    const p = prepareQuestion(q, "quiz", () => 0.9);
    expect(p).toMatchObject({ displayText: "1543", readingKana: null, inputType: "english" });
    expect(quizLabel(p)).toBe("何年？");
    expect(quizPrompt(p)).toEqual({ main: "鉄砲伝来", sub: q.promptHint });
    expect(answerLabel(p)).toBe("1543年 鉄砲伝来");
    expect(p.id).toBe("q1");
  });

  it("クイズ: 年 → 出来事（読みから年を外す）", () => {
    const p = prepareQuestion(q, "quiz", () => 0.1);
    expect(p).toMatchObject({ displayText: "鉄砲伝来", readingKana: "てっぽうでんらい", inputType: "romaji" });
    expect(quizLabel(p)).toBe("1543年の出来事は？");
    expect(quizPrompt(p).main).toBe(q.promptHint);
  });

  it("読みが分けられなければ「出来事 → 年」だけ、学習形式はそのまま", () => {
    const noReading = { ...q, readingKana: "てっぽうでんらい" };
    expect(prepareQuestion(noReading, "quiz", () => 0.1).displayText).toBe("1543");
    const learning = prepareQuestion(q, "learning", () => 0.1);
    expect(learning.displayText).toBe("1543年 鉄砲伝来");
    expect(learning.layout).toMatchObject({ type: "year", direction: "both" });
  });
});

describe("並べ替え・穴埋め", () => {
  it("語群は元の順と違う並びにする", () => {
    const q = base({ displayText: "I want to go", kind: "reorder", promptHint: "行きたい" });
    for (const r of [0, 0.3, 0.99]) {
      const p = prepareQuestion(q, "quiz", () => r);
      expect(p.layout?.type).toBe("reorder");
      if (p.layout?.type !== "reorder") return;
      expect([...p.layout.chunks].sort()).toEqual(["I", "go", "to", "want"]);
      expect(p.layout.chunks).not.toEqual(["I", "want", "to", "go"]);
    }
  });

  it("追加情報の chunks（複数語のまとまり）", () => {
    expect(reorderChunks("I look forward to it", { chunks: ["I", "look forward", "to", "it"] })).toEqual(["I", "look forward", "to", "it"]);
    expect(reorderUsed(["I", "look forward", "to", "it"], 0)).toBe(0);
    expect(reorderUsed(["I", "look forward", "to", "it"], 1)).toBe(1);
    expect(reorderUsed(["I", "look forward", "to", "it"], 14)).toBe(2);
  });

  it("穴埋め: 空欄は 1 つだけ", () => {
    expect(splitCloze("I'm looking forward ( ) seeing you.")).toEqual({ before: "I'm looking forward ", after: " seeing you." });
    expect(splitCloze("He ___ a student.")).toEqual({ before: "He ", after: " a student." });
    expect(splitCloze("（　）は日本の首都")).toEqual({ before: "", after: "は日本の首都" });
    expect(splitCloze("( ) and ( )")).toBeNull();
    expect(splitCloze("no blank")).toBeNull();
    const p = prepareQuestion(base({ displayText: "to", kind: "cloze", promptHint: "I'm looking forward ( ) seeing you." }), "quiz");
    expect(answerLabel(p)).toBe("I'm looking forward to seeing you.");
    expect(quizLabel(p)).toBe("空欄に入る語は？");
  });
});

describe("説明文", () => {
  it("クイズ形式でも模範解答を見せて打つ（表示打ち）", () => {
    const q = base({ displayText: "光合成とは…", kind: "explain", promptHint: "光合成とは何か", inputType: "romaji" });
    expect(isQuizQuestion(q)).toBe(false);
    expect(prepareQuestion(q, "quiz", () => 0).layout).toEqual({ type: "explain", template: null, keywords: [] });
    expect(prepareQuestion({ ...q, extra: { template: "define", keywords: ["光"] } }, "quiz").layout).toEqual({
      type: "explain",
      template: "define",
      keywords: ["光"],
    });
  });
});

describe("checkKind", () => {
  const ok = { reading: null, input: "english" as const, hint: "h", extra: {} };
  it("形式ごとの書き方を確かめる", () => {
    expect(checkKind({ ...ok, kind: "formula", display: "H₂O" }).errors).toHaveLength(1);
    expect(checkKind({ ...ok, kind: "formula", display: "SO4^2-" }).errors).toEqual([]);
    expect(checkKind({ ...ok, kind: "year", display: "鉄砲伝来" }).errors).toHaveLength(1);
    expect(checkKind({ ...ok, kind: "year", display: "1543年 鉄砲伝来", input: "romaji", reading: "てっぽう" }).warnings).toHaveLength(1);
    expect(checkKind({ ...ok, kind: "reorder", display: "I go" }).errors).toEqual([]);
    expect(checkKind({ ...ok, kind: "reorder", display: "go" }).errors).toHaveLength(1);
    expect(checkKind({ ...ok, kind: "reorder", display: "I look", extra: { chunks: ["I", "see"] } }).errors).toHaveLength(1);
    expect(checkKind({ ...ok, kind: "reorder", display: "私は行く", input: "romaji" }).errors.length).toBeGreaterThan(0);
    expect(checkKind({ ...ok, kind: "cloze", display: "to", hint: "look forward ( ) it" }).errors).toEqual([]);
    expect(checkKind({ ...ok, kind: "cloze", display: "to", hint: "look forward to it" }).errors).toHaveLength(1);
    expect(checkKind({ ...ok, kind: "explain", display: "光で糖をつくる", extra: { template: "define", keywords: ["光"] } }).errors).toEqual([]);
    expect(checkKind({ ...ok, kind: "explain", display: "光で糖をつくる", extra: { template: "x", keywords: ["水"] } }).errors).toHaveLength(2);
    // キーワードは必須（将来の自由記述でキーワードを含むかを判定するため）
    expect(checkKind({ ...ok, kind: "explain", display: "光で糖をつくる", extra: { template: "define" } }).errors).toHaveLength(1);
    expect(checkKind({ ...ok, kind: "explain", display: "光で糖をつくる", extra: { template: "define", keywords: [] } }).errors[0]).toMatch(/キーワード/);
    expect(
      checkKind({ ...ok, kind: "explain", display: "あいうえおか", extra: { template: "define", keywords: ["あ", "い", "う", "え", "お", "か", "あ"] } }).errors,
    ).toHaveLength(1);
  });
});

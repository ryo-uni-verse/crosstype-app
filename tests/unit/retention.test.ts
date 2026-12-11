import { describe, expect, it } from "vitest";
import { defaultSettings, GAME_MODES, isDedicatedMode, MODE_INFO } from "@/lib/game/modes";
import { needsReview, summarizeTerms } from "@/lib/game/review";
import type { GameQuestion, QuestionAttempt } from "@/lib/game/session";
import {
  addDays,
  classMasteredRate,
  daysBetween,
  dueLabel,
  jstToday,
  masteredRate,
  nextSrsState,
  splitUnit,
  SRS_INTERVAL_DAYS,
} from "@/lib/game/srs";
import { listUnits } from "@/lib/game/units";

const TODAY = "2026-12-11";

describe("間隔反復（DB の apply_srs と同じ規則）", () => {
  it("間隔は 1・3・7・14・30 日", () => {
    expect(SRS_INTERVAL_DAYS.slice(1)).toEqual([1, 3, 7, 14, 30]);
  });

  it("クイズでヒントなし・ミスなし: 復習日が来ていれば 1 段階上がる", () => {
    expect(nextSrsState({ stage: 0, dueOn: null }, { isQuiz: true, failed: false }, TODAY)).toEqual({ stage: 1, dueOn: "2026-12-12" });
    expect(nextSrsState({ stage: 1, dueOn: TODAY }, { isQuiz: true, failed: false }, TODAY)).toEqual({ stage: 2, dueOn: "2026-12-14" });
    expect(nextSrsState({ stage: 3, dueOn: "2026-12-01" }, { isQuiz: true, failed: false }, TODAY)).toEqual({ stage: 4, dueOn: "2026-12-25" });
    expect(nextSrsState({ stage: 4, dueOn: TODAY }, { isQuiz: true, failed: false }, TODAY)).toEqual({ stage: 5, dueOn: "2027-01-10" });
  });

  it("段階 5（定着）はそれ以上上がらず、30 日後に復習", () => {
    expect(nextSrsState({ stage: 5, dueOn: TODAY }, { isQuiz: true, failed: false }, TODAY)).toEqual({ stage: 5, dueOn: "2027-01-10" });
  });

  it("復習日より前に答えても段階は上がらない（同じ日に何度も解いて稼げない）", () => {
    const s = { stage: 2, dueOn: "2026-12-13" };
    expect(nextSrsState(s, { isQuiz: true, failed: false }, TODAY)).toBe(s);
  });

  it("クイズでミス・ヒント・途中終了は段階 1 に戻り、翌日に復習", () => {
    expect(nextSrsState({ stage: 4, dueOn: "2026-12-20" }, { isQuiz: true, failed: true }, TODAY)).toEqual({ stage: 1, dueOn: "2026-12-12" });
  });

  it("学習形式は初めての問題だけ段階 1。段階は上げも下げもしない", () => {
    expect(nextSrsState({ stage: 0, dueOn: null }, { isQuiz: false, failed: true }, TODAY)).toEqual({ stage: 1, dueOn: "2026-12-12" });
    const s = { stage: 3, dueOn: TODAY };
    expect(nextSrsState(s, { isQuiz: false, failed: false }, TODAY)).toBe(s);
    expect(nextSrsState(s, { isQuiz: false, failed: true }, TODAY)).toBe(s);
  });

  it("日付の計算は月・年をまたげる", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(daysBetween("2026-12-11", "2027-01-10")).toBe(30);
    expect(dueLabel(TODAY, TODAY)).toBe("今日");
    expect(dueLabel("2026-12-12", TODAY)).toBe("明日");
    expect(dueLabel("2026-12-18", TODAY)).toBe("7日後");
    expect(dueLabel(null, TODAY)).toBe("—");
  });

  it("日本時間の今日（UTC 15:00 で日付が変わる）", () => {
    expect(jstToday(new Date("2026-12-11T14:59:59Z"))).toBe("2026-12-11");
    expect(jstToday(new Date("2026-12-11T15:00:00Z"))).toBe("2026-12-12");
  });

  it("定着率", () => {
    expect(masteredRate({ total: 40, stages: [20, 5, 5, 0, 0, 10], dueToday: 3 })).toBe(25);
    expect(masteredRate({ total: 0, stages: [0, 0, 0, 0, 0, 0], dueToday: 0 })).toBe(0);
    expect(classMasteredRate(30, 3, 100)).toBe(10);
    expect(classMasteredRate(1, 3, 100)).toBe(0.3);
    expect(classMasteredRate(5, 0, 100)).toBe(0);
  });
});

describe("単元", () => {
  it("「科目 > 単元」を分ける", () => {
    expect(splitUnit("情報I > データの活用")).toEqual({ course: "情報I", name: "データの活用" });
    expect(splitUnit("基本単語")).toEqual({ course: null, name: "基本単語" });
    expect(splitUnit(null)).toBeNull();
  });

  it("問題集の単元一覧（科目が 1 つなら単元名だけ、複数なら科目も表示）", () => {
    const one = listUnits([{ unit: "情報I > A" }, { unit: "情報I > B" }, { unit: "情報I > A" }, { unit: null }]);
    expect(one).toEqual([
      { unit: "情報I > A", label: "A", count: 2 },
      { unit: "情報I > B", label: "B", count: 1 },
    ]);
    const many = listUnits([{ unit: "物理基礎 > 運動" }, { unit: "化学基礎 > 物質" }]);
    expect(many.map((u) => u.label)).toEqual(["物理基礎 › 運動", "化学基礎 › 物質"]);
  });
});

describe("今日の復習モード", () => {
  it("専用画面のモードで、クイズ形式・全問出題が既定", () => {
    expect(GAME_MODES).toContain("review");
    expect(isDedicatedMode("review")).toBe(true);
    expect(isDedicatedMode("weakness")).toBe(true);
    expect(isDedicatedMode("score_attack")).toBe(false);
    const s = defaultSettings("review", 20);
    expect(s).toMatchObject({ format: "quiz", questionLimit: 20, timeLimitSec: null });
    expect(MODE_INFO.review.xpRate).toBe(1.0);
  });
});

describe("結果画面の用語の振り返り", () => {
  const q = (id: string, over: Partial<GameQuestion> = {}): GameQuestion => ({
    id,
    displayText: id,
    readingKana: null,
    promptHint: `${id} の意味`,
    explanation: `${id} の解説`,
    inputType: "english",
    difficulty: 1,
    ...over,
  });
  const a = (id: string, over: Partial<QuestionAttempt> = {}): QuestionAttempt => ({
    question_id: id,
    misses: 0,
    hint_level: 0,
    first_try: true,
    completed: true,
    correct_keys: 5,
    elapsed_ms: 1000,
    ...over,
  });
  const questions = [q("a"), q("b"), q("c"), q("code", { inputType: "code", promptHint: null })];

  it("クイズ: 初回正答・ヒントミスあり・途中終了を問題ごとにまとめる（出てきた順）", () => {
    const terms = summarizeTerms(
      [a("b"), a("a", { misses: 2 }), a("c", { completed: false, misses: 1 }), a("code")],
      questions,
      "quiz",
    );
    expect(terms.map((t) => [t.question.id, t.status])).toEqual([
      ["b", "first_try"],
      ["a", "with_help"],
      ["c", "unfinished"],
      ["code", "typed"],
    ]);
    expect(terms.filter(needsReview).map((t) => t.question.id)).toEqual(["a", "c"]);
  });

  it("同じ問題が複数回出たら、つまずいた方を残して回数を数える", () => {
    const [t] = summarizeTerms([a("a"), a("a", { hint_level: 2 }), a("a")], questions, "quiz");
    expect(t).toMatchObject({ status: "with_help", count: 3, maxHint: 2 });
  });

  it("学習形式は「入力」として扱う。見つからない問題は無視する", () => {
    const terms = summarizeTerms([a("a", { misses: 3 }), a("zzz")], questions, "learning");
    expect(terms).toHaveLength(1);
    expect(terms[0]).toMatchObject({ status: "typed", misses: 3 });
    expect(needsReview(terms[0])).toBe(false);
  });
});

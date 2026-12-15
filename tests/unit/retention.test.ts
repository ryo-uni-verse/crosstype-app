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
  REVIEW_DAILY_LIMIT,
  REVIEW_NEW_LIMIT,
  SRS_GRADUATED_STAGE,
  SRS_INTERVAL_DAYS,
  SRS_STAGE_LABEL,
} from "@/lib/game/srs";
import { listUnits } from "@/lib/game/units";

const TODAY = "2026-12-11";

describe("間隔反復（DB の apply_srs と同じ規則）", () => {
  const clean = { isQuiz: true, missed: false, hinted: false };
  const hinted = { isQuiz: true, missed: false, hinted: true };
  const missed = { isQuiz: true, missed: true, hinted: false };

  it("間隔は 1・3・7・14 日。段階 5 は卒業済み（定着済み）", () => {
    expect(SRS_INTERVAL_DAYS.slice(1)).toEqual([1, 3, 7, 14]);
    expect(SRS_STAGE_LABEL[SRS_GRADUATED_STAGE]).toBe("卒業済み（定着済み）");
    expect(REVIEW_DAILY_LIMIT).toBe(10);
    expect(REVIEW_NEW_LIMIT).toBe(3);
  });

  it("初めての問題をヒントなし・ミスなしで答えると段階 1（連続には数えない）", () => {
    expect(nextSrsState({ stage: 0, dueOn: null, streak: 0 }, clean, TODAY)).toEqual({ stage: 1, dueOn: "2026-12-12", streak: 0 });
  });

  it("復習日にヒントなし・ミスなし: 1 段階上がり、連続 +1。2 回続くと卒業（復習日なし）", () => {
    const s1 = nextSrsState({ stage: 1, dueOn: TODAY, streak: 0 }, clean, TODAY);
    expect(s1).toEqual({ stage: 2, dueOn: "2026-12-14", streak: 1 });
    expect(nextSrsState({ ...s1, dueOn: TODAY }, clean, TODAY)).toEqual({ stage: 5, dueOn: null, streak: 2 });
    expect(nextSrsState({ stage: 3, dueOn: "2026-12-01", streak: 0 }, clean, TODAY)).toEqual({ stage: 4, dueOn: "2026-12-25", streak: 1 });
  });

  it("段階は 4 で止まり、卒業は連続で決まる", () => {
    expect(nextSrsState({ stage: 4, dueOn: TODAY, streak: 0 }, clean, TODAY)).toEqual({ stage: 4, dueOn: "2026-12-25", streak: 1 });
  });

  it("復習日より前に答えても変わらない（同じ日に 2 回答えて卒業はできない）", () => {
    const s = { stage: 2, dueOn: "2026-12-13", streak: 1 };
    expect(nextSrsState(s, clean, TODAY)).toBe(s);
  });

  it("ヒントあり正答: 段階は据え置き・翌日もう一度・連続は 0", () => {
    expect(nextSrsState({ stage: 3, dueOn: TODAY, streak: 1 }, hinted, TODAY)).toEqual({ stage: 3, dueOn: "2026-12-12", streak: 0 });
    expect(nextSrsState({ stage: 0, dueOn: null, streak: 0 }, hinted, TODAY)).toEqual({ stage: 1, dueOn: "2026-12-12", streak: 0 });
  });

  it("ミス・途中終了は段階 1 に戻り、翌日に復習", () => {
    expect(nextSrsState({ stage: 4, dueOn: "2026-12-20", streak: 1 }, missed, TODAY)).toEqual({ stage: 1, dueOn: "2026-12-12", streak: 0 });
  });

  it("卒業した問題は、どの形式で打っても変わらない", () => {
    const g = { stage: 5, dueOn: null, streak: 2 };
    expect(nextSrsState(g, missed, TODAY)).toBe(g);
    expect(nextSrsState(g, { isQuiz: false, missed: true, hinted: false }, TODAY)).toBe(g);
  });

  it("学習形式は初めての問題だけ段階 1。段階は上げも下げもしない", () => {
    expect(nextSrsState({ stage: 0, dueOn: null, streak: 0 }, { isQuiz: false, missed: true, hinted: false }, TODAY)).toEqual({
      stage: 1,
      dueOn: "2026-12-12",
      streak: 0,
    });
    const s = { stage: 3, dueOn: TODAY, streak: 1 };
    expect(nextSrsState(s, { isQuiz: false, missed: false, hinted: false }, TODAY)).toBe(s);
    expect(nextSrsState(s, { isQuiz: false, missed: true, hinted: true }, TODAY)).toBe(s);
  });

  it("学習形式のフェードアウト: お題だけ（2）はクイズと同じ。復習日に 2 回続けば卒業", () => {
    const recall = { isQuiz: false, missed: false, hinted: false, fade: 2 as const };
    expect(nextSrsState({ stage: 3, dueOn: TODAY, streak: 1 }, recall, TODAY)).toEqual({ stage: 5, dueOn: null, streak: 2 });
    expect(nextSrsState({ stage: 3, dueOn: TODAY, streak: 0 }, { ...recall, hinted: true }, TODAY)).toEqual({
      stage: 3,
      dueOn: "2026-12-12",
      streak: 0,
    });
  });

  it("学習形式のフェードアウト: 頭文字（1）は復習日に 1 段階上がるが、卒業の連続には数えない", () => {
    const initial = { isQuiz: false, missed: false, hinted: false, fade: 1 as const };
    expect(nextSrsState({ stage: 2, dueOn: TODAY, streak: 1 }, initial, TODAY)).toEqual({ stage: 3, dueOn: "2026-12-18", streak: 1 });
    const notDue = { stage: 1, dueOn: "2026-12-12", streak: 0 };
    expect(nextSrsState(notDue, initial, TODAY)).toBe(notDue);
    expect(nextSrsState({ stage: 2, dueOn: TODAY, streak: 0 }, { ...initial, missed: true }, TODAY)).toEqual({
      stage: 1,
      dueOn: "2026-12-12",
      streak: 0,
    });
    expect(nextSrsState({ stage: 2, dueOn: "2026-12-20", streak: 0 }, { ...initial, hinted: true }, TODAY)).toEqual({
      stage: 2,
      dueOn: "2026-12-12",
      streak: 0,
    });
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

  it("卒業率", () => {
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

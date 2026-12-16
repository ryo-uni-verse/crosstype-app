import { describe, expect, it } from "vitest";
import { buildReportCsv, csvCell, CSV_BOM } from "@/lib/evaluation/csv";
import { fileStamp, formatDateTimeJst, formatSeconds } from "@/lib/evaluation/format";
import { buildEvaluationPayload, evaluationPayloadSchema } from "@/lib/evaluation/payload";
import { radarAxes } from "@/lib/evaluation/radar";
import { computeRank, rankBasis } from "@/lib/evaluation/rank";
import { evaluationReportSchema, type EvaluationReport } from "@/lib/evaluation/report";
import { GameSession, type GameQuestion } from "@/lib/game/session";
import { DEFAULT_PREFS } from "@/lib/typing";

const q = (id: number, reading: string): GameQuestion => ({
  id: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
  displayText: reading,
  readingKana: reading,
  promptHint: null,
  explanation: null,
  inputType: "romaji",
  difficulty: id,
});

function evalSession(questions = [q(1, "かき"), q(2, "すし"), q(3, "てら")], timeLimitSec = 60) {
  return new GameSession<"evaluation">(questions, {
    settings: { mode: "evaluation", format: "learning", questionLimit: questions.length, timeLimitSec, lives: null, rpgDifficulty: "normal" },
    subject: null,
    prefs: DEFAULT_PREFS,
    autoIndent: false,
  });
}

function typeOne(session: GameSession<"evaluation">, clock: { t: number }, stepMs = 200) {
  const tick = session.store.getState().completedTick;
  for (let i = 0; i < 50 && session.store.getState().completedTick === tick; i++) {
    const s = session.store.getState();
    if (s.status !== "playing" || !s.nextKey) return;
    clock.t += stepMs;
    session.handleKey(s.nextKey, clock.t);
  }
}

describe("評価ランク（DB の compute_eval_rank と同じ基準）", () => {
  it.each([
    [55, 97, "S"],
    [80, 96.9, "A"],
    [42, 95, "A"],
    [41.9, 99, "B"],
    [30, 92, "B"],
    [60, 91.9, "C"],
    [18, 85, "C"],
    [17.9, 100, "D"],
    [100, 84, "D"],
  ] as const)("実効WPM %s・正確率 %s%% → %s", (eff, acc, rank) => {
    expect(computeRank(eff, acc)).toBe(rank);
  });

  it("根拠: 各基準の達否と、1 つ上のランクまでの差を示す", () => {
    const b = rankBasis(40, 93);
    expect(b.rank).toBe("B");
    expect(b.rows.find((r) => r.rank === "A")).toMatchObject({ speedOk: false, accuracyOk: false });
    expect(b.rows.find((r) => r.rank === "B")).toMatchObject({ speedOk: true, accuracyOk: true });
    expect(b.next).toEqual({ rank: "A", effectiveWpmGap: 2, accuracyGap: 2 });
    expect(rankBasis(60, 99).next).toBeNull();
    // 速度は足りていて正確率だけ足りない
    expect(rankBasis(70, 96).next).toEqual({ rank: "S", effectiveWpmGap: 0, accuracyGap: 1 });
  });
});

describe("レーダーチャート", () => {
  const base = { effectiveWpm: 30, accuracy: 95, timeSeriesWpm: [40, 40, 40, 40, 40, 40], questions: [] };

  it("速度は実効WPM 60 で満点、正確率は 80% で 0・100% で満点", () => {
    const axes = radarAxes({ ...base, effectiveWpm: 66, accuracy: 79 });
    expect(axes.find((a) => a.key === "speed")?.value).toBe(100);
    expect(axes.find((a) => a.key === "accuracy")?.value).toBe(0);
    expect(radarAxes(base).find((a) => a.key === "speed")?.value).toBe(50);
    expect(radarAxes(base).find((a) => a.key === "accuracy")?.value).toBe(75);
  });

  it("一定の速度なら持久力・安定性とも満点。後半に落ちると下がる", () => {
    const steady = radarAxes(base);
    expect(steady.find((a) => a.key === "endurance")?.value).toBe(100);
    expect(steady.find((a) => a.key === "stability")?.value).toBe(100);
    const tired = radarAxes({ ...base, timeSeriesWpm: [60, 60, 45, 45, 30, 30] });
    expect(tired.find((a) => a.key === "endurance")?.value).toBe(50);
    expect(tired.find((a) => a.key === "stability")?.value).toBeLessThan(100);
  });

  it("30 秒未満・難問なしの軸は計測不足（null）", () => {
    const axes = radarAxes({ ...base, timeSeriesWpm: [40, 40] });
    expect(axes.find((a) => a.key === "endurance")?.value).toBeNull();
    expect(axes.find((a) => a.key === "stability")?.value).toBeNull();
    expect(axes.find((a) => a.key === "hard")?.value).toBeNull();
  });

  it("難問対応は難易度 4 以上の問題の正確率から", () => {
    const axes = radarAxes({
      ...base,
      questions: [
        { difficulty: 5, correctKeys: 90, misses: 10 },
        { difficulty: 4, correctKeys: 100, misses: 0 },
        { difficulty: 1, correctKeys: 5, misses: 50 },
      ],
    });
    expect(axes.find((a) => a.key === "hard")?.value).toBe(75); // 190/200 = 95% → 75
  });
});

describe("評価テストの GameSession", () => {
  it("出題順のまま進み、問題別の正打鍵数と所要時間を記録する", () => {
    const s = evalSession();
    const clock = { t: 1000 };
    s.start(clock.t);
    expect(s.store.getState().question?.readingKana).toBe("かき");
    typeOne(s, clock);
    expect(s.store.getState().question?.readingKana).toBe("すし");
    // 打ちかけで終了
    clock.t += 200;
    s.handleKey("s", clock.t);
    s.finish(clock.t + 500, "quit");
    const r = s.result()!;
    expect(r.questionAttempts).toHaveLength(2);
    expect(r.questionAttempts[0]).toMatchObject({ completed: true, correct_keys: 4, elapsed_ms: 800 });
    expect(r.questionAttempts[1]).toMatchObject({ completed: false, correct_keys: 1, elapsed_ms: 700 });
  });

  it("時間切れで time_up、全問終えると completed", () => {
    const s = evalSession(undefined, 30);
    s.start(0);
    s.tick(30_000);
    expect(s.result()?.endReason).toBe("time_up");

    const t = evalSession([q(1, "か")]);
    const clock = { t: 0 };
    t.start(0);
    typeOne(t, clock);
    expect(t.result()?.endReason).toBe("completed");
  });

  it("提出用ペイロードはスキーマを満たし、離脱回数を含む", () => {
    const s = evalSession();
    const clock = { t: 0 };
    s.start(0);
    typeOne(s, clock);
    typeOne(s, clock);
    s.finish(clock.t, "quit");
    const p = buildEvaluationPayload(s.result()!, "00000000-0000-4000-8000-0000000000aa", 2);
    expect(p.tab_blur_count).toBe(2);
    expect(p.question_stats).toHaveLength(2);
    expect(evaluationPayloadSchema.safeParse(p).success).toBe(true);
    expect(evaluationPayloadSchema.safeParse({ ...p, evaluation_attempt_id: "x" }).success).toBe(false);
  });
});

const REPORT: EvaluationReport = evaluationReportSchema.parse({
  attempt: {
    id: "a1",
    subject: "info",
    time_limit_sec: 180,
    status: "submitted",
    started_at: "2026-12-08T01:02:03Z",
    submitted_at: "2026-12-08T01:05:03Z",
    question_count: 20,
    leave_count: 1,
    events: [
      { kind: "hidden", at: "2026-12-08T01:03:00Z", elapsed_ms: 57000 },
      { kind: "return", at: "2026-12-08T01:03:04Z", elapsed_ms: 61000, away_ms: 4000 },
    ],
  },
  student: { id: "u1", display_name: "=HYPERLINK(\"x\")", classes: ["1年A組"] },
  is_owner: true,
  session: {
    id: "s1",
    duration_sec: "180.00",
    correct_keys: 600,
    miss_count: 20,
    max_combo: 120,
    questions_answered: 15,
    no_miss_questions: 9,
    time_series_wpm: [40, 42, 41],
    tab_blur_count: 1,
    wpm: "40.00",
    accuracy: "96.77",
    effective_wpm: "37.46",
    eval_rank: "B",
    xp_gained: 50,
  },
  questions: [
    {
      question_id: "q1",
      display_text: 'print("Hello")',
      reading_kana: null,
      input_type: "english",
      difficulty: 2,
      correct_keys: 14,
      misses: 1,
      elapsed_ms: 5200,
      completed: true,
    },
  ],
});

describe("CSV", () => {
  it("セルのエスケープと数式の無害化", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("=1+1")).toBe("'=1+1");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell(-3)).toBe("-3");
    expect(csvCell(null)).toBe("");
    expect(csvCell(true)).toBe("はい");
  });

  it("BOM 付き UTF-8・CRLF で、概要・根拠・レーダー・問題別・時系列・離脱ログを含む", () => {
    const csv = buildReportCsv(REPORT);
    expect(csv.startsWith(CSV_BOM)).toBe(true);
    expect(csv).toContain("\r\n");
    expect(csv).toContain(`ニックネーム,"'=HYPERLINK(""x"")"`);
    expect(csv).toContain("受験日時,2026/12/08 10:02");
    expect(csv).toContain("評価ランク,B");
    expect(csv).toContain("Aランクまでの実効WPM,4.5");
    expect(csv).toContain("速度,62,");
    expect(csv).toContain(`1,"print(""Hello"")",,英字,2,14,1,93.3,5.2,はい`);
    expect(csv).toContain("30,41");
    expect(csv).toContain("復帰,4");
  });
});

describe("日時の書式", () => {
  it("日本時間で表示する", () => {
    expect(formatDateTimeJst("2026-12-08T15:30:00Z")).toBe("2026/12/09 00:30");
    expect(fileStamp("2026-12-08T15:30:00Z")).toBe("20261209-0030");
    expect(formatSeconds(125.4)).toBe("2:05");
  });
});

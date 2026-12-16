import { describe, expect, it } from "vitest";
import { classOverviewCsv } from "@/lib/analytics/class-csv";
import { keysCsv, seriesCsv, sessionsCsv, type ExportSession } from "@/lib/analytics/export";
import { changeRate, growthSummary, movingAverage, toPeriods, weekStart, type DailyRow } from "@/lib/analytics/growth";
import { aggregateByKey, HEAT_RAMP, heatColor, heatDomain, heatTextColor, worstKeys, type KeyCell } from "@/lib/analytics/heatmap";
import { masteryOf } from "@/lib/analytics/mastery";
import { overviewAxes } from "@/lib/analytics/overview";
import { endurance, sessionPhases, thirds } from "@/lib/analytics/session";
import { csvCell, toCsv } from "@/lib/csv";

describe("1 プレイ内の推移", () => {
  it("3 分割は余りを中盤に寄せる", () => {
    expect(thirds([1, 2, 3, 4, 5, 6, 7])).toEqual([[1, 2], [3, 4, 5], [6, 7]]);
    expect(thirds([1, 2, 3])).toEqual([[1], [2], [3]]);
  });

  it("30 秒未満は null", () => {
    expect(sessionPhases([40, 40])).toBeNull();
    expect(endurance([40, 40])).toBeNull();
  });

  it("一定のペースなら 立ち上がり 100・安定性 100・疲労 0", () => {
    const p = sessionPhases([50, 50, 50, 50, 50, 50])!;
    expect(p).toMatchObject({ startup: 100, stability: 100, fatigue: 0, average: 50 });
  });

  it("立ち上がりが遅く終盤に落ちるプレイ", () => {
    const p = sessionPhases([20, 30, 60, 60, 45, 45])!;
    expect(p.startup).toBe(Math.round((25 / 43.3333) * 100));
    expect(p.fatigue).toBe(25); // 中盤 60 → 終盤 45
    expect(p.peak).toEqual({ index: 2, wpm: 60 });
    expect(p.low).toEqual({ index: 0, wpm: 20 });
  });

  it("持久力は 後半 ÷ 前半、上限 100", () => {
    expect(endurance([60, 60, 50, 50, 30, 30])).toBe(50);
    expect(endurance([30, 40, 60])).toBe(100);
    expect(endurance([0, 0, 0])).toBe(0);
  });
});

describe("日次・週次の成長", () => {
  const rows: DailyRow[] = [
    { day: "2026-12-07", plays: 1, correctKeys: 250, misses: 0, durationSec: 60, bestEffectiveWpm: 50 }, // 月
    { day: "2026-12-01", plays: 2, correctKeys: 300, misses: 100, durationSec: 120, bestEffectiveWpm: 20 }, // 火
    { day: "2026-12-03", plays: 1, correctKeys: 100, misses: 0, durationSec: 60, bestEffectiveWpm: 18 },
  ];

  it("週の始まりは月曜", () => {
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
    expect(weekStart("2026-12-06")).toBe("2026-11-30");
    expect(weekStart("2026-12-01")).toBe("2026-11-30");
  });

  it("日次は日付順、平均は合計打鍵 ÷ 合計時間", () => {
    const d = toPeriods(rows, "day");
    expect(d.map((p) => p.start)).toEqual(["2026-12-01", "2026-12-03", "2026-12-07"]);
    expect(d[0]).toMatchObject({ label: "12/1", wpm: 30, accuracy: 75, effectiveWpm: 16.9 });
    expect(d[2]).toMatchObject({ wpm: 50, accuracy: 100, effectiveWpm: 50 });
  });

  it("週次はまとめて加重平均", () => {
    const w = toPeriods(rows, "week");
    expect(w).toHaveLength(2);
    // 400 正打鍵 / 3 分 = 26.7 WPM、正確率 80%
    expect(w[0]).toMatchObject({ start: "2026-11-30", label: "11/30〜", plays: 3, wpm: 26.7, accuracy: 80, bestEffectiveWpm: 20 });
  });

  it("移動平均と上昇率", () => {
    expect(movingAverage([10, 20, 30, 40], 3)).toEqual([10, 15, 20, 30]);
    expect(changeRate(30, 20)).toBe(50);
    expect(changeRate(10, 0)).toBeNull();
    const s = growthSummary(toPeriods(rows, "day"), "wpm");
    expect(s).toEqual({ latest: 50, vsPrevious: 150, vsFirst: 66.7 });
    expect(growthSummary([], "wpm")).toEqual({ latest: null, vsPrevious: null, vsFirst: null });
    expect(growthSummary(toPeriods(rows.slice(0, 1), "day"), "wpm").vsFirst).toBeNull();
  });
});

describe("キーボードヒートマップ", () => {
  it("Shift の有無は同じ物理キーにまとめ、少ないキーは null", () => {
    const cells = aggregateByKey(
      [
        { key: "a", hits: 18, misses: 1, latencySamples: 12, totalLatencyMs: 2400 },
        { key: "A", hits: 1, misses: 0, latencySamples: 0, totalLatencyMs: 0 },
        { key: "q", hits: 3, misses: 1, latencySamples: 3, totalLatencyMs: 900 },
        { key: "あ", hits: 5, misses: 0, latencySamples: 5, totalLatencyMs: 500 },
      ],
      "jis",
    );
    const a = [...cells.values()].find((c) => c.hits === 19)!;
    expect(a).toMatchObject({ misses: 1, missRate: 5, avgLatency: 200 });
    const q = [...cells.values()].find((c) => c.hits === 3)!;
    expect(q.missRate).toBeNull();
    expect(q.avgLatency).toBeNull();
    expect(cells.size).toBe(2); // かなは配列上にないので除く
  });

  it("色は単色ランプ、濃い段は白文字", () => {
    expect(heatColor(0, 0, 10)).toBe(HEAT_RAMP[0]);
    expect(heatColor(10, 0, 10)).toBe(HEAT_RAMP.at(-1));
    expect(heatColor(99, 0, 10)).toBe(HEAT_RAMP.at(-1));
    expect(heatColor(5, 5, 5)).toBe(HEAT_RAMP[0]);
    expect(heatTextColor(HEAT_RAMP[0])).toBe("#0f172a");
    expect(heatTextColor(HEAT_RAMP.at(-1)!)).toBe("#ffffff");
  });

  it("範囲と苦手キー", () => {
    const cell = (keyId: string, missRate: number | null, avgLatency: number | null): KeyCell => ({
      keyId, hits: 0, misses: 0, latencySamples: 0, totalLatencyMs: 0, missRate, avgLatency,
    });
    const cells = [cell("a", 2, 180), cell("s", 10, 300), cell("d", null, null), cell("f", 0.2, 150)];
    expect(heatDomain(cells, "missRate")).toEqual([0, 10]);
    expect(heatDomain(cells, "avgLatency")).toEqual([150, 300]);
    expect(heatDomain([cell("a", 0, null)], "missRate")).toEqual([0, 1]);
    expect(heatDomain([cell("a", null, null)], "missRate")).toBeNull();
    expect(worstKeys(cells, "missRate", 2).map((c) => c.keyId)).toEqual(["s", "a"]);
  });
});

describe("教科別習熟度と総合レーダー", () => {
  it("習熟度 = カバー率 × 50 + 定着率 × 50", () => {
    expect(masteryOf({ subject: "math", totalQuestions: 40, practicedQuestions: 10, attempts: 20, wrongAttempts: 5 })).toEqual({
      coverage: 25,
      retention: 75,
      score: 50,
    });
    expect(masteryOf({ subject: "math", totalQuestions: 0, practicedQuestions: 0, attempts: 0, wrongAttempts: 0 }).score).toBe(0);
  });

  it("データがなければ null、短いプレイは数えない", () => {
    const axes = overviewAxes({
      recent: [{ effectiveWpm: 100, accuracy: 100, correctKeys: 5, timeSeriesWpm: [] }],
      masteryScores: [],
    });
    expect(axes.map((a) => a.value)).toEqual([null, null, null, null]);
  });

  it("打鍵数で加重平均する", () => {
    const axes = overviewAxes({
      recent: [
        { effectiveWpm: 30, accuracy: 100, correctKeys: 300, timeSeriesWpm: [40, 40, 40] },
        { effectiveWpm: 60, accuracy: 90, correctKeys: 100, timeSeriesWpm: [40, 40, 20] },
      ],
      masteryScores: [40, 80],
    });
    expect(axes.map((a) => a.key)).toEqual(["speed", "accuracy", "endurance", "mastery"]);
    // (30×300 + 60×100) / 400 = 37.5 → 37.5 / 60 = 62.5%
    expect(axes[0].value).toBe(63);
    // 97.5% → (97.5 − 80) × 5 = 87.5
    expect(axes[1].value).toBe(88);
    expect(axes[2].value).toBe(75);
    expect(axes[3].value).toBe(60);
  });
});

describe("CSV", () => {
  it("BOM・CRLF・引用・数式よけ", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvCell(null)).toBe("");
    expect(csvCell(Number.NaN)).toBe("");
    const csv = toCsv(["x"], [["1"], ["改\n行"]]);
    expect(csv.startsWith("\uFEFFx\r\n")).toBe(true);
    expect(csv).toContain('"改\n行"');
  });

  const session: ExportSession = {
    id: "s1",
    createdAt: "2026-12-07T03:00:00Z",
    mode: "score_attack",
    format: "learning",
    subject: "math",
    durationSec: 30,
    correctKeys: 120,
    missCount: 4,
    maxCombo: 50,
    questionsAnswered: 6,
    wpm: 48,
    accuracy: 96.8,
    effectiveWpm: 45,
    xpGained: 30,
    isEvaluation: false,
    evalRank: null,
    tabBlurCount: 0,
    timeSeriesWpm: [40, 50, 54],
  };

  it("プレイ履歴は 1 行 1 プレイ、日本時間", () => {
    const lines = sessionsCsv([session]).trim().split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain("2026-12-07T12:00:00+09:00");
    expect(lines[1]).toContain("数学");
  });

  it("推移は縦持ち（1 行 = 1 区間）", () => {
    const lines = seriesCsv([session]).trim().split("\r\n");
    expect(lines).toHaveLength(4);
  });

  it("キー別統計は空白キーに名前を付ける", () => {
    const csv = keysCsv([{ key: " ", hits: 9, misses: 1, latencySamples: 2, totalLatencyMs: 300 }]);
    expect(csv.trim().split("\r\n")[1]).toBe("Space,9,1,10,2,150");
  });

  it("クラス概況", () => {
    const csv = classOverviewCsv([
      {
        attendance_no: 7, display_name: "=生徒", login_id: "26-1a-07", level: 3, xp: 500, streak_days: 2, joined_at: "2026-12-01T00:00:00Z", last_played_at: null,
        plays_7d: 4, keys_7d: 800, best_effective_wpm: 41.23, recent_accuracy: 95, eval_status: "submitted", eval_rank: "B",
        eval_effective_wpm: 33.3, eval_started_at: "2026-12-02T00:00:00Z", eval_leave_count: 1,
      },
    ]);
    const [head, row] = csv.trim().split("\r\n");
    expect(head.replace(/^\uFEFF/, "").startsWith("出席番号,ニックネーム,ログインID,レベル,")).toBe(true);
    expect(row.startsWith("7,'=生徒,26-1a-07,3,500,2,")).toBe(true);
    expect(row).toContain(",41.2,95.0,提出済み,B,33.3,");
  });
});

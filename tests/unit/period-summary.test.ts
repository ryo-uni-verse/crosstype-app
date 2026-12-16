import { describe, expect, it } from "vitest";
import {
  addDays,
  isIsoDate,
  parsePeriod,
  periodDays,
  periodPresets,
  periodSummaryCsv,
  todayJst,
  type PeriodSummaryRow,
} from "@/lib/analytics/period-summary";

describe("日付", () => {
  it("実在する日付だけを受け付ける", () => {
    expect(isIsoDate("2026-12-01")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("2026/12/01")).toBe(false);
  });
  it("日数の加算・期間の日数（両端を含む）", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(periodDays("2026-12-01", "2026-12-01")).toBe(1);
    expect(periodDays("2026-04-01", "2027-03-31")).toBe(365);
  });
  it("日本時間の今日（UTC 15 時で日付が変わる）", () => {
    expect(todayJst(Date.parse("2026-12-15T14:59:59Z"))).toBe("2026-12-15");
    expect(todayJst(Date.parse("2026-12-15T15:00:00Z"))).toBe("2026-12-16");
  });
});

describe("よく使う期間", () => {
  it("直近 30 日・今月・先月・今年度（4 月はじまり）", () => {
    const p = Object.fromEntries(periodPresets("2026-01-15").map((x) => [x.key, x.period]));
    expect(p["30d"]).toEqual({ from: "2025-12-17", to: "2026-01-15" });
    expect(p.month).toEqual({ from: "2026-01-01", to: "2026-01-15" });
    expect(p["prev-month"]).toEqual({ from: "2025-12-01", to: "2025-12-31" });
    expect(p.fiscal).toEqual({ from: "2025-04-01", to: "2026-01-15" });
    expect(Object.fromEntries(periodPresets("2026-04-03").map((x) => [x.key, x.period])).fiscal).toEqual({ from: "2026-04-01", to: "2026-04-03" });
  });
});

describe("期間の指定", () => {
  const today = "2026-12-16";
  it("指定がなければ直近 30 日", () => {
    expect(parsePeriod({}, today)).toEqual({ period: { from: "2026-11-17", to: "2026-12-16" } });
  });
  it("正しい指定", () => {
    expect(parsePeriod({ from: "2026-09-01", to: "2026-12-16" }, today)).toEqual({ period: { from: "2026-09-01", to: "2026-12-16" } });
    expect(parsePeriod({ from: "2026-12-01" }, today).period).toEqual({ from: "2026-12-01", to: "2026-12-01" });
  });
  it("不正な指定はエラー", () => {
    expect(parsePeriod({ from: "2026-12-10", to: "2026-12-01" }, today).error).toContain("終了日");
    expect(parsePeriod({ from: "abc", to: "2026-12-01" }, today).error).toContain("日付");
    expect(parsePeriod({ from: "2025-01-01", to: "2026-12-01" }, today).error).toContain("1 年");
    expect(parsePeriod({ from: "2025-12-16", to: "2026-12-16" }, today).error).toBeUndefined();
  });
});

describe("期間の集計 CSV", () => {
  const rows: PeriodSummaryRow[] = [
    {
      user_id: "u1", attendance_no: 3, display_name: "=さくら", login_id: "26-1a-03", total_keys: 12345, study_days: 7, graduated_count: 4,
      exam_effective_wpm: 55.25, exam_wpm: 60, exam_accuracy: 96.5, exam_title: "期末", exam_submitted_at: "2026-12-02T01:00:00Z",
    },
    {
      user_id: "u2", attendance_no: null, display_name: "みらい", login_id: null, total_keys: 0, study_days: 0, graduated_count: 0,
      exam_effective_wpm: null, exam_wpm: null, exam_accuracy: null, exam_title: null, exam_submitted_at: null,
    },
  ];
  const lines = periodSummaryCsv("1年A組", { from: "2026-12-01", to: "2026-12-16" }, rows).replace(/^\uFEFF/, "").trim().split("\r\n");
  it("先頭は 出席番号・ニックネーム・ログインID", () => {
    expect(lines[0].startsWith("出席番号,ニックネーム,ログインID,合計打鍵数,学習日数,新しく卒業した問題数,評価テスト最高実効WPM,その回のWPM,その回の正確率(%)")).toBe(true);
  });
  it("値・日本時間・式の無害化・空欄", () => {
    expect(lines[1]).toBe("3,'=さくら,26-1a-03,12345,7,4,55.3,60.0,96.5,期末,2026/12/02 10:00,1年A組,2026/12/01,2026/12/16");
    expect(lines[2]).toBe(",みらい,,0,0,0,,,,,,1年A組,2026/12/01,2026/12/16");
  });
});

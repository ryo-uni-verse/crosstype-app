import { describe, expect, it } from "vitest";
import {
  buildCalendar,
  calendarDays,
  calendarStart,
  dayLabel,
  keyLevel,
  monthLabels,
} from "@/lib/analytics/study-calendar";

describe("学習ヒートマップ（日々の積み重ね）", () => {
  it("濃さは打鍵数の固定 5 段階", () => {
    expect([0, 1, 199, 200, 499, 500, 999, 1000, 50_000].map(keyLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });

  it("16 週間: 今週を含めて 16 列、最初は日曜。日数は最大 112", () => {
    // 2026-12-15 は火曜
    expect(calendarStart("2026-12-15")).toBe("2026-08-30");
    expect(new Date("2026-08-30T00:00:00Z").getUTCDay()).toBe(0);
    expect(calendarDays("2026-12-15")).toBe(15 * 7 + 3);
    expect(calendarDays("2026-12-19")).toBe(112); // 土曜
    expect(calendarDays("2026-12-13")).toBe(106); // 日曜
  });

  it("記録のない日は 0。範囲の外の記録は使わない", () => {
    const days = buildCalendar(
      [
        { day: "2026-08-29", correctKeys: 999 },
        { day: "2026-08-30", correctKeys: 120 },
        { day: "2026-12-15", correctKeys: 1500 },
      ],
      "2026-12-15",
    );
    expect(days).toHaveLength(108);
    expect(days[0]).toEqual({ date: "2026-08-30", keys: 120 });
    expect(days[1]).toEqual({ date: "2026-08-31", keys: 0 });
    expect(days.at(-1)).toEqual({ date: "2026-12-15", keys: 1500 });
    expect(days.reduce((n, d) => n + d.keys, 0)).toBe(1620);
  });

  it("日付と月の見出し", () => {
    expect(dayLabel("2026-12-03")).toBe("12月3日（木）");
    const days = buildCalendar([], "2026-12-15");
    // 最初の列（8/30〜）の週に 9/1 があるので、最初の列は「9月」
    expect(monthLabels(days)).toEqual([
      { column: 0, label: "9月" },
      { column: 4, label: "10月" },
      { column: 9, label: "11月" },
      { column: 13, label: "12月" },
    ]);
  });
});

/**
 * ホームの学習ヒートマップ（日々の積み重ね、Phase 8-B-3。名称・配色は Step 1 で変更）。純粋関数（テストできるようにここに置く）。
 *   列 = 週（日曜はじまり）、行 = 曜日。いちばん右の列が今週で、今日より先のマスは空ける。
 *   量 = その日（日本時間）に正しく打った打鍵数の合計。濃さは固定の 5 段階。
 */
export const CALENDAR_WEEKS = 16;

/** 濃さの区切り（打鍵数）: 0 ／ 1〜199 ／ 200〜499 ／ 500〜999 ／ 1000 以上 */
export const KEY_LEVELS = [1, 200, 500, 1000] as const;
export const KEY_LEVEL_LABELS = ["0 打鍵", "1〜199", "200〜499", "500〜999", "1000 以上"] as const;

export function keyLevel(keys: number): 0 | 1 | 2 | 3 | 4 {
  if (keys >= 1000) return 4;
  if (keys >= 500) return 3;
  if (keys >= 200) return 2;
  if (keys >= 1) return 1;
  return 0;
}

export type CalendarDay = { date: string; keys: number };

/** 表示する最初の日（today を含む週から数えて CALENDAR_WEEKS 週前の日曜）。today は YYYY-MM-DD */
export function calendarStart(today: string): string {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - d.getUTCDay() - (CALENDAR_WEEKS - 1) * 7);
  return d.toISOString().slice(0, 10);
}

/** 表示する日数（最初の日〜今日。最大 112） */
export function calendarDays(today: string): number {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${calendarStart(today)}T00:00:00Z`)) / 86_400_000) + 1;
}

/** 日ごとの打鍵数から、古い順に並べた日の列（最初の日〜今日）を作る。記録のない日は 0 */
export function buildCalendar(rows: readonly { day: string; correctKeys: number }[], today: string): CalendarDay[] {
  const byDay = new Map(rows.map((r) => [r.day, r.correctKeys]));
  const start = new Date(`${calendarStart(today)}T00:00:00Z`);
  const n = calendarDays(today);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    return { date, keys: byDay.get(date) ?? 0 };
  });
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** 「12月3日（水）」 */
export function dayLabel(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${WEEKDAYS[d.getUTCDay()]}）`;
}

/** 月の見出しを出す列: 月の 1 日を含む週の列。最初の 2 列に見出しがなければ、最初の列に最初の日の月を出す */
export function monthLabels(days: readonly CalendarDay[]): { column: number; label: string }[] {
  const cols = new Map<number, string>();
  days.forEach((d, i) => {
    const [, m, day] = d.date.split("-").map(Number);
    if (day === 1) cols.set(Math.floor(i / 7), `${m}月`);
  });
  if (days.length > 0 && ![...cols.keys()].some((c) => c < 2)) cols.set(0, `${Number(days[0].date.slice(5, 7))}月`);
  return [...cols].map(([column, label]) => ({ column, label })).sort((a, b) => a.column - b.column);
}

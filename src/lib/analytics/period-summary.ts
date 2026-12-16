import { toCsv } from "@/lib/csv";
import { formatDateTimeJst } from "@/lib/evaluation/format";

/**
 * Step 2-D 期間を指定した集計。期間は日本時間の「開始日〜終了日」（両端を含む）。
 * 日付は YYYY-MM-DD の文字列で扱う（タイムゾーンのずれを持ち込まない）。
 */

/** 一度に集計できる最長の期間（日数。開始日と終了日を含む） */
export const MAX_PERIOD_DAYS = 367;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** YYYY-MM-DD が実在する日付か */
export function isIsoDate(v: string): boolean {
  const m = DATE_RE.exec(v);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

const toUtc = (v: string) => {
  const [y, m, d] = v.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** 日付に日数を足す */
export const addDays = (v: string, days: number): string => fromUtc(toUtc(v) + days * 86_400_000);

/** 開始日から終了日までの日数（両端を含む） */
export const periodDays = (from: string, to: string): number => Math.round((toUtc(to) - toUtc(from)) / 86_400_000) + 1;

/** 日本時間の今日（YYYY-MM-DD） */
export const todayJst = (now = Date.now()): string => new Date(now + 9 * 3600_000).toISOString().slice(0, 10);

export type Period = { from: string; to: string };

/** よく使う期間（今月・先月・今年度・直近 30 日）。年度は 4 月はじまり */
export function periodPresets(today: string): { key: string; label: string; period: Period }[] {
  const [y, m] = today.split("-").map(Number);
  const monthStart = `${today.slice(0, 7)}-01`;
  const prevMonthEnd = addDays(monthStart, -1);
  const prevMonthStart = `${prevMonthEnd.slice(0, 7)}-01`;
  const fyStart = `${m >= 4 ? y : y - 1}-04-01`;
  return [
    { key: "30d", label: "直近 30 日", period: { from: addDays(today, -29), to: today } },
    { key: "month", label: "今月", period: { from: monthStart, to: today } },
    { key: "prev-month", label: "先月", period: { from: prevMonthStart, to: prevMonthEnd } },
    { key: "fiscal", label: "今年度", period: { from: fyStart, to: today } },
  ];
}

/**
 * URL の from / to を確かめる。指定がなければ「直近 30 日」。
 * 不正なら error を返す（画面ではフォームの下に出す）。
 */
export function parsePeriod(
  search: { from?: string | string[]; to?: string | string[] },
  today: string,
): { period: Period; error?: undefined } | { period: Period; error: string } {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  const rawFrom = one(search.from);
  const rawTo = one(search.to);
  const fallback = periodPresets(today)[0].period;
  if (!rawFrom && !rawTo) return { period: fallback };
  const from = rawFrom || rawTo;
  const to = rawTo || rawFrom;
  if (!isIsoDate(from) || !isIsoDate(to)) return { period: fallback, error: "日付を正しく入力してください。" };
  if (to < from) return { period: { from, to }, error: "終了日は開始日と同じか、それより後にしてください。" };
  if (periodDays(from, to) > MAX_PERIOD_DAYS) {
    return { period: { from, to }, error: `一度に集計できるのは ${MAX_PERIOD_DAYS - 1} 日（約 1 年）までです。` };
  }
  return { period: { from, to } };
}

/** 2026-12-01 → 2026/12/01 */
export const formatIsoDate = (v: string) => v.replaceAll("-", "/");

export type PeriodSummaryRow = {
  user_id: string;
  attendance_no: number | null;
  display_name: string;
  login_id: string | null;
  total_keys: number;
  study_days: number;
  graduated_count: number;
  exam_effective_wpm: number | null;
  exam_wpm: number | null;
  exam_accuracy: number | null;
  exam_title: string | null;
  exam_submitted_at: string | null;
};

const num1 = (v: number | null) => (v == null ? "" : Number(v).toFixed(1));

/**
 * 期間の集計 CSV。出席番号順（未設定は最後。並びは DB 側で決める）。
 * 本名・メールアドレスは入れない（先頭は 出席番号・ニックネーム・ログインID）。
 */
export function periodSummaryCsv(className: string, period: Period, rows: readonly PeriodSummaryRow[]): string {
  return toCsv(
    [
      "出席番号", "ニックネーム", "ログインID",
      "合計打鍵数", "学習日数", "新しく卒業した問題数",
      "評価テスト最高実効WPM", "その回のWPM", "その回の正確率(%)", "実施回", "提出日時",
      "クラス", "集計開始日", "集計終了日",
    ],
    rows.map((r) => [
      r.attendance_no ?? "", r.display_name, r.login_id ?? "",
      r.total_keys, r.study_days, r.graduated_count,
      num1(r.exam_effective_wpm), num1(r.exam_wpm), num1(r.exam_accuracy), r.exam_title ?? "",
      r.exam_submitted_at ? formatDateTimeJst(r.exam_submitted_at) : "",
      className, formatIsoDate(period.from), formatIsoDate(period.to),
    ]),
  );
}

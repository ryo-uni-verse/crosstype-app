import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/lib/auth/dal";
import { formatIsoDate, parsePeriod, periodDays, periodPresets, todayJst, type Period } from "@/lib/analytics/period-summary";
import { getClassPeriodSummary } from "@/lib/data/period-summary";
import { formatDateTimeJst } from "@/lib/evaluation/format";

export const metadata: Metadata = { title: "期間の集計" };

type Search = { from?: string | string[]; to?: string | string[] };

/**
 * 教員: クラスの期間の集計（Step 2-D）。/classes/<id>/summary?from=YYYY-MM-DD&to=YYYY-MM-DD
 * クラス画面とは別のページにして、開いたときだけ集計する（クラス画面は軽いまま）。
 */
export default function Page({ params, searchParams }: PageProps<"/classes/[classId]/summary">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      {Promise.all([params, searchParams]).then(([{ classId }, search]) => (
        <Summary classId={classId} search={search as Search} />
      ))}
    </Suspense>
  );
}

const href = (classId: string, p: Period) => `/classes/${classId}/summary?from=${p.from}&to=${p.to}`;
const n1 = (v: number | null) => (v == null ? "—" : v.toFixed(1));

async function Summary({ classId, search }: { classId: string; search: Search }) {
  await requireStaff();
  const today = todayJst();
  const parsed = parsePeriod(search, today);
  const { period } = parsed;
  const presets = periodPresets(today);
  // 期間の指定が正しくなければ、入力はそのまま残し、集計は直近 30 日で出す
  const shown = parsed.error ? presets[0].period : period;
  const summary = await getClassPeriodSummary(classId, shown);
  if (!summary) notFound();
  const rows = summary.rows ?? [];
  const active = rows.filter((r) => r.study_days > 0).length;

  return (
    <>
      <PageHeader
        title={`期間の集計（${summary.className}）`}
        description="生徒ごとに、指定した期間（日本時間）の打鍵数・学習日数・新しく卒業した問題数・評価テストの最高記録をまとめます。"
      />
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/classes?class=${classId}`} className={buttonClass("ghost", "sm")}>
            ← クラスに戻る
          </Link>
        </div>

        <Card>
          <form method="get" className="flex flex-wrap items-end gap-3" data-testid="period-form">
            <label className="text-sm">
              <span className="mb-1 block font-semibold text-slate-700">開始日</span>
              <input
                type="date"
                name="from"
                defaultValue={period.from}
                max={today}
                required
                className="rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </label>
            <span className="pb-2 text-slate-500">〜</span>
            <label className="text-sm">
              <span className="mb-1 block font-semibold text-slate-700">終了日</span>
              <input
                type="date"
                name="to"
                defaultValue={period.to}
                required
                className="rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </label>
            <button type="submit" className={buttonClass("primary", "sm")}>
              集計する
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-500">よく使う期間:</span>
            {presets.map((p) => {
              const current = p.period.from === period.from && p.period.to === period.to;
              return (
                <Link
                  key={p.key}
                  href={href(classId, p.period)}
                  aria-current={current ? "true" : undefined}
                  className={cn(
                    "rounded-full border px-3 py-1",
                    current ? "border-brand bg-brand text-white" : "border-slate-300 text-slate-700 hover:bg-slate-50",
                  )}
                >
                  {p.label}
                </Link>
              );
            })}
          </div>
          {parsed.error && (
            <Alert tone="error" className="mt-3">
              {parsed.error}（直近 30 日を表示しています）
            </Alert>
          )}
        </Card>

        {summary.rows === null ? (
          <Alert tone="error">{"error" in summary ? summary.error : "集計できませんでした。"}</Alert>
        ) : (
          <Card className="p-0 sm:p-0">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5">
              <p className="text-sm font-semibold text-slate-700" data-testid="period-label">
                {formatIsoDate(shown.from)} 〜 {formatIsoDate(shown.to)}
                <span className="ml-1.5 font-normal text-slate-500">
                  （{periodDays(shown.from, shown.to)} 日間・学習した生徒 {active} / {rows.length} 人）
                </span>
              </p>
              {rows.length > 0 && (
                <a href={`/classes/${classId}/summary/export?from=${shown.from}&to=${shown.to}`} className={cn(buttonClass("secondary", "sm"), "ml-auto")} data-testid="period-csv" download>
                  CSV で書き出す
                </a>
              )}
            </div>
            {rows.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">まだ参加者はいません。</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-sm [&_th]:whitespace-nowrap" data-testid="period-summary">
                  <thead className="bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-right font-semibold">番号</th>
                      <th className="px-3 py-2 text-left font-semibold">ニックネーム</th>
                      <th className="px-3 py-2 text-left font-semibold">ログインID</th>
                      <th className="px-3 py-2 text-right font-semibold">合計打鍵数</th>
                      <th className="px-3 py-2 text-right font-semibold">学習日数</th>
                      <th className="px-3 py-2 text-right font-semibold">新しく卒業</th>
                      <th className="px-3 py-2 text-left font-semibold">評価テストの最高（実効WPM・WPM・正確率）</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {rows.map((r) => (
                      <tr key={r.user_id} data-testid="period-row">
                        <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                          {r.attendance_no ?? <span className="text-xs text-slate-500">未設定</span>}
                        </td>
                        <td className="px-3 py-2">
                          <Link href={`/dashboard?student=${r.user_id}`} className="font-medium text-brand hover:underline">
                            {r.display_name}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-slate-600">{r.login_id ?? "（メール登録）"}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{r.total_keys.toLocaleString("ja-JP")}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{r.study_days} 日</td>
                        <td className="px-3 py-2 text-right tabular-nums">{r.graduated_count} 問</td>
                        <td className="px-3 py-2">
                          {r.exam_effective_wpm == null ? (
                            <span className="text-slate-500">受験なし</span>
                          ) : (
                            <>
                              <span className="font-bold tabular-nums text-slate-900">{n1(r.exam_effective_wpm)}</span>
                              <span className="ml-1.5 text-xs tabular-nums text-slate-600">
                                WPM {n1(r.exam_wpm)}・正確率 {n1(r.exam_accuracy)}%
                              </span>
                              <span className="ml-1.5 text-xs text-slate-500">
                                {r.exam_title}
                                {r.exam_submitted_at && `（${formatDateTimeJst(r.exam_submitted_at).slice(0, 10)}）`}
                              </span>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        <p className="text-xs leading-relaxed text-slate-500">
          数え方: 合計打鍵数と学習日数は、ホームの「日々の積み重ね」と同じく 20 打鍵以上のプレイを数えます（学習日数 = そのようなプレイがあった日の数）。
          新しく卒業 = 期間内に卒業（段階 5）した問題の数（その後の復習で段階が下がった問題も、期間内に卒業していれば数えます）。
          評価テストは実施回（評定用）で提出した受験だけを対象にし、実効 WPM が最も高い受験の WPM・正確率を並べて表示します。
        </p>
      </div>
    </>
  );
}

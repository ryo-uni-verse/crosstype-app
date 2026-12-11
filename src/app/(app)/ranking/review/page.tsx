import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ReviewButton } from "@/components/ranking/review-button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { modeLabel } from "@/lib/analytics/export";
import { requireStaff } from "@/lib/auth/dal";
import { listRankingReviews } from "@/lib/data/ranking";
import { formatDateTimeJst } from "@/lib/evaluation/format";
import { getSubject } from "@/lib/subjects";

export const metadata: Metadata = { title: "記録の確認" };

export default function Page({ searchParams }: PageProps<"/ranking/review">) {
  return (
    <>
      <PageHeader
        title="記録の確認"
        description="実効WPM が 150 を超える記録は自動で「要確認」になり、確認するまでランキングに載りません。担任しているクラスの生徒の記録を確認できます（管理者は全員）。"
      />
      <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
        {searchParams.then((sp) => (
          <Review status={sp.status === "excluded" ? "excluded" : "flagged"} />
        ))}
      </Suspense>
    </>
  );
}

async function Review({ status }: { status: "flagged" | "excluded" }) {
  await requireStaff();
  const rows = await listRankingReviews(status);
  const tab = (s: "flagged" | "excluded", label: string) => (
    <Link
      href={s === "flagged" ? "/ranking/review" : "/ranking/review?status=excluded"}
      aria-current={status === s ? "page" : undefined}
      className={cn(
        "rounded-lg border px-3 py-1.5 text-sm font-semibold",
        status === s ? "border-brand bg-brand-soft text-brand-strong" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
      )}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {tab("flagged", "要確認")}
        {tab("excluded", "除外済み")}
        <Link href="/ranking" className="ml-auto text-sm text-brand underline">
          ランキングに戻る
        </Link>
      </div>
      <Card className="p-0 sm:p-0">
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            {status === "flagged" ? "確認が必要な記録はありません。" : "除外した記録はありません。"}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm" data-testid="review-records">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                  <th className="px-4 py-2">生徒</th>
                  <th className="px-2 py-2">記録</th>
                  <th className="px-2 py-2 text-right">実効WPM</th>
                  <th className="px-2 py-2 text-right">正確率</th>
                  <th className="px-2 py-2 text-right">打鍵 / 時間</th>
                  <th className="px-2 py-2">理由・確認</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.session_id} data-testid="review-record">
                    <td className="px-4 py-2">
                      <span className="block font-semibold text-slate-900">{r.display_name}</span>
                      <span className="font-mono text-xs text-slate-500">{r.login_id ?? "—"}</span>
                    </td>
                    <td className="px-2 py-2 text-xs text-slate-600">
                      {modeLabel(r.mode)}・{r.subject ? getSubject(r.subject).name : "教科混合"}
                      <br />
                      {formatDateTimeJst(r.created_at)}
                    </td>
                    <td className="px-2 py-2 text-right font-mono font-bold tabular-nums">{r.effective_wpm.toFixed(1)}</td>
                    <td className="px-2 py-2 text-right font-mono tabular-nums">{r.accuracy.toFixed(1)}%</td>
                    <td className="px-2 py-2 text-right font-mono text-xs tabular-nums">
                      {r.correct_keys} / {r.duration_sec.toFixed(1)} 秒
                    </td>
                    <td className="px-2 py-2 text-xs text-slate-600">
                      {r.ranking_note ?? "—"}
                      {r.reviewed_at && (
                        <span className="block text-slate-500">
                          {r.reviewer_name ?? "—"}・{formatDateTimeJst(r.reviewed_at)}
                        </span>
                      )}
                    </td>
                    <td className="space-x-1 whitespace-nowrap px-4 py-2 text-right">
                      {status === "flagged" ? (
                        <>
                          <ReviewButton sessionId={r.session_id} name={r.display_name} to="ok" label="問題なし（載せる）" />
                          <ReviewButton sessionId={r.session_id} name={r.display_name} to="excluded" label="除外" />
                        </>
                      ) : (
                        <ReviewButton sessionId={r.session_id} name={r.display_name} to="ok" label="対象に戻す" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="text-xs text-slate-500">
        判定は自動の目安です。本人に確認したうえで判断してください。操作は管理者の操作記録に残ります。
      </p>
    </div>
  );
}

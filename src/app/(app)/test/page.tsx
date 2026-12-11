import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TestClient } from "@/components/evaluation/test-client";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { listMyAttempts } from "@/lib/data/evaluation";
import { listMyExams } from "@/lib/data/exams";
import { subjectLabel } from "@/lib/evaluation/csv";
import { formatDateTimeJst } from "@/lib/evaluation/format";

export const metadata: Metadata = { title: "評価テスト" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="評価テスト"
        description="授業・成績評価用のタイピングテストです。厳格モードで受験し、結果はレポートシートとして保存できます。"
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
          <Setup />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
          <History />
        </Suspense>
      </div>
    </>
  );
}

async function Setup() {
  await requireUser();
  const exams = await listMyExams();
  return <TestClient exams={exams} />;
}

const STATUS_LABEL = { submitted: "提出済み", abandoned: "中断", in_progress: "未提出" } as const;

async function History() {
  const user = await requireUser();
  const attempts = await listMyAttempts(user.id);
  return (
    <section className="h-fit rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="history-title">
      <h2 id="history-title" className="font-bold text-slate-900">
        受験履歴
      </h2>
      {attempts.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">まだ受験していません。</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100" data-testid="attempt-history">
          {attempts.map((a) => (
            <li key={a.id}>
              <Link href={`/test/result/${a.id}`} className="flex items-center gap-3 py-2 hover:bg-slate-50">
                <span
                  className={cn(
                    "w-8 text-center font-mono text-xl font-black",
                    a.rank ? "text-brand" : "text-slate-500",
                  )}
                >
                  {a.rank ?? "—"}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-semibold text-slate-800">
                    {subjectLabel(a.subject)}・{a.timeLimitSec / 60} 分
                  </span>
                  <span className="block text-xs text-slate-500 tabular-nums">
                    {formatDateTimeJst(a.startedAt)}・{STATUS_LABEL[a.status]}
                    {a.effectiveWpm !== null && `・実効 ${a.effectiveWpm.toFixed(1)}`}
                    {a.leaveCount > 0 && `・離脱 ${a.leaveCount}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

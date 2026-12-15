import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getMyStages } from "@/lib/data/srs-stages";
import { PlayClient } from "@/components/game/play-client";
import { Alert } from "@/components/ui/alert";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getWeaknessPlan, WEAKNESS_QUESTION_COUNT } from "@/lib/data/weakness";
import type { WeakKey } from "@/lib/game/weakness";
import { SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "苦手克服モード" };

export default function WeaknessPage({ searchParams }: PageProps<"/play/weakness">) {
  return (
    <>
      <PageHeader
        className="play-focus-hide"
        title="苦手克服モード"
        description={`これまでのプレイデータから苦手なキーと間違えた用語を集計し、重点的に ${WEAKNESS_QUESTION_COUNT} 問を出題します。`}
      />
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
        <WeaknessContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function WeaknessContent({ searchParams }: { searchParams: PageProps<"/play/weakness">["searchParams"] }) {
  const { subject: raw } = await searchParams;
  const subject = SUBJECTS.find((s) => s.code === raw)?.code ?? null;
  const plan = await getWeaknessPlan(subject);
  const stages = await getMyStages(plan.questions.map((q) => q.id));

  return (
    <div className="space-y-6">
      <nav aria-label="教科で絞り込む" className="play-focus-hide flex flex-wrap gap-2">
        <FilterLink href="/play/weakness" active={subject === null} label="全教科" />
        {SUBJECTS.map((s) => (
          <FilterLink key={s.code} href={`/play/weakness?subject=${s.code}`} active={subject === s.code} label={s.name} />
        ))}
      </nav>

      {!plan.hasData && (
        <Alert title="まだ分析できるデータがありません">
          ほかのモードで何回かプレイすると、苦手なキーや間違えた用語が集計されます。今回はランダムに出題します。
        </Alert>
      )}

      {plan.hasData && (
        <div className="play-focus-hide grid gap-4 md:grid-cols-3">
          <WeakList title="ミス率が高いキー" items={plan.missKeys} empty="目立って多いミスはありません" />
          <WeakList title="反応が遅いキー" items={plan.slowKeys} empty="目立って遅いキーはありません" />
          <Card>
            <CardTitle className="text-sm">間違えた用語</CardTitle>
            {plan.wrongTerms.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">まだありません</p>
            ) : (
              <ul className="mt-3 space-y-1.5 text-sm">
                {plan.wrongTerms.map((t) => (
                  <li key={t.text} className="flex items-center justify-between gap-2">
                    <span className="truncate text-slate-800">{t.text}</span>
                    <span className="shrink-0 font-mono text-xs text-slate-500">{Math.round(t.wrongRate * 100)}%</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {plan.questions.length === 0 ? (
        <Alert tone="info" title="出題できる問題がありません">
          この教科の問題集がまだありません。
          <Link href="/play" className="ml-1 font-semibold text-brand hover:underline">
            問題集一覧へ
          </Link>
        </Alert>
      ) : (
        <PlayClient questions={plan.questions} stages={stages} subject={subject} questionSetId={null} lockedMode="weakness" />
      )}
    </div>
  );
}

function WeakList({ title, items, empty }: { title: string; items: WeakKey[]; empty: string }) {
  return (
    <Card>
      <CardTitle className="text-sm">{title}</CardTitle>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {items.map((k) => (
            <li key={k.key} className="flex items-center justify-between text-sm">
              <kbd className="rounded border border-slate-300 bg-white px-2 font-mono">{k.key === "Space" ? "Space" : k.key}</kbd>
              <span className="font-mono text-xs text-slate-600">{k.label}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function FilterLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-sm",
        active ? "border-brand bg-brand-soft font-semibold text-brand" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100",
      )}
    >
      {label}
    </Link>
  );
}

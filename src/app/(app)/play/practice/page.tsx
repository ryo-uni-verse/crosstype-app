import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMyStages } from "@/lib/data/srs-stages";
import { PlayClient } from "@/components/game/play-client";
import { SampleNotice } from "@/components/game/sample-notice";
import { cn } from "@/components/ui/cn";
import { Skeleton } from "@/components/ui/skeleton";
import { getPracticeSet } from "@/lib/data/question-sets";
import { isDedicatedMode, isGameMode } from "@/lib/game/modes";
import { parseShuffle, pickForSession } from "@/lib/game/sample";
import { listUnits } from "@/lib/game/units";
import { getSubject } from "@/lib/subjects";

export const metadata: Metadata = { title: "プレイ" };

export default function PracticePage({ searchParams }: PageProps<"/play/practice">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
      <PracticeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PracticeContent({ searchParams }: { searchParams: PageProps<"/play/practice">["searchParams"] }) {
  const { set: setId, mode, unit: rawUnit, s: rawShuffle } = await searchParams;
  const shuffle = parseShuffle(rawShuffle);
  const data = typeof setId === "string" ? await getPracticeSet(setId) : null;
  if (!data) notFound();

  const subject = getSubject(data.set.subject);
  const units = listUnits(data.questions);
  const unit = typeof rawUnit === "string" && units.some((u) => u.unit === rawUnit) ? rawUnit : null;
  const pool = unit ? data.questions.filter((q) => q.unit === unit) : data.questions;
  // ブラウザへは 1 回の練習の分だけを送る（Step 3-0）
  const { questions, stages } = pickForSession(pool, await getMyStages(pool.map((q) => q.id)), shuffle);
  const base = `/play/practice?set=${data.set.id}`;
  return (
    <div className="space-y-4">
      {/* プレイ中は隠して出題を上に出す（play-focus-hide） */}
      <header className="play-focus-hide flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={cn("flex items-center gap-2 text-sm font-bold", subject.textClass)}>
            <span aria-hidden className={cn("size-2 rounded-full", subject.dotClass)} />
            {subject.name}
          </p>
          <h1 className="text-xl font-bold text-slate-900">{data.set.title}</h1>
        </div>
        <Link href={`/play?subject=${subject.code}`} className="text-sm text-slate-500 hover:text-slate-800">
          ← 問題集を選び直す
        </Link>
      </header>
      {units.length > 1 && (
        <nav aria-label="単元で絞り込む" className="play-focus-hide flex flex-wrap gap-2" data-testid="unit-filter">
          <UnitLink href={base} active={unit === null} label={`すべて（${data.questions.length}）`} />
          {units.map((u) => (
            <UnitLink
              key={u.unit}
              href={`${base}&unit=${encodeURIComponent(u.unit)}`}
              active={unit === u.unit}
              label={`${u.label}（${u.count}）`}
            />
          ))}
        </nav>
      )}
      {pool.length > questions.length && (
        <SampleNotice
          total={`${pool.length} 問`}
          count={questions.length}
          reshuffleHref={`${unit ? `${base}&unit=${encodeURIComponent(unit)}` : base}${typeof mode === "string" ? `&mode=${encodeURIComponent(mode)}` : ""}&s=${shuffle + 1}`}
        />
      )}
      <PlayClient
        key={`${unit ?? "all"}-${shuffle}`}
        questions={questions}
        poolTotal={pool.length}
        stages={stages}
        subject={data.set.subject}
        questionSetId={data.set.id}
        initialMode={isGameMode(mode) && !isDedicatedMode(mode) ? mode : undefined}
      />
    </div>
  );
}

function UnitLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-xs",
        active ? "border-brand bg-brand-soft font-semibold text-brand" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100",
      )}
    >
      {label}
    </Link>
  );
}

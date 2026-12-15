import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PlayClient } from "@/components/game/play-client";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/components/ui/cn";
import { Skeleton } from "@/components/ui/skeleton";
import { describeRange, getRangeQuestions, RANGE_QUESTION_LIMIT } from "@/lib/data/curriculum-play";
import { getMyStages } from "@/lib/data/srs-stages";
import { parseUnitParam } from "@/lib/game/curriculum-progress";
import { isDedicatedMode, isGameMode } from "@/lib/game/modes";
import { getSubject } from "@/lib/subjects";

export const metadata: Metadata = { title: "範囲を練習" };

export default function RangePage({ searchParams }: PageProps<"/play/range">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
      <RangeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function RangeContent({ searchParams }: { searchParams: PageProps<"/play/range">["searchParams"] }) {
  const { units, mode } = await searchParams;
  const range = await describeRange(parseUnitParam(units));
  if (!range) notFound();
  const questions = await getRangeQuestions(range);
  const stages = await getMyStages(questions.map((q) => q.id));
  const subject = range.subject ? getSubject(range.subject) : null;
  const back = range.course ? `/play/course/${range.course.id}` : "/play";

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <p className={cn("flex items-center gap-2 text-sm font-bold", subject?.textClass ?? "text-slate-500")}>
          {subject && <span aria-hidden className={cn("size-2 rounded-full", subject.dotClass)} />}
          {subject?.name ?? "教科混合"}
          {range.course && <span className="font-normal text-slate-500">› {range.course.name}</span>}
        </p>
        <h1 className="text-xl font-bold text-slate-900" title={range.unitNames.join("・")}>
          {range.unitNames.length === 1 ? range.unitNames[0] : `${range.unitNames.length} 単元をまとめて練習`}
        </h1>
        {range.unitNames.length > 1 && (
          <p className="mt-1 text-xs text-slate-600" data-testid="range-units">{range.unitNames.join("・")}</p>
        )}
      </div>
      <Link href={back} className="text-sm text-slate-500 hover:text-slate-800">
        ← 範囲を選び直す
      </Link>
    </header>
  );

  if (questions.length === 0) {
    return (
      <div className="space-y-4">
        {header}
        <Alert tone="info" title="この範囲の問題は準備中です">
          ほかの単元を選んでください。
        </Alert>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <PlayClient
        header={
          <>
            {header}
            {questions.length >= RANGE_QUESTION_LIMIT && (
              <Alert tone="info">範囲が広いため、最初の {RANGE_QUESTION_LIMIT} 問から出題します。</Alert>
            )}
          </>
        }
        questions={questions}
        stages={stages}
        subject={range.subject}
        questionSetId={null}
        initialMode={isGameMode(mode) && !isDedicatedMode(mode) ? mode : undefined}
      />
    </div>
  );
}

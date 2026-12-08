import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PracticeClient } from "@/components/typing/practice-client";
import { cn } from "@/components/ui/cn";
import { Skeleton } from "@/components/ui/skeleton";
import { getPracticeSet } from "@/lib/data/question-sets";
import { getSubject } from "@/lib/subjects";

export const metadata: Metadata = { title: "練習" };

export default function PracticePage({ searchParams }: PageProps<"/play/practice">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
      <PracticeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PracticeContent({ searchParams }: { searchParams: PageProps<"/play/practice">["searchParams"] }) {
  const { set: setId } = await searchParams;
  const data = typeof setId === "string" ? await getPracticeSet(setId) : null;
  if (!data) notFound();

  const subject = getSubject(data.set.subject);
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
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
      <PracticeClient questions={data.questions} />
    </div>
  );
}

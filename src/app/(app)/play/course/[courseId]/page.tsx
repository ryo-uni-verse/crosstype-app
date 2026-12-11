import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CourseRangeForm, UnitStats } from "@/components/play/course-range-form";
import { SavedRanges } from "@/components/play/saved-ranges";
import { cn } from "@/components/ui/cn";
import { Skeleton } from "@/components/ui/skeleton";
import { getCourse, getUnitProgress, listPracticeRanges } from "@/lib/data/curriculum-play";
import { buildCourseProgress, masteredPercent, unlearned } from "@/lib/game/curriculum-progress";
import { getSubject } from "@/lib/subjects";

export const metadata: Metadata = { title: "単元をえらぶ" };

export default function CoursePage({ params }: PageProps<"/play/course/[courseId]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
      <CourseContent params={params} />
    </Suspense>
  );
}

async function CourseContent({ params }: { params: PageProps<"/play/course/[courseId]">["params"] }) {
  const { courseId } = await params;
  const course = await getCourse(courseId);
  if (!course) notFound();
  const [rows, ranges] = await Promise.all([getUnitProgress([course.id]), listPracticeRanges()]);
  const progress = buildCourseProgress(course, rows);
  const subject = getSubject(course.subject);
  const unitIds = new Set(course.units.map((u) => u.id));
  const inCourse = (ids: string[]) => ids.every((id) => unitIds.has(id));
  const last = ranges.last && inCourse(ranges.last.unitIds) ? ranges.last : null;
  const saved = ranges.saved.filter((r) => inCourse(r.unitIds));

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <nav aria-label="パンくずリスト" className="text-sm text-slate-500">
          <ol className="flex flex-wrap items-center gap-1">
            <li>
              <Link href="/play" className="hover:text-slate-800">プレイ</Link>
            </li>
            <li aria-hidden>›</li>
            <li>
              <Link href={`/play?subject=${subject.code}`} className={cn("font-semibold hover:underline", subject.textClass)}>
                {subject.name}
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li aria-current="page" className="text-slate-700">{course.name}</li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-900">{course.name}</h1>
          <UnitStats
            pct={masteredPercent(progress.counts)}
            unlearnedCount={unlearned(progress.counts)}
            due={progress.counts.due}
          />
        </div>
      </header>

      {progress.units.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          この科目の問題は準備中です。先生が問題を公開すると、ここから練習できます。
        </p>
      ) : (
        <>
          <SavedRanges last={last} saved={saved} showCourse={false} />
          <CourseRangeForm units={progress.units} initialSelected={last?.unitIds ?? []} />
        </>
      )}
    </div>
  );
}

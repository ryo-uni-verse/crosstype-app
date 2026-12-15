import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ModeIcon } from "@/components/game/mode-icon";
import { FilteredRanges } from "@/components/play/filtered-ranges";
import { SubjectCount, SubjectDetails, SubjectFilterNav, SubjectMissing, SubjectOnly } from "@/components/play/subject-filter";
import { UnitStats } from "@/components/play/course-range-form";
import { getCurriculum } from "@/lib/data/official-questions";
import { getUnitProgress, listPracticeRanges } from "@/lib/data/curriculum-play";
import { listPracticeSets } from "@/lib/data/question-sets";
import { buildCourseProgress, questionTotal } from "@/lib/game/curriculum-progress";
import { GAME_MODES, isDedicatedMode, MODE_INFO, type GameMode } from "@/lib/game/modes";

import { SUBJECTS, type SubjectCode } from "@/lib/subjects";

const DEDICATED_HREF: Partial<Record<GameMode, string>> = { weakness: "/play/weakness", review: "/play/review" };

export const metadata: Metadata = { title: "プレイ" };

export default function PlayPage() {
  return (
    <>
      <PageHeader
        title="プレイ"
        description="教科 › 科目 › 単元の順に選びます。テスト範囲など、いくつかの単元をまとめて練習することもできます。"
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <SetList />
      </Suspense>
      <h2 className="mt-10 mb-3 text-sm font-bold text-slate-700">モード</h2>
      <ModeGuide />
    </>
  );
}

/** 全教科の一覧を作る。教科の絞り込みはブラウザだけで行う（subject-filter.tsx） */
async function SetList() {
  const [curriculum, progressRows, ranges, allSets] = await Promise.all([
    getCurriculum(),
    getUnitProgress(),
    listPracticeRanges(),
    listPracticeSets(),
  ]);
  // 公開中の問題がある科目だけを出す
  const courses = curriculum
    .map((c) => ({ subject: c.subject, progress: buildCourseProgress(c, progressRows) }))
    .filter((c) => questionTotal(c.progress.counts) > 0);
  // 公開中の問題が 1 問もない問題集（確認待ちだけの科目の問題集など）は出さない
  const sets = allSets.filter((s) => s.questionCount > 0);
  const courseSubjects = [...new Set(courses.map((c) => c.subject))];
  const setCounts: Partial<Record<SubjectCode, number>> = {};
  for (const s of sets) setCounts[s.subject] = (setCounts[s.subject] ?? 0) + 1;
  const available = [...new Set([...courseSubjects, ...sets.map((s) => s.subject)])];

  return (
    <div className="space-y-8">
      <SubjectFilterNav />

      <FilteredRanges last={ranges.last} saved={ranges.saved} />

      {available.length === 0 ? (
        <Alert tone="info" title="問題がまだ登録されていません">
          管理者が supabase/seed.sql を実行すると、公式問題が追加されます。
        </Alert>
      ) : (
        <SubjectMissing available={available}>
          <Alert tone="info" title="この教科の問題は準備中です">
            ほかの教科を選ぶか、「すべて」から選んでください。
          </Alert>
        </SubjectMissing>
      )}

      {SUBJECTS.map((subject) => {
        const list = courses.filter((c) => c.subject === subject.code);
        if (list.length === 0) return null;
        return (
          <SubjectOnly key={subject.code} subjects={[subject.code]}>
            <section aria-labelledby={`subject-${subject.code}`} data-testid={`courses-${subject.code}`}>
              <h2 id={`subject-${subject.code}`} className={cn("flex items-center gap-2 font-bold", subject.textClass)}>
                <span aria-hidden className={cn("size-2.5 rounded-full", subject.dotClass)} />
                {subject.name}
              </h2>
              <ul className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {list.map(({ progress: c }) => (
                  <li key={c.id}>
                    <Link
                      href={`/play/course/${c.id}`}
                      className="block h-full rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="font-bold text-slate-900">{c.name}</span>
                        <span className="shrink-0 text-xs text-slate-500">
                          {c.units.length}単元・{questionTotal(c.counts)}問
                        </span>
                      </span>
                      <span className="mt-2 block">
                        <UnitStats counts={c.counts} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </SubjectOnly>
        );
      })}

      {sets.length > 0 && (
        <SubjectOnly subjects={Object.keys(setCounts) as SubjectCode[]}>
          <SubjectDetails courseSubjects={courseSubjects} className="group rounded-xl border border-slate-200 bg-white" data-testid="set-list">
            <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
              問題集から選ぶ（<SubjectCount counts={setCounts} total={sets.length} />）
              <span className="ml-2 text-xs font-normal text-slate-500">先生やクラスメイトが作ったオリジナル問題集もここにあります</span>
            </summary>
            <div className="space-y-6 border-t border-slate-100 p-4">
              {SUBJECTS.map((subject) => {
                const list = sets.filter((s) => s.subject === subject.code);
                if (list.length === 0) return null;
                return (
                  <SubjectOnly key={subject.code} subjects={[subject.code]}>
                    <section aria-label={`${subject.name}の問題集`}>
                      <h3 className={cn("flex items-center gap-2 text-sm font-bold", subject.textClass)}>
                        <span aria-hidden className={cn("size-2 rounded-full", subject.dotClass)} />
                        {subject.name}
                      </h3>
                      <ul className="mt-2 grid gap-3 md:grid-cols-2">
                        {list.map((set) => (
                          <li key={set.id}>
                            <Link
                              href={`/play/practice?set=${set.id}`}
                              className="block h-full rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <p className="font-bold text-slate-900">{set.title}</p>
                                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                                  {set.questionCount}問
                                </span>
                              </div>
                              <p className="mt-1 text-sm text-slate-600">{set.description}</p>
                              <p className="mt-2 text-xs text-slate-500">{set.isOfficial ? "公式" : "オリジナル"}</p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </SubjectOnly>
                );
              })}
            </div>
          </SubjectDetails>
        </SubjectOnly>
      )}
    </div>
  );
}

function ModeGuide() {
  return (
    <section aria-label="モード" className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {GAME_MODES.map((mode) =>
        isDedicatedMode(mode) ? (
          <Link
            key={mode}
            href={DEDICATED_HREF[mode] ?? "/play"}
            className="flex flex-col rounded-xl border-2 border-brand bg-brand-soft p-4 transition-colors hover:bg-indigo-100"
          >
            <span className="flex items-center gap-2 font-bold text-brand">
              <ModeIcon mode={mode} className="size-5" />
              {MODE_INFO[mode].name}
            </span>
            <span className="mt-1 text-xs text-slate-700">{MODE_INFO[mode].tagline}</span>
            <span className="mt-auto pt-2 text-xs font-semibold text-brand">プレイする →</span>
          </Link>
        ) : (
          <div key={mode} className="rounded-xl border border-slate-200 bg-white p-4">
            <span className="flex items-center gap-2 font-bold text-slate-900">
              <ModeIcon mode={mode} className="size-5 text-slate-400" />
              {MODE_INFO[mode].name}
            </span>
            <span className="mt-1 block text-xs text-slate-600">{MODE_INFO[mode].tagline}</span>
          </div>
        ),
      )}
    </section>
  );
}

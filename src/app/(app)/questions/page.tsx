import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { QuestionsTabs } from "@/components/questions/questions-tabs";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/lib/auth/dal";
import {
  getCoverage,
  getCurriculum,
  getEditorSubjects,
  type CoverageCounts,
  type CurriculumCourse,
} from "@/lib/data/official-questions";
import { SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "問題管理" };

export default function QuestionsPage() {
  return (
    <>
      <PageHeader
        title="問題管理"
        description="公式問題の網羅状況・確認・CSV での取り込みを行います。問題は教科担当の先生が確認してから生徒に出題されます。"
      />
      <QuestionsTabs current="/questions" />
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
        <CoverageContent />
      </Suspense>
    </>
  );
}

const ZERO: CoverageCounts = { draft: 0, review: 0, published: 0, unreviewed: 0, suspended: 0 };
const add = (a: CoverageCounts, b: CoverageCounts): CoverageCounts => ({
  draft: a.draft + b.draft,
  review: a.review + b.review,
  published: a.published + b.published,
  unreviewed: a.unreviewed + b.unreviewed,
  suspended: a.suspended + b.suspended,
});

async function CoverageContent() {
  const user = await requireStaff();
  const [curriculum, coverage, editorSubjects] = await Promise.all([getCurriculum(), getCoverage(), getEditorSubjects(user)]);

  const byUnit = new Map<string, CoverageCounts>();
  const byCourse = new Map<string, CoverageCounts>();
  let unassigned = ZERO;
  for (const r of coverage) {
    if (r.unitId) byUnit.set(r.unitId, add(byUnit.get(r.unitId) ?? ZERO, r));
    if (r.courseId) byCourse.set(r.courseId, add(byCourse.get(r.courseId) ?? ZERO, r));
    else unassigned = add(unassigned, r);
  }
  const total = coverage.reduce((a, r) => add(a, r), ZERO);
  // 小単元の数は親の単元にも足して見せる
  const unitTotal = (course: CurriculumCourse, unitId: string) =>
    course.units.filter((u) => u.id === unitId || u.parentId === unitId).reduce((a, u) => add(a, byUnit.get(u.id) ?? ZERO), ZERO);

  return (
    <div className="space-y-6">
      {user.role === "teacher" && editorSubjects.length === 0 && (
        <Alert tone="info" title="担当教科が設定されていません">
          問題の確認・取り込みは教科担当の先生が行います。担当になるには、管理者に「管理」画面で担当教科を設定してもらってください。
        </Alert>
      )}
      {editorSubjects.length > 0 && user.role === "teacher" && (
        <p className="text-sm text-slate-600">
          あなたの担当教科: {editorSubjects.map((s) => SUBJECTS.find((x) => x.code === s)?.name).join("・")}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="coverage-total">
        <Stat label="公開" value={total.published} note={total.unreviewed > 0 ? `うち未確認 ${total.unreviewed}` : undefined} />
        <Stat label="確認待ち" value={total.review} highlight={total.review > 0} />
        <Stat label="下書き（差し戻し）" value={total.draft} />
        <Stat label="停止" value={total.suspended} />
      </dl>
      {unassigned.published + unassigned.review + unassigned.draft > 0 && (
        <p className="text-sm text-slate-600">単元が決まっていない公式問題: {unassigned.published + unassigned.review + unassigned.draft} 問</p>
      )}

      {SUBJECTS.map((subject) => {
        const courses = curriculum.filter((c) => c.subject === subject.code);
        if (courses.length === 0) return null;
        const canEdit = editorSubjects.includes(subject.code);
        return (
          <section key={subject.code} aria-labelledby={`cov-${subject.code}`} className="rounded-xl border border-slate-200 bg-white">
            <h2 id={`cov-${subject.code}`} className={cn("flex items-center gap-2 border-b border-slate-100 px-4 py-3 font-bold", subject.textClass)}>
              <span aria-hidden className={cn("size-2.5 rounded-full", subject.dotClass)} />
              {subject.name}
              {canEdit && <span className="rounded bg-brand-soft px-1.5 text-[11px] font-bold text-brand">担当</span>}
            </h2>
            <ul className="divide-y divide-slate-100">
              {courses.map((course) => {
                const c = byCourse.get(course.id) ?? ZERO;
                const tops = course.units.filter((u) => u.parentId === null);
                const covered = tops.filter((u) => unitTotal(course, u.id).published > 0).length;
                return (
                  <li key={course.id} data-testid={`coverage-${course.id}`}>
                    <details className="group">
                      <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-slate-50">
                        <span className="w-44 font-semibold text-slate-800">{course.name}</span>
                        <span className="text-xs text-slate-600 tabular-nums">
                          単元 {covered}/{tops.length} に公開問題あり
                        </span>
                        <Counts c={c} />
                      </summary>
                      <div className="space-y-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
                        <table className="w-full text-sm">
                          <caption className="sr-only">{course.name}の単元ごとの問題数</caption>
                          <thead className="text-xs text-slate-600">
                            <tr>
                              <th className="py-1 text-left font-semibold">単元</th>
                              <th className="py-1 text-right font-semibold">公開</th>
                              <th className="py-1 text-right font-semibold">未確認</th>
                              <th className="py-1 text-right font-semibold">確認待ち</th>
                              <th className="py-1 text-right font-semibold">下書き</th>
                              <th className="py-1 text-right font-semibold">停止</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {course.units.map((u) => {
                              const n = u.parentId === null ? unitTotal(course, u.id) : (byUnit.get(u.id) ?? ZERO);
                              return (
                                <tr key={u.id}>
                                  <td className={cn("py-1.5", u.parentId ? "pl-5 text-slate-600" : "font-medium text-slate-800")}>
                                    {u.name}
                                    {n.published === 0 && u.parentId === null && (
                                      <span className="ml-2 rounded bg-slate-200 px-1.5 text-[11px] font-bold text-slate-700">未作成</span>
                                    )}
                                  </td>
                                  <Td n={n.published} />
                                  <Td n={n.unreviewed} />
                                  <Td n={n.review} strong />
                                  <Td n={n.draft} />
                                  <Td n={n.suspended} />
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        <div className="flex flex-wrap gap-2">
                          {canEdit && (
                            <>
                              <Link className={buttonClass("secondary", "sm")} href={`/questions/review?course=${course.id}`}>
                                確認する
                              </Link>
                              <Link className={buttonClass("secondary", "sm")} href={`/questions/import?course=${course.id}`}>
                                CSV で取り込む
                              </Link>
                            </>
                          )}
                          <a className={buttonClass("ghost", "sm")} href={`/questions/export?course=${course.id}`}>
                            CSV で書き出す
                          </a>
                        </div>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Stat({ label, value, note, highlight }: { label: string; value: number; note?: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-xl border bg-white p-4", highlight ? "border-amber-300" : "border-slate-200")}>
      <dt className="text-xs font-semibold text-slate-600">{label}</dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value.toLocaleString("ja-JP")}</dd>
      {note && <dd className="text-xs text-slate-600">{note}</dd>}
    </div>
  );
}

function Counts({ c }: { c: CoverageCounts }) {
  return (
    <span className="flex flex-wrap gap-x-3 text-xs tabular-nums text-slate-600">
      <span>
        公開 <b className="text-slate-900">{c.published}</b>
        {c.unreviewed > 0 && <span>（未確認 {c.unreviewed}）</span>}
      </span>
      <span className={c.review > 0 ? "font-semibold text-amber-800" : undefined}>確認待ち {c.review}</span>
      <span>下書き {c.draft}</span>
      <span>停止 {c.suspended}</span>
    </span>
  );
}

function Td({ n, strong }: { n: number; strong?: boolean }) {
  return (
    <td className={cn("py-1.5 text-right tabular-nums", n === 0 ? "text-slate-500" : strong ? "font-semibold text-amber-800" : "text-slate-800")}>
      {n}
    </td>
  );
}

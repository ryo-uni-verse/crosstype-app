import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { QuestionsTabs } from "@/components/questions/questions-tabs";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/lib/auth/dal";
import { getCurriculum, getEditorSubjects, listReviewItems } from "@/lib/data/official-questions";
import { ORIGIN_LABEL, type QuestionOrigin } from "@/lib/questions/kinds";
import { SUBJECTS } from "@/lib/subjects";
import { ReviewClient } from "./review-client";

export const metadata: Metadata = { title: "問題の確認" };

/** 一度に表示する問題の数（「選んだ問題を公開」は 1 回 500 問まで） */
const PAGE = 200;

const SCOPES = {
  review: { label: "確認待ち", note: "追加・変更された問題です。公開すると生徒に出題されます。" },
  unreviewed: {
    label: "公開中・未確認",
    note: "7-A より前からある問題など、公開中だがまだ教科担当が確認していない問題です。確認して「公開」すると確認済みになります。",
  },
  draft: { label: "差し戻し済み", note: "差し戻した問題（下書き）です。CSV で直して取り込むと、確認待ちに戻ります。" },
} as const;
type Scope = keyof typeof SCOPES;

export default function ReviewPage({ searchParams }: PageProps<"/questions/review">) {
  return (
    <>
      <PageHeader title="問題管理" description="担当教科の問題を 1 問ずつ確認して、公開・差し戻し・停止します。" />
      <QuestionsTabs current="/questions/review" />
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
        <ReviewContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ReviewContent({ searchParams }: { searchParams: PageProps<"/questions/review">["searchParams"] }) {
  const user = await requireStaff();
  const sp = await searchParams;
  const scope: Scope = sp.scope === "unreviewed" || sp.scope === "draft" ? sp.scope : "review";
  const [curriculum, subjects] = await Promise.all([getCurriculum(), getEditorSubjects(user)]);
  if (subjects.length === 0) {
    return (
      <Alert tone="info" title="担当教科が設定されていません">
        問題の確認は教科担当の先生が行います。管理者に「管理」画面で担当教科を設定してもらってください。
      </Alert>
    );
  }
  const courses = curriculum.filter((c) => subjects.includes(c.subject));
  const courseId = typeof sp.course === "string" && courses.some((c) => c.id === sp.course) ? sp.course : null;
  // 単元（選んだ科目の単元だけ。大単元なら小単元も含める）と作り手で絞る（Step 3-0）
  const course = courses.find((c) => c.id === courseId) ?? null;
  const unit = course && typeof sp.unit === "string" ? (course.units.find((u) => u.id === sp.unit) ?? null) : null;
  const unitIds = unit ? [unit.id, ...course!.units.filter((u) => u.parentId === unit.id).map((u) => u.id)] : null;
  const origin = typeof sp.origin === "string" && sp.origin in ORIGIN_LABEL ? (sp.origin as QuestionOrigin) : null;
  const filter = { subjects, courseId, unitIds, origin };
  // 件数は 3 種類とも、問題は選んだ種類だけ読む
  const [data, review, unreviewed, draft] = await Promise.all([
    listReviewItems({ ...filter, scope, limit: PAGE }),
    ...(["review", "unreviewed", "draft"] as const).map((s) => listReviewItems({ ...filter, scope: s, limit: 1 })),
  ]);
  const counts: Record<Scope, number> = { review: review.total, unreviewed: unreviewed.total, draft: draft.total };
  // 科目・単元は教科書の順（マスタの並び順）に並べる
  const order = new Map<string, number>();
  curriculum.forEach((c, ci) => c.units.forEach((u) => order.set(u.id, ci * 10_000 + u.sortOrder)));
  const items = data.items
    .map((q, i) => ({ q, i }))
    .sort((a, b) => (order.get(a.q.unit_id ?? "") ?? 1e9) - (order.get(b.q.unit_id ?? "") ?? 1e9) || a.i - b.i)
    .map(({ q }) => q);
  const qs = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | null> = {
      scope: scope === "review" ? null : scope,
      course: courseId,
      unit: unit?.id ?? null,
      origin,
      ...patch,
    };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return s ? `/questions/review?${s}` : "/questions/review";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="確認の種類" className="flex flex-wrap gap-2">
          {(Object.keys(SCOPES) as Scope[]).map((s) => (
            <Link
              key={s}
              href={qs({ scope: s === "review" ? null : s })}
              aria-current={s === scope ? "page" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-sm font-semibold",
                s === scope ? "border-brand bg-brand text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
              )}
            >
              {SCOPES[s].label} <span className="tabular-nums">{counts[s]}</span>
            </Link>
          ))}
        </nav>
        <form action="/questions/review" className="flex flex-wrap items-center gap-2" data-testid="review-filter">
          {scope !== "review" && <input type="hidden" name="scope" value={scope} />}
          <label htmlFor="review-course" className="text-sm text-slate-600">
            科目
          </label>
          <select id="review-course" name="course" defaultValue={courseId ?? ""} className="h-9 rounded-lg border border-slate-300 px-2 text-sm">
            <option value="">担当のすべて</option>
            {SUBJECTS.filter((s) => subjects.includes(s.code)).map((s) => (
              <optgroup key={s.code} label={s.name}>
                {courses
                  .filter((c) => c.subject === s.code)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <label htmlFor="review-unit" className="text-sm text-slate-600">
            単元
          </label>
          <select
            id="review-unit"
            name="unit"
            defaultValue={unit?.id ?? ""}
            disabled={!course}
            title={course ? undefined : "科目を選んで「表示」を押すと、単元で絞れます"}
            className="h-9 max-w-56 rounded-lg border border-slate-300 px-2 text-sm disabled:bg-slate-50 disabled:text-slate-400"
          >
            <option value="">{course ? "すべての単元" : "（科目を選ぶと選べます）"}</option>
            {course?.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.parentId ? `　${u.name}` : u.name}
              </option>
            ))}
          </select>
          <label htmlFor="review-origin" className="text-sm text-slate-600">
            作り手
          </label>
          <select id="review-origin" name="origin" defaultValue={origin ?? ""} className="h-9 rounded-lg border border-slate-300 px-2 text-sm">
            <option value="">すべて</option>
            {(Object.keys(ORIGIN_LABEL) as QuestionOrigin[]).map((o) => (
              <option key={o} value={o}>
                {ORIGIN_LABEL[o]}
              </option>
            ))}
          </select>
          <button type="submit" className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold hover:bg-slate-50">
            表示
          </button>
        </form>
      </div>
      <p className="text-sm text-slate-600">{SCOPES[scope].note}</p>
      {data.total > items.length && (
        <p className="text-xs text-slate-600">
          {data.total} 問のうち、先頭の {items.length} 問を表示しています。表示中の問題を確認し終えると、続きを表示できます。
        </p>
      )}
      <ReviewClient
        // 続きを読み込んだら（先頭の問題が変わったら）一覧を作り直す
        key={`${scope}-${courseId ?? "all"}-${unit?.id ?? ""}-${origin ?? ""}-${items[0]?.id ?? ""}`}
        items={items}
        scope={scope}
        remaining={data.total - items.length}
      />
    </div>
  );
}

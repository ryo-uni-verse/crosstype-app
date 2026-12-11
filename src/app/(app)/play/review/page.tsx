import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlayClient } from "@/components/game/play-client";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getReviewQueue } from "@/lib/data/retention";
import { REVIEW_SESSION_SIZE, SRS_INTERVAL_DAYS } from "@/lib/game/srs";
import { SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "今日の復習" };

export default function ReviewPage({
  searchParams,
}: PageProps<"/play/review">) {
  return (
    <>
      <PageHeader
        className="play-focus-hide"
        title="今日の復習"
        description={`忘れかけた頃に復習すると、記憶が長く残ります。復習日が来た用語を優先して、1 回 ${REVIEW_SESSION_SIZE} 問までクイズ形式で出題します。`}
      />
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
        <ReviewContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ReviewContent({
  searchParams,
}: {
  searchParams: PageProps<"/play/review">["searchParams"];
}) {
  const { subject: raw } = await searchParams;
  const subject = SUBJECTS.find((s) => s.code === raw)?.code ?? null;
  const queue = await getReviewQueue(subject);
  const due = queue.filter((q) => !q.isNew).length;
  const fresh = queue.length - due;

  return (
    <div className="space-y-6">
      <nav aria-label="教科で絞り込む" className="play-focus-hide flex flex-wrap gap-2">
        <FilterLink
          href="/play/review"
          active={subject === null}
          label="全教科"
        />
        {SUBJECTS.map((s) => (
          <FilterLink
            key={s.code}
            href={`/play/review?subject=${s.code}`}
            active={subject === s.code}
            label={s.name}
          />
        ))}
      </nav>

      <Card className="play-focus-hide">
        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-3"
          data-testid="review-summary"
        >
          <dl className="contents">
            <div className="rounded-lg bg-amber-50 px-3 py-2">
              <dt className="text-xs text-amber-800">復習日が来た用語</dt>
              <dd
                className="font-mono text-2xl font-bold text-amber-900 tabular-nums"
                data-testid="review-due"
              >
                {due}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 px-3 py-2">
              <dt className="text-xs text-slate-500">新しく覚える用語</dt>
              <dd
                className="font-mono text-2xl font-bold text-slate-900 tabular-nums"
                data-testid="review-new"
              >
                {fresh}
              </dd>
            </div>
          </dl>
          <p className="col-span-2 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 sm:col-span-1">
            ヒントなし・ミスなしで答えると、次の復習までの間隔が{" "}
            {SRS_INTERVAL_DAYS.slice(1).join("→")} 日と延びます。
            間違えたりヒントを見たりすると、翌日にもう一度出題されます。
          </p>
        </div>
      </Card>

      {queue.length === 0 ? (
        <Alert tone="info" title="今日の復習はありません">
          この教科で出題できる用語がありません。
          <Link
            href="/play"
            className="ml-1 font-semibold text-brand hover:underline"
          >
            問題集を選んでプレイ
          </Link>
          すると、取り組んだ用語が復習の対象になります。
        </Alert>
      ) : (
        <PlayClient
          questions={queue}
          subject={subject}
          questionSetId={null}
          lockedMode="review"
        />
      )}
    </div>
  );
}

function FilterLink({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-sm",
        active
          ? "border-brand bg-brand-soft font-semibold text-brand"
          : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100",
      )}
    >
      {label}
    </Link>
  );
}

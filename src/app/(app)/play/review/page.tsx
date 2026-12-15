import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlayClient } from "@/components/game/play-client";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getTodayReview } from "@/lib/data/retention";
import { REVIEW_DAILY_LIMIT, REVIEW_NEW_LIMIT, SRS_INTERVAL_DAYS } from "@/lib/game/srs";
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
        description={`忘れかけた頃に復習すると、記憶が長く残ります。復習日が来た用語を優先して、1 日 ${REVIEW_DAILY_LIMIT} 問まで（新しい用語は 1 回 ${REVIEW_NEW_LIMIT} 問まで）クイズ形式で出題します。`}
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
  const { status, questions: queue } = await getTodayReview(subject);
  const due = queue.filter((q) => !q.isNew).length;
  const fresh = queue.length - due;
  const cleared = status?.cleared ?? false;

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
            {status && (
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-xs text-slate-500">今日の復習</dt>
                <dd className="text-slate-900" data-testid="review-answered">
                  <span className="font-mono text-2xl font-bold tabular-nums">{Math.min(status.answered, status.limit)}</span>
                  <span className="text-sm text-slate-500"> / {status.limit} 問</span>
                </dd>
              </div>
            )}
          </dl>
          <p className="col-span-2 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 sm:col-span-3">
            ヒントなし・ミスなしで答えると、次の復習までの間隔が{" "}
            {SRS_INTERVAL_DAYS.slice(1).join("→")} 日と延びます。
            復習日にヒントなし・ミスなしが 2 回続くと「卒業」で、復習には出なくなります。
            ヒントを見て答えると翌日にもう一度、間違えると最初の段階から出題します。
          </p>
        </div>
      </Card>

      {cleared ? (
        <Alert tone="success" title="今日の復習クリア！">
          <span data-testid="review-cleared">
            今日の分は終わりました（{status?.answered ?? 0} 問）。続きはまた明日、忘れかけた頃に出題します。
          </span>
          <Link
            href="/play"
            className="ml-1 font-semibold text-brand hover:underline"
          >
            問題集で練習する
          </Link>
        </Alert>
      ) : queue.length === 0 ? (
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
          // 結果画面の「続きの復習へ」でサーバーから次の問題を受け取ったら、設定画面から始め直す
          key={`${status?.answered ?? 0}:${queue.map((q) => q.id).join(",")}`}
          questions={queue}
          stages={queue.map((q) => Math.min(Math.max(q.stage, 0), 5)).join("")}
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

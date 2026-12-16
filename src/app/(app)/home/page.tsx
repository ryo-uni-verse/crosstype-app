import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { StudyCalendar } from "@/components/analytics/study-calendar";
import { buildCalendar, calendarDays } from "@/lib/analytics/study-calendar";
import { getDailyProgress } from "@/lib/data/analytics";
import { getContinueTarget } from "@/lib/data/curriculum-play";
import { listRecentPlays } from "@/lib/data/play-history";
import { getRetentionSummary } from "@/lib/data/retention";
import { MODE_INFO } from "@/lib/game/modes";
import { levelProgress } from "@/lib/game/level";
import { jstToday } from "@/lib/game/srs";
import { getSubject, SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "ホーム" };

export default function HomePage() {
  return (
    <div className="space-y-8">
      <Suspense fallback={<Skeleton className="h-8 w-64" />}>
        <Greeting />
      </Suspense>

      {/* いちばん上に「今日の復習」と「続きから」 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Suspense fallback={<Skeleton className="h-36 rounded-xl" />}>
          <TodayReview />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-36 rounded-xl" />}>
          <ContinueCard />
        </Suspense>
      </div>

      <Suspense fallback={<StatusSkeleton />}>
        <Status />
      </Suspense>

      {/* 学習ヒートマップ（日々の積み重ね）。ほかの枠を待たせないよう、別の枠で読み込む */}
      <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
        <StudyCalendarCard />
      </Suspense>

      <section aria-labelledby="subjects-heading">
        <h2 id="subjects-heading" className="text-lg font-bold text-slate-900">
          教科をえらぶ
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          教科を選んで、科目・単元とモードを決めます。苦手が気になるときは
          <Link href="/play/weakness" className="mx-1 font-semibold text-brand hover:underline">
            苦手克服モード
          </Link>
          へ。
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {SUBJECTS.map((s) => (
            <li key={s.code}>
              <Link
                href={`/play?subject=${s.code}`}
                className="group block rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <p className={`flex items-center gap-2 font-bold ${s.textClass}`}>
                  <span aria-hidden className={`size-2.5 rounded-full ${s.dotClass}`} />
                  {s.name}
                </p>
                <p className="mt-1 text-sm text-slate-600">{s.topics}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

async function Greeting() {
  const user = await requireUser();
  return <h1 className="text-2xl font-bold tracking-tight text-slate-900">こんにちは、{user.displayName} さん</h1>;
}

/** 続きから：前回の範囲か、最後にプレイした問題集 */
async function ContinueCard() {
  const target = await getContinueTarget();
  const subject = target?.subject ? getSubject(target.subject) : null;
  return (
    <section
      aria-labelledby="continue-heading"
      className="flex h-full flex-col justify-between gap-4 rounded-xl border-2 border-indigo-200 bg-brand-soft p-5"
    >
      <div>
        <h2 id="continue-heading" className="text-sm font-bold text-brand">
          続きから
        </h2>
        {target ? (
          <>
            <p className={`mt-1 text-xs font-semibold ${subject?.textClass ?? "text-slate-500"}`}>
              {subject?.name ?? "教科混合"}・{target.kind === "range" ? "前回の範囲" : "前回の問題集"}
            </p>
            <p className="mt-0.5 font-bold text-slate-900" data-testid="home-continue-label">
              {target.label}
            </p>
          </>
        ) : (
          <p className="mt-1 text-slate-800">まだプレイしていません。教科と単元を選んで始めましょう。</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link
          href={target?.href ?? "/play"}
          className="rounded-lg bg-brand px-5 py-2.5 font-bold text-white hover:bg-brand-strong"
          data-testid="home-continue"
        >
          {target ? "続きから練習" : "単元を選ぶ"}
        </Link>
        {target && (
          <Link href="/play" className="rounded-lg px-3 py-2.5 text-sm font-semibold text-brand hover:bg-indigo-100">
            ほかの単元を選ぶ
          </Link>
        )}
      </div>
    </section>
  );
}

async function Status() {
  const user = await requireUser();
  const progress = levelProgress(user.xp);
  const remaining = progress.required - progress.current;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardTitle className="text-sm text-slate-500">レベル</CardTitle>
          <p className="mt-2 font-mono text-3xl font-bold text-brand">Lv.{progress.level}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(progress.ratio * 100)}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            次のレベルまで あと {remaining.toLocaleString("ja-JP")} XP（累計 {user.xp.toLocaleString("ja-JP")} XP）
          </p>
        </Card>
        <Card>
          <CardTitle className="text-sm text-slate-500">連続学習日数</CardTitle>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900">
            {user.streakDays}
            <span className="ml-1 text-base font-semibold text-slate-500">日</span>
          </p>
          <p className="mt-3 text-xs text-slate-500">1日1回プレイすると記録が伸びます。</p>
        </Card>
        <Card>
          <CardTitle className="text-sm text-slate-500">称号</CardTitle>
          <p className="mt-2 text-xl font-bold text-slate-900">{user.currentTitleName ?? "まだありません"}</p>
          <p className="mt-3 text-xs text-slate-500">
            実績を達成すると称号を獲得できます。
            <Link href="/profile" className="ml-1 font-semibold text-brand hover:underline">
              実績を見る
            </Link>
          </p>
        </Card>
      </div>
      <Suspense fallback={<Skeleton className="h-40 rounded-xl" />}>
        <RecentPlays />
      </Suspense>
    </div>
  );
}

/** 今日の復習（期限が来た用語の数と、卒業した用語の数） */
async function TodayReview() {
  const rows = await getRetentionSummary();
  const due = rows.reduce((n, r) => n + r.dueToday, 0);
  const mastered = rows.reduce((n, r) => n + r.stages[5], 0);
  const learning = rows.reduce((n, r) => n + r.stages[1] + r.stages[2] + r.stages[3] + r.stages[4], 0);
  return (
    <section
      aria-labelledby="review-heading"
      className="flex h-full flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-amber-300 bg-amber-50 p-5"
    >
      <div>
        <h2 id="review-heading" className="text-sm font-bold text-amber-900">
          今日の復習
        </h2>
        <p className="mt-1 text-slate-800">
          {due > 0 ? (
            <>
              復習日が来た用語が <span className="font-mono text-3xl font-black text-amber-700" data-testid="home-review-due">{due}</span> 語あります。
            </>
          ) : (
            <span data-testid="home-review-due-none">復習日が来た用語はありません。新しい用語を覚えましょう。</span>
          )}
        </p>
        <p className="mt-1 text-xs text-slate-600">
          覚えている途中 {learning} 語・卒業済み（定着済み） {mastered} 語
        </p>
      </div>
      <Link href="/play/review" className="rounded-lg bg-amber-700 px-5 py-2.5 font-bold text-white hover:bg-amber-800">
        {due > 0 ? "復習を始める" : "新しい用語に挑戦"}
      </Link>
    </section>
  );
}

async function RecentPlays() {
  const plays = await listRecentPlays(5);
  if (plays.length === 0) return null;
  return (
    <Card>
      <CardTitle className="text-sm">最近のプレイ</CardTitle>
      <ul className="mt-3 divide-y divide-slate-100 text-sm">
        {plays.map((p) => {
          const subject = p.subject ? getSubject(p.subject) : null;
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
              <span className="w-28 shrink-0 text-xs text-slate-500 tabular-nums">
                {new Date(p.createdAt).toLocaleString("ja-JP", {
                  timeZone: "Asia/Tokyo",
                  month: "numeric",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <span className="w-32 font-semibold text-slate-800">
                {p.mode === "evaluation" ? "評価テスト" : MODE_INFO[p.mode].name}
                {p.cleared && <span className="ml-1 text-xs text-success">クリア</span>}
              </span>
              <span className={`w-20 text-xs ${subject ? subject.textClass : "text-slate-500"}`}>{subject?.name ?? "教科混合"}</span>
              <span className="font-mono text-slate-700 tabular-nums">実効WPM {p.effectiveWpm.toFixed(1)}</span>
              <span className="font-mono text-slate-700 tabular-nums">正確率 {p.accuracy.toFixed(1)}%</span>
              <span className="ml-auto font-mono text-xs font-bold text-brand">+{p.xpGained} XP</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** 学習ヒートマップ: 過去 16 週間の日ごとの打鍵数（日本時間。1 回の問い合わせで最大 112 日分） */
async function StudyCalendarCard() {
  const user = await requireUser();
  const today = jstToday();
  const days = calendarDays(today);
  // get_daily_progress は「今から days 日前」以降を返すので 1 日足して、範囲の外は buildCalendar で落とす
  const rows = await getDailyProgress(user.id, days + 1);
  const calendar = buildCalendar(rows, today);
  const active = calendar.filter((d) => d.keys > 0).length;
  const total = calendar.reduce((n, d) => n + d.keys, 0);
  return (
    <Card aria-labelledby="calendar-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <CardTitle id="calendar-heading">日々の積み重ね（過去 16 週間）</CardTitle>
        <p className="text-sm text-slate-600" data-testid="study-calendar-summary">
          学習した日 <span className="font-mono font-bold text-slate-900 tabular-nums">{active}</span> 日・打鍵数{" "}
          <span className="font-mono font-bold text-slate-900 tabular-nums">{total.toLocaleString("ja-JP")}</span>
        </p>
      </div>
      <p className="mt-1 mb-4 text-xs text-slate-500">
        1 マスが 1 日。正しく打った打鍵数が多い日ほど濃くなります。マスを押すと日付と打鍵数が出ます。
      </p>
      <StudyCalendar start={calendar[0].date} keys={calendar.map((d) => d.keys)} />
    </Card>
  );
}

function StatusSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
      </div>
    </div>
  );
}

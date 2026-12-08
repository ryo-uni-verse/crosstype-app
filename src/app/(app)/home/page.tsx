import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { listRecentPlays } from "@/lib/data/play-history";
import { MODE_INFO } from "@/lib/game/modes";
import { levelProgress } from "@/lib/game/level";
import { getSubject, SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "ホーム" };

export default function HomePage() {
  return (
    <div className="space-y-8">
      <Suspense fallback={<StatusSkeleton />}>
        <Status />
      </Suspense>

      <section aria-labelledby="subjects-heading">
        <h2 id="subjects-heading" className="text-lg font-bold text-slate-900">
          教科をえらぶ
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          教科を選んで問題集とモードを決めます。苦手が気になるときは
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

async function Status() {
  const user = await requireUser();
  const progress = levelProgress(user.xp);
  const remaining = progress.required - progress.current;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        こんにちは、{user.displayName} さん
      </h1>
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

function StatusSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-64" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
      </div>
    </div>
  );
}

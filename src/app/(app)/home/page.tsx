import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { levelProgress } from "@/lib/game/level";
import { SUBJECTS } from "@/lib/subjects";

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
        <p className="mt-1 text-sm text-slate-600">プレイ機能は Phase 2〜3 で追加されます。</p>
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
          <p className="mt-3 text-xs text-slate-500">実績を達成すると称号を獲得できます（Phase 3）。</p>
        </Card>
      </div>
    </div>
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

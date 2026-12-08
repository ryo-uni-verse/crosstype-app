import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { listMyAchievements, type AchievementItem } from "@/lib/data/achievements";
import { levelProgress } from "@/lib/game/level";
import { ProfileForm } from "./profile-form";
import { TitleForm } from "./title-form";

export const metadata: Metadata = { title: "プロフィール" };

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="プロフィール" description="表示名・ランキングへの掲載・称号を設定し、獲得した実績を確認します。" />
      <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
        <ProfileContent />
      </Suspense>
    </>
  );
}

async function ProfileContent() {
  const [user, achievements] = await Promise.all([requireUser(), listMyAchievements()]);
  const { level } = levelProgress(user.xp);
  const earnedTitles = achievements.filter((a) => a.isTitle && a.earnedAt).map((a) => ({ code: a.code, name: a.name }));

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card>
          <CardTitle>基本設定</CardTitle>
          <div className="mt-5">
            <ProfileForm displayName={user.displayName} showInRanking={user.showInRanking} />
          </div>
        </Card>

        <Card>
          <CardTitle>アカウント情報</CardTitle>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="メールアドレス" value={user.email ?? "—"} />
            <Row label="種別" value={user.role === "teacher" ? "教員" : "生徒"} />
            <Row label="レベル" value={`Lv.${level}（${user.xp.toLocaleString("ja-JP")} XP）`} />
            <Row label="連続学習日数" value={`${user.streakDays} 日`} />
            <Row label="称号" value={user.currentTitleName ?? "なし"} />
          </dl>
          {user.role === "student" && (
            <p className="mt-5 text-xs text-slate-500">教員アカウントへの変更は、管理者に依頼してください。</p>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle>称号</CardTitle>
        <div className="mt-4">
          <TitleForm titles={earnedTitles} current={user.currentTitle} />
        </div>
      </Card>

      <AchievementList items={achievements} />
    </div>
  );
}

function AchievementList({ items }: { items: AchievementItem[] }) {
  const earned = items.filter((a) => a.earnedAt).length;
  return (
    <Card>
      <div className="flex items-baseline justify-between">
        <CardTitle>実績</CardTitle>
        <p className="text-sm text-slate-500">
          {earned} / {items.length} 獲得
        </p>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((a) => (
          <li
            key={a.code}
            className={
              a.earnedAt
                ? "rounded-lg border border-amber-200 bg-amber-50 px-3 py-2"
                : "rounded-lg border border-dashed border-slate-200 px-3 py-2 opacity-70"
            }
          >
            <p className={a.earnedAt ? "font-bold text-slate-900" : "font-bold text-slate-500"}>
              {a.earnedAt ? a.name : `？ ${a.name}`}
              {a.isTitle && <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-700">称号</span>}
            </p>
            <p className="text-xs text-slate-600">{a.description}</p>
            {a.earnedAt && (
              <p className="mt-1 text-[11px] text-slate-500">
                {new Date(a.earnedAt).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" })} 獲得
              </p>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-all font-medium text-slate-800">{value}</dd>
    </div>
  );
}

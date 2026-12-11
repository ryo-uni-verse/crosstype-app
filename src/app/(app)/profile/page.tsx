import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { listMyAchievements, type AchievementItem } from "@/lib/data/achievements";
import { levelProgress } from "@/lib/game/level";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { ROLE_LABEL, isStaff } from "@/lib/auth/roles";
import { ProfileForm } from "./profile-form";
import { WithdrawForm } from "./withdraw-form";
import { TitleForm } from "./title-form";
import { DisplaySettings } from "./display-settings";

export const metadata: Metadata = { title: "プロフィール" };

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="プロフィール" description="表示名・ランキングへの掲載・称号・表示の設定を変更し、獲得した実績を確認します。" />
      <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
        <ProfileContent />
      </Suspense>
      <Card className="mt-6">
        <CardTitle>表示とアクセシビリティ</CardTitle>
        <div className="mt-4">
          <DisplaySettings />
        </div>
      </Card>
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
            {user.loginId ? (
              <Row label="ログインID" value={user.loginId} />
            ) : (
              <Row label="メールアドレス" value={user.email ?? "—"} />
            )}
            <Row label="種別" value={ROLE_LABEL[user.role]} />
            <Row label="レベル" value={`Lv.${level}（${user.xp.toLocaleString("ja-JP")} XP）`} />
            <Row label="連続学習日数" value={`${user.streakDays} 日`} />
            <Row label="称号" value={user.currentTitleName ?? "なし"} />
          </dl>
          <Link href="/account/password" className={buttonClass("secondary", "sm") + " mt-5"}>
            パスワードを変更する
          </Link>
        </Card>
      </div>

      <Card>
        <CardTitle>称号</CardTitle>
        <div className="mt-4">
          <TitleForm titles={earnedTitles} current={user.currentTitle} />
        </div>
      </Card>

      <AchievementList items={achievements} />

      <Card className="border-red-200">
        <CardTitle className="text-danger">アカウントの削除（退会）</CardTitle>
        <p className="mt-1 text-sm text-slate-600">
          アカウントと、プレイ記録・評価テストの結果・実績などの学習データをすべて削除します。元に戻せません。
          {isStaff(user.role) && " 担任しているクラスも削除されます（生徒のアカウントと記録は残ります）。"}
        </p>
        <div className="mt-4">
          <WithdrawForm />
        </div>
      </Card>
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
                : "rounded-lg border border-dashed border-slate-300 bg-slate-50/50 px-3 py-2"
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

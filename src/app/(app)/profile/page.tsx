import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { levelProgress } from "@/lib/game/level";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "プロフィール" };

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="プロフィール" description="表示名やランキングへの掲載を設定します。" />
      <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
        <ProfileContent />
      </Suspense>
    </>
  );
}

async function ProfileContent() {
  const user = await requireUser();
  const { level } = levelProgress(user.xp);

  return (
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

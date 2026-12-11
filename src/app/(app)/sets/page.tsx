import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { listMySets } from "@/lib/data/my-sets";
import { formatDateTimeJst } from "@/lib/evaluation/format";
import { getSubject } from "@/lib/subjects";
import { CreateSetForm } from "./create-form";
import { isStaff } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "問題集" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="問題集"
        description="オリジナルの問題集を作成・編集できます。CSV / JSON で一括インポート・エクスポートもできます。"
      />
      <div className="space-y-6">
        <Card>
          <CardTitle>新しい問題集を作る</CardTitle>
          <p className="mt-1 mb-4 text-sm text-slate-600">
            作成したら、問題を 1 問ずつ入力するか、CSV / JSON ファイルを読み込みます。公式問題集は「プレイ」から使えます。
          </p>
          <CreateSetForm />
        </Card>
        <Suspense fallback={<Skeleton className="h-48 rounded-xl" />}>
          <MySets />
        </Suspense>
      </div>
    </>
  );
}

async function MySets() {
  const [user, sets] = await Promise.all([requireUser(), listMySets()]);
  return (
    <Card>
      <CardTitle>自分の問題集（{sets.length}）</CardTitle>
      {sets.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">まだ問題集はありません。</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100" data-testid="my-sets">
          {sets.map((s) => {
            const subject = getSubject(s.subject);
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className={cn("size-2.5 shrink-0 rounded-full", subject.dotClass)} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">
                    {s.title}
                    {s.isPool ? (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800">評価テスト用</span>
                    ) : s.isPublic ? (
                      <span className="ml-2 rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-bold text-brand">公開</span>
                    ) : (
                      <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600">非公開</span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    {subject.name}・{s.questionCount} 問・更新 {formatDateTimeJst(s.updatedAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  {!s.isPool && s.questionCount > 0 && (
                    <Link href={`/play/practice?set=${s.id}`} className={buttonClass("secondary", "sm")}>
                      練習する
                    </Link>
                  )}
                  <Link href={`/sets/${s.id}`} className={buttonClass("primary", "sm")}>
                    編集
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {isStaff(user.role) && (
        <p className="mt-3 text-xs text-slate-500">
          教員は問題集を「評価テスト用プール」にできます。プールの問題は生徒には見えず、評価テストの出題に使われます。
        </p>
      )}
    </Card>
  );
}

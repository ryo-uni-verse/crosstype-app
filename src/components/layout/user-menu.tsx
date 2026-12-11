import Link from "next/link";
import { logout } from "@/app/(auth)/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/dal";
import { levelProgress } from "@/lib/game/level";

/** ヘッダー右側: 表示名・ロール・レベル/XP・ログアウト（Cookie を読むので Suspense 内で使う） */
export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/login" className="text-sm font-semibold text-brand">
        ログイン
      </Link>
    );
  }

  const progress = levelProgress(user.xp);

  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <div className="hidden text-right sm:block">
        <p className="flex items-center justify-end gap-2 text-sm font-semibold text-slate-900">
          {user.role !== "student" && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800">
              {ROLE_LABEL[user.role]}
            </span>
          )}
          {user.displayName}
        </p>
        <div className="mt-0.5 flex items-center justify-end gap-2">
          {user.currentTitleName && (
            <span className="rounded bg-amber-50 px-1.5 text-[11px] font-semibold text-amber-800">{user.currentTitleName}</span>
          )}
          <span className="font-mono text-xs font-bold text-brand">Lv.{progress.level}</span>
          <div
            className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="次のレベルまでの経験値"
            aria-valuemin={0}
            aria-valuemax={progress.required}
            aria-valuenow={progress.current}
          >
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(progress.ratio * 100)}%` }} />
          </div>
        </div>
      </div>
      {user.role !== "student" && (
        <Link href="/questions" className={buttonClass("secondary", "sm")}>
          問題管理
        </Link>
      )}
      {user.role === "admin" && (
        <Link href="/admin" className={buttonClass("secondary", "sm")}>
          管理
        </Link>
      )}
      <form action={logout}>
        <Button type="submit" variant="secondary" size="sm">
          ログアウト
        </Button>
      </form>
    </div>
  );
}

export function UserMenuSkeleton() {
  return (
    <div className="flex items-center gap-4" aria-hidden>
      <div className="hidden space-y-1.5 sm:block">
        <div className="ml-auto h-4 w-24 animate-pulse rounded bg-slate-200" />
        <div className="h-2 w-32 animate-pulse rounded bg-slate-200" />
      </div>
      <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200" />
    </div>
  );
}

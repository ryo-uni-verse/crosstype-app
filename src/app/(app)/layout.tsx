import { Suspense } from "react";
import { NavList } from "@/components/layout/nav-list";
import { SideNav } from "@/components/layout/side-nav";
import { UserMenu, UserMenuSkeleton } from "@/components/layout/user-menu";
import { Logo } from "@/components/ui/logo";

/**
 * ログイン後の共通レイアウト。
 * ナビゲーション等は静的シェルとして事前レンダリングし、
 * セッションに依存する部分（ユーザーメニュー・各ページの中身）だけを Suspense でストリーミングする。
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-col">
      <a
        href="#main"
        className="no-print sr-only z-50 rounded-md bg-brand px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        本文へスキップ
      </a>
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo href="/home" />
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </div>
        <nav aria-label="メインメニュー" className="play-focus-hide overflow-x-auto border-t border-slate-100 px-2 py-2 lg:hidden">
          <Suspense fallback={<NavList pathname={null} orientation="horizontal" />}>
            <SideNav orientation="horizontal" />
          </Suspense>
        </nav>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-8 px-4 sm:px-6">
        <aside className="no-print play-focus-hide hidden w-56 shrink-0 py-6 lg:block">
          <nav aria-label="メインメニュー" className="sticky top-22">
            <Suspense fallback={<NavList pathname={null} orientation="vertical" />}>
              <SideNav />
            </Suspense>
          </nav>
        </aside>
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 py-6 outline-none sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

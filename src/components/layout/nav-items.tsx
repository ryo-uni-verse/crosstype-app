import type { ReactNode } from "react";

export type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
};

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"
    strokeLinejoin="round" className="size-5 shrink-0" aria-hidden>
    <path d={d} />
  </svg>
);

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/home", label: "ホーム", icon: <Icon d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /> },
  { href: "/play", label: "プレイ", icon: <Icon d="M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M7 14h10" /> },
  { href: "/test", label: "評価テスト", icon: <Icon d="M9 3h6l1 2h3v16H5V5h3zM9 12l2 2 4-4" /> },
  { href: "/dashboard", label: "分析ダッシュボード", icon: <Icon d="M4 20V10M10 20V4M16 20v-7M22 20H2" /> },
  { href: "/ranking", label: "ランキング", icon: <Icon d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 6h3a3 3 0 0 1-3 4M7 6H4a3 3 0 0 0 3 4" /> },
  { href: "/sets", label: "問題集", icon: <Icon d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7" /> },
  { href: "/classes", label: "クラス", icon: <Icon d="M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 19v-1a3 3 0 0 0-2-2.8M4 19v-1a3 3 0 0 1 2-2.8" /> },
  { href: "/profile", label: "プロフィール", icon: <Icon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0" /> },
];

export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

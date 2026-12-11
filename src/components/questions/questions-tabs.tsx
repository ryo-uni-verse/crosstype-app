import Link from "next/link";
import { cn } from "@/components/ui/cn";

const TABS = [
  { href: "/questions", label: "網羅状況" },
  { href: "/questions/review", label: "確認" },
  { href: "/questions/import", label: "CSV 取り込み" },
] as const;

/** 問題管理のタブ（今いるページを強調） */
export function QuestionsTabs({ current }: { current: (typeof TABS)[number]["href"] }) {
  return (
    <nav aria-label="問題管理" className="mb-6 flex gap-1 border-b border-slate-200">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === current ? "page" : undefined}
          className={cn(
            "-mb-px border-b-2 px-4 py-2 text-sm font-semibold",
            t.href === current ? "border-brand text-brand" : "border-transparent text-slate-600 hover:text-slate-900",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

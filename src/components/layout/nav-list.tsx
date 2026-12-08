import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { NAV_ITEMS, isActive } from "./nav-items";

/** サイドナビ本体。pathname が null のときは強調なし（Suspense のフォールバック用） */
export function NavList({ pathname, orientation }: { pathname: string | null; orientation: "vertical" | "horizontal" }) {
  const vertical = orientation === "vertical";
  return (
    <ul className={vertical ? "space-y-1" : "flex gap-1"}>
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg text-sm font-medium transition-colors",
                vertical ? "px-3 py-2" : "whitespace-nowrap px-3 py-1.5",
                active
                  ? "bg-brand-soft text-brand"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              )}
            >
              {vertical && item.icon}
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

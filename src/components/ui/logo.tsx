import Link from "next/link";

/** ロゴ: キーキャップ風のマーク + 文字 */
export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-bold text-slate-900">
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-lg border-b-4 border-brand-strong bg-brand font-mono text-sm text-white"
      >
        Ct
      </span>
      <span className="text-lg tracking-tight">
        Cross<span className="text-brand">Type</span>
      </span>
    </Link>
  );
}

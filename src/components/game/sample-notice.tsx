import Link from "next/link";

/**
 * 範囲の問題から 1 回分を選んで出していることの案内と、選び直すリンク（Step 3-0）。
 * 選び直しは URL の s=（選び直しの番号）を変えて、サーバーで新しく選ぶ。
 */
export function SampleNotice({ total, count, reshuffleHref }: { total: string; count: number; reshuffleHref: string }) {
  return (
    <p className="play-focus-hide flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600" data-testid="sample-notice">
      <span>
        この範囲の {total}から、まだ覚えていない問題を優先して {count} 問を選んで出題します。
      </span>
      <Link
        href={reshuffleHref}
        replace
        scroll={false}
        prefetch={false}
        className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 font-semibold text-slate-700 hover:bg-slate-50"
      >
        別の問題を選ぶ
      </Link>
    </p>
  );
}

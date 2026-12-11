import { deleteRange, playSavedRange } from "@/app/(app)/play/range-actions";
import { buttonClass } from "@/components/ui/button";
import type { SavedRange } from "@/lib/data/curriculum-play";

/** 「前回の範囲で続ける」と、名前を付けて保存した範囲 */
export function SavedRanges({ last, saved, showCourse = true }: { last: SavedRange | null; saved: SavedRange[]; showCourse?: boolean }) {
  if (!last && saved.length === 0) return null;
  const label = (r: SavedRange) => (showCourse ? r.label : r.unitNames.length === 1 ? r.unitNames[0] : `${r.unitNames[0]} ほか ${r.unitNames.length - 1} 単元`);
  return (
    <section aria-labelledby="ranges-heading" className="space-y-2">
      <h2 id="ranges-heading" className="text-sm font-bold text-slate-700">
        練習する範囲
      </h2>
      <ul className="flex flex-wrap gap-2">
        {last && (
          <li>
            <form action={playSavedRange}>
              {last.unitIds.map((id) => (
                <input key={id} type="hidden" name="unit" value={id} />
              ))}
              <button type="submit" className={buttonClass("primary", "md")} data-testid="continue-last-range">
                前回の範囲で続ける
                <span className="max-w-64 truncate text-xs font-normal opacity-90">{label(last)}</span>
              </button>
            </form>
          </li>
        )}
        {saved.map((r) => (
          <li key={r.id} className="flex items-center rounded-lg border border-slate-300 bg-white">
            <form action={playSavedRange}>
              {r.unitIds.map((id) => (
                <input key={id} type="hidden" name="unit" value={id} />
              ))}
              <button type="submit" className="flex h-10 items-center gap-2 px-3 text-sm hover:bg-slate-50" title={r.unitNames.join("・")}>
                <span className="font-semibold text-slate-900">{r.name}</span>
                <span className="max-w-48 truncate text-xs text-slate-500">{label(r)}</span>
              </button>
            </form>
            <form action={deleteRange}>
              <input type="hidden" name="id" value={r.id} />
              <button
                type="submit"
                className="flex h-10 items-center border-l border-slate-200 px-2 text-slate-400 hover:bg-slate-50 hover:text-danger"
                aria-label={`保存した範囲「${r.name}」を削除`}
              >
                ×
              </button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

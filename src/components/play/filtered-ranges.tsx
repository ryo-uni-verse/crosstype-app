"use client";

import type { SavedRange } from "@/lib/data/curriculum-play";
import { SavedRanges } from "./saved-ranges";
import { useSelectedSubject } from "./subject-filter";

/** 「練習する範囲」を、選んだ教科で絞り込んで出す（教科混合の範囲は「すべて」のときだけ） */
export function FilteredRanges({ last, saved }: { last: SavedRange | null; saved: SavedRange[] }) {
  const selected = useSelectedSubject();
  const fits = (r: SavedRange) => !selected || r.subject === selected;
  return <SavedRanges last={last && fits(last) ? last : null} saved={saved.filter(fits)} />;
}

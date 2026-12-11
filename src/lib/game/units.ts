import { splitUnit } from "./srs";

export type UnitOption = { unit: string; label: string; count: number };

/**
 * 問題集に含まれる単元の一覧（出てくる順）。
 * 科目が 1 つだけなら単元名だけ、複数あれば「科目 › 単元」と表示する
 */
export function listUnits(questions: ReadonlyArray<{ unit?: string | null }>): UnitOption[] {
  const counts = new Map<string, number>();
  for (const q of questions) {
    if (!q.unit) continue;
    counts.set(q.unit, (counts.get(q.unit) ?? 0) + 1);
  }
  const parts = [...counts.keys()].map((u) => ({ unit: u, split: splitUnit(u)! }));
  const courses = new Set(parts.map((p) => p.split.course));
  return parts.map(({ unit, split }) => ({
    unit,
    label: courses.size > 1 && split.course ? `${split.course} › ${split.name}` : split.name,
    count: counts.get(unit)!,
  }));
}

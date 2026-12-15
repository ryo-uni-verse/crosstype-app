/**
 * 「教科 › 科目 › 単元」の画面で使う、単元ごとの学習の進み具合（純粋関数。テストできるようにここに置く）
 *   卒業済み（定着済み） = 間隔反復の段階 5（復習日にヒントなし・ミスなしで 2 回続けて答えた用語）
 *   未学習 = まだ 1 度も解いていない用語
 */

/** total・learning・mastered・due は説明文を除いた数。説明文（写し打ち）は定着の対象外なので explain に別に数える */
export type UnitCounts = { total: number; learning: number; mastered: number; due: number; explain: number };
export type UnitProgressRow = { courseId: string; unitId: string } & UnitCounts;

export type ProgressUnit = { id: string; name: string; parentId: string | null };
export type ProgressCourse = { id: string; name: string; units: ProgressUnit[] };

export type UnitNode = { id: string; name: string; counts: UnitCounts; children: UnitNode[] };
export type CourseProgress = { id: string; name: string; counts: UnitCounts; units: UnitNode[] };

export const EMPTY_COUNTS: UnitCounts = { total: 0, learning: 0, mastered: 0, due: 0, explain: 0 };

export function addCounts(a: UnitCounts, b: UnitCounts): UnitCounts {
  return {
    total: a.total + b.total,
    learning: a.learning + b.learning,
    mastered: a.mastered + b.mastered,
    due: a.due + b.due,
    explain: a.explain + b.explain,
  };
}

/** 出題できる問題の数（説明文を含む） */
export const questionTotal = (c: UnitCounts) => c.total + c.explain;

/** 未学習の数 */
export const unlearned = (c: UnitCounts) => Math.max(0, c.total - c.learning - c.mastered);

/** 卒業済み（定着済み）の割合（0〜100 の整数。問題がなければ 0） */
export const masteredPercent = (c: UnitCounts) => (c.total === 0 ? 0 : Math.floor((c.mastered / c.total) * 100));

/**
 * 科目の単元を、親子の木にして数を集計する（親の単元には子の単元の数も足す）。
 * 問題が 1 問もない単元は省く。
 */
export function buildCourseProgress(course: ProgressCourse, rows: ReadonlyArray<UnitProgressRow>): CourseProgress {
  const own = new Map<string, UnitCounts>();
  for (const r of rows) {
    if (r.courseId !== course.id) continue;
    own.set(r.unitId, addCounts(own.get(r.unitId) ?? EMPTY_COUNTS, r));
  }
  const build = (parentId: string | null): UnitNode[] =>
    course.units
      .filter((u) => u.parentId === parentId)
      .map((u) => {
        const children = build(u.id);
        const counts = children.reduce((acc, ch) => addCounts(acc, ch.counts), own.get(u.id) ?? EMPTY_COUNTS);
        return { id: u.id, name: u.name, counts, children };
      })
      .filter((n) => questionTotal(n.counts) > 0);
  const units = build(null);
  return {
    id: course.id,
    name: course.name,
    counts: units.reduce((acc, u) => addCounts(acc, u.counts), EMPTY_COUNTS),
    units,
  };
}

/** 選んだ単元に、その下の単元を足す（親の単元を選んだら子の単元の問題も出す）。マスタにない ID は捨てる */
export function expandUnitIds(units: ReadonlyArray<ProgressUnit>, ids: Iterable<string>): string[] {
  const known = new Set(units.map((u) => u.id));
  const out = new Set<string>();
  const add = (id: string) => {
    if (!known.has(id) || out.has(id)) return;
    out.add(id);
    for (const u of units) if (u.parentId === id) add(u.id);
  };
  for (const id of ids) add(id);
  return [...out];
}

/** URL の units=a,b,c を読む（形のおかしい ID は捨て、最大 60 個） */
export function parseUnitParam(raw: string | string[] | undefined): string[] {
  const text = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
  const ids = text
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[a-z0-9][a-z0-9.-]{0,79}$/.test(s));
  return [...new Set(ids)].slice(0, 60);
}

/** 練習する範囲の表示名（「化学基礎：物質の構成 ほか 2 単元」） */
export function rangeLabel(courseName: string | null, unitNames: ReadonlyArray<string>): string {
  if (unitNames.length === 0) return courseName ?? "範囲";
  const head = courseName ? `${courseName}：${unitNames[0]}` : unitNames[0];
  return unitNames.length === 1 ? head : `${head} ほか ${unitNames.length - 1} 単元`;
}

/** 範囲の URL */
export const rangeHref = (unitIds: ReadonlyArray<string>) => `/play/range?units=${unitIds.join(",")}`;

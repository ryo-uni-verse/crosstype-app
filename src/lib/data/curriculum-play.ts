import "server-only";

import { requireUser } from "@/lib/auth/dal";
import { getCurriculum, type CurriculumCourse } from "@/lib/data/official-questions";
import {
  expandUnitIds,
  rangeHref,
  rangeLabel,
  type UnitProgressRow,
} from "@/lib/game/curriculum-progress";
import type { GameQuestion } from "@/lib/game/session";
import type { SubjectCode } from "@/lib/subjects";
import { createClient } from "@/lib/supabase/server";

/** 1 回の範囲練習で読み込む問題の上限（それより多い範囲は先頭から） */
export const RANGE_QUESTION_LIMIT = 1000;

/** 単元ごとの自分の進み具合（公開中の公式問題だけを数える） */
export async function getUnitProgress(courseIds?: string[]): Promise<UnitProgressRow[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_unit_progress", courseIds ? { p_course_ids: courseIds } : {});
  if (error) throw new Error(`単元の進み具合の取得に失敗しました: ${error.message}`);
  return data.map((r) => ({
    courseId: r.course_id,
    unitId: r.unit_id,
    total: Number(r.total),
    learning: Number(r.learning),
    mastered: Number(r.mastered),
    due: Number(r.due_today),
    explain: Number(r.explain),
  }));
}

export async function getCourse(courseId: string): Promise<CurriculumCourse | null> {
  return (await getCurriculum()).find((c) => c.id === courseId) ?? null;
}

export type RangeMeta = {
  /** 選んだ単元（URL に書く ID。子の単元は含めない） */
  unitIds: string[];
  /** 選んだ単元が 1 つの科目に収まっていればその科目 */
  course: CurriculumCourse | null;
  subject: SubjectCode | null;
  unitNames: string[];
  label: string;
  href: string;
};

/** 単元 ID の並びから、表示に使う情報を作る（マスタにない ID は捨てる。1 つも残らなければ null） */
export async function describeRange(unitIds: string[]): Promise<RangeMeta | null> {
  const curriculum = await getCurriculum();
  const found = unitIds.flatMap((id) => {
    for (const c of curriculum) {
      const u = c.units.find((x) => x.id === id);
      if (u) return [{ course: c, unit: u }];
    }
    return [];
  });
  if (found.length === 0) return null;
  const courses = [...new Set(found.map((f) => f.course))];
  const subjects = new Set(courses.map((c) => c.subject));
  const course = courses.length === 1 ? courses[0] : null;
  // 科目の単元の並びどおりに並べる
  const order = new Map(curriculum.flatMap((c) => c.units.map((u, i) => [u.id, c.id + String(i).padStart(4, "0")] as const)));
  found.sort((a, b) => (order.get(a.unit.id)! < order.get(b.unit.id)! ? -1 : 1));
  const ids = found.map((f) => f.unit.id);
  const unitNames = found.map((f) => (course ? f.unit.name : `${f.course.name} ${f.unit.name}`));
  return {
    unitIds: ids,
    course,
    subject: subjects.size === 1 ? courses[0].subject : null,
    unitNames,
    label: rangeLabel(course?.name ?? null, unitNames),
    href: rangeHref(ids),
  };
}

/** 範囲の問題（公開中の公式問題。評価テスト用プールは除く。科目・単元の並び順） */
export async function getRangeQuestions(range: RangeMeta): Promise<GameQuestion[]> {
  await requireUser();
  const curriculum = await getCurriculum();
  const allUnits = curriculum.flatMap((c) => c.units);
  const ids = expandUnitIds(allUnits, range.unitIds);
  if (ids.length === 0) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("questions")
    .select(
      "id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, kind, extra, unit_id, sort_order, question_sets!inner(is_official, is_official_test_pool)",
    )
    .in("unit_id", ids)
    .eq("status", "published")
    .eq("question_sets.is_official", true)
    .eq("question_sets.is_official_test_pool", false)
    .order("sort_order")
    .limit(RANGE_QUESTION_LIMIT);
  if (error) throw new Error(`問題の取得に失敗しました: ${error.message}`);

  const order = new Map(allUnits.map((u, i) => [u.id, i]));
  return [...data]
    .sort((a, b) => (order.get(a.unit_id!) ?? 0) - (order.get(b.unit_id!) ?? 0) || a.sort_order - b.sort_order)
    .map((q) => ({
      id: q.id,
      displayText: q.display_text,
      readingKana: q.reading_kana,
      promptHint: q.prompt_hint,
      explanation: q.explanation,
      inputType: q.input_type,
      difficulty: q.difficulty,
      unit: q.unit,
      kind: q.kind,
      extra: q.extra,
    }));
}

export type SavedRange = RangeMeta & { id: string; name: string | null; usedAt: string };

/** 自分の範囲（前回の範囲と、名前を付けて保存した範囲） */
export async function listPracticeRanges(): Promise<{ last: SavedRange | null; saved: SavedRange[] }> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("practice_ranges")
    .select("id, name, unit_ids, used_at")
    .eq("user_id", user.id)
    .order("used_at", { ascending: false });
  if (error) throw new Error(`保存した範囲の取得に失敗しました: ${error.message}`);
  const rows = await Promise.all(
    data.map(async (r) => {
      const meta = await describeRange(r.unit_ids);
      return meta ? { ...meta, id: r.id, name: r.name, usedAt: r.used_at } : null;
    }),
  );
  const ranges = rows.filter((r) => r !== null);
  return { last: ranges.find((r) => r.name === null) ?? null, saved: ranges.filter((r) => r.name !== null) };
}

export type ContinueTarget = { href: string; label: string; subject: SubjectCode | null; kind: "range" | "set"; at: string };

/** ホームの「続きから」：前回の範囲と、最後にプレイした問題集のうち新しいほう */
export async function getContinueTarget(): Promise<ContinueTarget | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const [{ last }, play] = await Promise.all([
    listPracticeRanges(),
    supabase
      .from("play_sessions")
      .select("created_at, question_set_id, question_sets!inner(id, title, subject, is_official_test_pool)")
      .eq("user_id", user.id)
      .eq("question_sets.is_official_test_pool", false)
      .not("question_set_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const set = play.data?.question_sets ?? null;
  const fromSet: ContinueTarget | null =
    set && play.data
      ? { href: `/play/practice?set=${set.id}`, label: set.title, subject: set.subject, kind: "set", at: play.data.created_at }
      : null;
  const fromRange: ContinueTarget | null = last
    ? { href: last.href, label: last.label, subject: last.subject, kind: "range", at: last.usedAt }
    : null;
  if (!fromSet) return fromRange;
  if (!fromRange) return fromSet;
  return fromRange.at >= fromSet.at ? fromRange : fromSet;
}

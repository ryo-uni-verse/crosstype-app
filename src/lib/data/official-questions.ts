import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { requireStaff, type CurrentUser } from "@/lib/auth/dal";
import type { CourseUnits, ExistingQuestion } from "@/lib/questions/official-csv";
import type { QuestionKind, QuestionOrigin, QuestionStatus } from "@/lib/questions/kinds";
import { SUBJECTS, type SubjectCode } from "@/lib/subjects";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { fetchAllPages } from "@/lib/supabase/paging";
import { createClient } from "@/lib/supabase/server";

export type CurriculumUnit = { id: string; name: string; parentId: string | null; sortOrder: number };
export type CurriculumCourse = { id: string; subject: SubjectCode; name: string; units: CurriculumUnit[] };

/** 科目・単元マスタのキャッシュの目印。seed で科目・単元を変えたら管理画面の「公開データのキャッシュを更新」で作り直す */
export const CURRICULUM_TAG = "public-curriculum";

type CurriculumClient = Awaited<ReturnType<typeof createClient>>;

async function queryCurriculum(supabase: CurriculumClient): Promise<CurriculumCourse[]> {
  const [courses, units] = await Promise.all([
    supabase.from("courses").select("id, subject, name, sort_order").eq("is_active", true).order("sort_order"),
    supabase.from("units").select("id, course_id, parent_id, name, sort_order").eq("is_active", true).order("sort_order"),
  ]);
  if (courses.error || units.error) throw new Error("科目・単元の取得に失敗しました");
  return courses.data.map((c) => ({
    id: c.id,
    subject: c.subject,
    name: c.name,
    units: units.data
      .filter((u) => u.course_id === c.id)
      .map((u) => ({ id: u.id, name: u.name, parentId: u.parent_id, sortOrder: u.sort_order })),
  }));
}

/**
 * 科目・単元マスタ（Phase 8-A-2 からサーバーにキャッシュ）。全員共通で、読むのは有効な科目・単元の名前と並びだけ。
 * キャッシュの中では Cookie を読めないため、未ログインの権限で読む（8-A-3 で anon に名前と並びだけを許可）。
 * 最大 1 時間で入れ替わる。
 */
async function cachedCurriculum(): Promise<CurriculumCourse[]> {
  "use cache";
  cacheTag(CURRICULUM_TAG);
  cacheLife({ stale: 300, revalidate: 1800, expire: 3600 });
  // 8-A-3 の migration（anon の読み取り許可）を流す前は、権限エラーか 0 件になる。そのときはサーバー専用の鍵で読む
  const curriculum = await queryCurriculum(createPublicClient() as unknown as CurriculumClient).catch((e: unknown) => {
    if (isAdminConfigured()) return [];
    throw e;
  });
  if (curriculum.length === 0 && isAdminConfigured()) {
    return queryCurriculum(createAdminClient() as unknown as CurriculumClient);
  }
  return curriculum;
}

/** 科目・単元のマスタ（有効なものだけ。科目・単元の並び順どおり） */
export const getCurriculum = cache(async (): Promise<CurriculumCourse[]> => {
  // ビルド時の事前レンダリングでは DB に触れない（ビルド環境から DB に届くとは限らず、古い内容が画面の骨組みに残るため）。
  // Cookie を読むとリクエスト時の描画に回る。リンクの先読みではセッションを読めるので、先読みには引き続き含まれる
  await cookies();
  return cachedCurriculum();
});

export const toCourseUnits = (c: CurriculumCourse): CourseUnits => ({
  courseId: c.id,
  courseName: c.name,
  units: c.units.map((u) => ({ id: u.id, name: u.name })),
});

/** 自分が担当する教科（管理者はすべて） */
export const getEditorSubjects = cache(async (user: CurrentUser): Promise<SubjectCode[]> => {
  if (user.role === "admin") return SUBJECTS.map((s) => s.code);
  if (user.role !== "teacher") return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("subject_editors").select("subject").eq("user_id", user.id);
  if (error) throw new Error("担当教科の取得に失敗しました");
  return SUBJECTS.map((s) => s.code).filter((c) => data.some((d) => d.subject === c));
});

/** 教員・管理者と、その担当教科（管理画面用） */
export async function getSubjectEditorMap(): Promise<Map<string, SubjectCode[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("subject_editors").select("user_id, subject");
  if (error) throw new Error("担当教科の取得に失敗しました");
  const map = new Map<string, SubjectCode[]>();
  for (const d of data) map.set(d.user_id, [...(map.get(d.user_id) ?? []), d.subject]);
  return map;
}

export type CoverageCounts = {
  draft: number;
  review: number;
  published: number;
  /** 公開中だが、まだ教科担当が確認していない（7-A より前からある問題など） */
  unreviewed: number;
  suspended: number;
};
export type CoverageRow = { courseId: string | null; unitId: string | null } & CoverageCounts;

export async function getCoverage(): Promise<CoverageRow[]> {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_question_coverage");
  if (error) throw new Error(`網羅状況の取得に失敗しました: ${error.message}`);
  return data.map((r) => ({
    courseId: r.course_id,
    unitId: r.unit_id,
    draft: Number(r.draft),
    review: Number(r.review),
    published: Number(r.published),
    unreviewed: Number(r.published_unreviewed),
    suspended: Number(r.suspended),
  }));
}

const QUESTION_COLUMNS =
  "id, key, course_id, unit_id, unit, kind, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, origin, source, extra, status, review_note, reviewed_at, updated_at, question_sets!inner(subject, is_official, is_official_test_pool)";

export type ReviewItem = ExistingQuestion & {
  unit: string | null;
  subject: SubjectCode;
  reviewNote: string | null;
  updatedAt: string;
};

/**
 * 確認の一覧: 確認待ち（review）と、公開中だが未確認の問題（7-A より前からある問題など）。
 * 担当教科の公式問題だけ（RLS で、担当外の確認待ちは見えない）
 */
export async function listReviewItems(opts: {
  subjects: readonly SubjectCode[];
  courseId?: string | null;
  /** 単元で絞る（大単元を選んだときは小単元も含めて渡す。Step 3-0） */
  unitIds?: readonly string[] | null;
  /** 作り手で絞る（AI 下書きだけ、など。Step 3-0） */
  origin?: QuestionOrigin | null;
  scope: "review" | "unreviewed" | "draft";
  limit?: number;
}): Promise<{ items: ReviewItem[]; total: number }> {
  if (opts.subjects.length === 0) return { items: [], total: 0 };
  const supabase = await createClient();
  let q = supabase
    .from("questions")
    .select(QUESTION_COLUMNS, { count: "exact" })
    .eq("question_sets.is_official", true)
    .eq("question_sets.is_official_test_pool", false)
    .in("question_sets.subject", [...opts.subjects]);
  if (opts.scope === "review") q = q.eq("status", "review");
  else if (opts.scope === "draft") q = q.eq("status", "draft");
  else q = q.eq("status", "published").is("reviewed_by", null);
  if (opts.courseId) q = q.eq("course_id", opts.courseId);
  if (opts.unitIds?.length) q = q.in("unit_id", [...opts.unitIds]);
  if (opts.origin) q = q.eq("origin", opts.origin);
  const { data, error, count } = await q
    .order("course_id", { ascending: true, nullsFirst: false })
    .order("unit_id", { ascending: true, nullsFirst: false })
    .order("sort_order")
    .limit(opts.limit ?? 200);
  if (error) throw new Error(`確認待ちの問題の取得に失敗しました: ${error.message}`);
  return {
    total: count ?? data.length,
    items: data.map((r) => ({
      id: r.id,
      key: r.key,
      course_id: r.course_id,
      unit_id: r.unit_id,
      unit: r.unit,
      kind: r.kind as QuestionKind,
      display_text: r.display_text,
      reading_kana: r.reading_kana,
      prompt_hint: r.prompt_hint,
      explanation: r.explanation,
      input_type: r.input_type,
      difficulty: r.difficulty,
      origin: r.origin as QuestionOrigin,
      source: r.source,
      extra: r.extra,
      status: r.status as QuestionStatus,
      subject: r.question_sets.subject,
      reviewNote: r.review_note,
      updatedAt: r.updated_at,
    })),
  };
}

type Row = Omit<ExistingQuestion, "course_name"> & {
  question_sets: { subject: SubjectCode; is_official: boolean; is_official_test_pool: boolean };
};
const EXISTING_COLUMNS =
  "id, key, course_id, unit_id, kind, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, origin, source, extra, status, question_sets!inner(subject, is_official, is_official_test_pool)";

const stripSet = (r: Row): ExistingQuestion => {
  const q: Partial<Row> = { ...r };
  delete q.question_sets;
  return q as ExistingQuestion;
};

const chunks = <T,>(xs: readonly T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

/** 科目の公式問題（書き出し・停止の候補） */
export async function listCourseQuestions(courseId: string): Promise<ExistingQuestion[]> {
  const supabase = await createClient();
  // 1 科目が 1,000 問を超えても途中で切れないよう、続きを読む（Step 3-0）。
  // 切れると CSV の書き出しが欠け、取り込みで「CSV にない問題」の判定も誤る
  const rows = await fetchAllPages((from, to) =>
    supabase
      .from("questions")
      .select(EXISTING_COLUMNS)
      .eq("course_id", courseId)
      .eq("question_sets.is_official", true)
      .eq("question_sets.is_official_test_pool", false)
      .order("unit_id")
      .order("sort_order")
      .order("id")
      .range(from, to),
  ).catch((e: unknown) => {
    throw new Error(`問題の取得に失敗しました: ${e instanceof Error ? e.message : String(e)}`);
  });
  return (rows as unknown as Row[]).map(stripSet);
}

/** CSV のキー・表示に当たる既存の問題（差分・重複の確認用。見える範囲だけ） */
export async function findExistingForImport(
  keys: readonly string[],
  displays: readonly string[],
  subject: SubjectCode,
  courseNames: ReadonlyMap<string, string>,
): Promise<{
  byKey: Map<string, ExistingQuestion & { official: boolean; subjectOk: boolean }>;
  sameDisplay: ExistingQuestion[];
}> {
  const supabase = await createClient();
  const byKey = new Map<string, ExistingQuestion & { official: boolean; subjectOk: boolean }>();
  const sameDisplay: ExistingQuestion[] = [];
  const withName = (q: ExistingQuestion) => ({ ...q, course_name: q.course_id ? (courseNames.get(q.course_id) ?? null) : null });

  for (const part of chunks(keys, 150)) {
    // 見えない問題（ほかの先生の非公開の問題集）は RLS で返らないが、key の衝突は反映時に DB が拒否する
    const { data, error } = await supabase.from("questions").select(EXISTING_COLUMNS).in("key", [...part]);
    if (error) throw new Error(`問題の取得に失敗しました: ${error.message}`);
    for (const r of data as unknown as Row[]) {
      const { question_sets: s, ...q } = r;
      byKey.set(q.key!, {
        ...withName(q),
        official: s.is_official && !s.is_official_test_pool,
        subjectOk: s.subject === subject,
      });
    }
  }
  for (const part of chunks(displays, 100)) {
    // 同じ表示の問題が多い（穴埋めの "to" など）と 1,000 行を超えうるので、続きを読む
    const data = await fetchAllPages((from, to) =>
      supabase
        .from("questions")
        .select(EXISTING_COLUMNS)
        .in("display_text", [...part])
        .eq("question_sets.is_official", true)
        .eq("question_sets.is_official_test_pool", false)
        .eq("question_sets.subject", subject)
        .order("id")
        .range(from, to),
    ).catch((e: unknown) => {
      throw new Error(`問題の取得に失敗しました: ${e instanceof Error ? e.message : String(e)}`);
    });
    for (const r of data as unknown as Row[]) sameDisplay.push(withName(stripSet(r)));
  }
  return { byKey, sameDisplay };
}

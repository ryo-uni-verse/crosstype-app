import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { GameQuestion } from "@/lib/game/session";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { fetchAllPages } from "@/lib/supabase/paging";
import { createClient } from "@/lib/supabase/server";

/**
 * 公開中の公式問題のキャッシュ（Phase 8-A-2）。
 * 同じ単元の問題はクラス全員で同じなので、サーバーに単元ごとに保存して DB への問い合わせを減らす。
 *   - 問題管理での公開・差し戻し・停止・CSV 取り込み・問題集の保存/削除で、すぐ作り直す（updateTag / revalidateTag）
 *   - seed.sql を直接流したときは、管理画面の「公開データのキャッシュを更新」で作り直す。押さなくても最大 1 時間で入れ替わる
 * キャッシュの中では Cookie を読めないため、サーバー専用の鍵で読む（RLS を通らない）。
 * 読むのは「公開中・公式・評価テスト用でない」問題だけに絞っており、呼び出し側でログインを確かめてから使う。
 */
export const QUESTIONS_TAG = "public-questions";

/** 問題の行（出題に使う項目だけ） */
const COLUMNS =
  "id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, kind, extra, unit_id, sort_order, question_sets!inner(is_official, is_official_test_pool)";

type Row = {
  id: string;
  display_text: string;
  reading_kana: string | null;
  prompt_hint: string | null;
  explanation: string | null;
  input_type: GameQuestion["inputType"];
  difficulty: number;
  unit: string | null;
  kind: NonNullable<GameQuestion["kind"]>;
  extra: unknown;
  sort_order: number;
};

const toQuestion = (q: Row): GameQuestion => ({
  id: q.id,
  displayText: q.display_text,
  readingKana: q.reading_kana,
  promptHint: q.prompt_hint,
  explanation: q.explanation,
  inputType: q.input_type,
  difficulty: q.difficulty,
  unit: q.unit,
  kind: q.kind,
  // 追加情報のない問題（大半）は送らない
  extra: q.extra && typeof q.extra === "object" && Object.keys(q.extra).length > 0 ? q.extra : undefined,
});

async function queryUnit(client: ReturnType<typeof createAdminClient>, unitId: string): Promise<GameQuestion[]> {
  // 1 単元が 1,000 問を超えても途中で切れないよう、続きを読む（Step 3-0）
  const rows = await fetchAllPages((from, to) =>
    client
      .from("questions")
      .select(COLUMNS)
      .eq("unit_id", unitId)
      .eq("status", "published")
      .eq("question_sets.is_official", true)
      .eq("question_sets.is_official_test_pool", false)
      .order("sort_order")
      .order("id")
      .range(from, to),
  ).catch((e: unknown) => {
    throw new Error(`問題の取得に失敗しました: ${e instanceof Error ? e.message : String(e)}`);
  });
  return (rows as unknown as Row[]).map(toQuestion);
}

/** 単元の公開中の公式問題（キャッシュ）。呼ぶ前にログインを確かめること */
async function cachedUnitQuestions(unitId: string): Promise<GameQuestion[]> {
  "use cache";
  cacheTag(QUESTIONS_TAG);
  // 公開の反映は最大 1 時間（30 分たつと裏で作り直し、1 時間で必ず入れ替わる）
  cacheLife({ stale: 300, revalidate: 1800, expire: 3600 });
  return queryUnit(createAdminClient(), unitId);
}

export async function getPublishedUnitQuestions(unitId: string): Promise<GameQuestion[]> {
  if (isAdminConfigured()) return cachedUnitQuestions(unitId);
  // 秘密鍵がない環境（開発の一部）では、利用者の権限で毎回読む
  return queryUnit((await createClient()) as unknown as ReturnType<typeof createAdminClient>, unitId);
}

export type UnitQuestionTotal = { courseId: string; unitId: string; total: number; explain: number };

async function queryUnitTotals(
  client: ReturnType<typeof createAdminClient>,
  courseIds: string[] | null,
): Promise<UnitQuestionTotal[] | null> {
  const { data, error } = await client.rpc("get_unit_question_totals", courseIds ? { p_course_ids: courseIds } : {});
  // PGRST202: 関数がない（8-A-3 の migration をまだ流していない）。null を返し、呼び出し側が旧関数に切り替える
  if (error?.code === "PGRST202") return null;
  if (error) throw new Error(`単元の問題数の取得に失敗しました: ${error.message}`);
  return data.map((r) => ({ courseId: r.course_id, unitId: r.unit_id, total: Number(r.total), explain: Number(r.explain) }));
}

/** 単元ごとの公開中の問題数（Phase 8-A-3。全員共通なのでキャッシュ。問題の公開・停止で作り直す） */
async function cachedUnitTotals(courseIds: string[] | null): Promise<UnitQuestionTotal[] | null> {
  "use cache";
  cacheTag(QUESTIONS_TAG);
  cacheLife({ stale: 300, revalidate: 1800, expire: 3600 });
  return queryUnitTotals(createAdminClient(), courseIds);
}

/** null: DB に関数がまだない（migration 前） */
export async function getUnitQuestionTotals(courseIds: string[] | null): Promise<UnitQuestionTotal[] | null> {
  if (isAdminConfigured()) return cachedUnitTotals(courseIds);
  return queryUnitTotals((await createClient()) as unknown as ReturnType<typeof createAdminClient>, courseIds);
}

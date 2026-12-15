import "server-only";

import { cacheLife } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * 自分の記憶の段階を、問題の並びに合わせた短い文字列（1 問 1 文字 "0"〜"5"）で返す（8-B-2）。
 * 学習形式で答えを隠す度合いに使う。300 問でも約 300 バイトで、問題データ（全員共通のキャッシュ）とは別に送る。
 * "use cache: private" はこの利用者のブラウザの中だけで結果を持つので、範囲の画面の先読みはそのまま効く。
 * DB の更新（8-B-2 の migration）がまだのとき・読めないときは空文字（= 全部見せる）。
 */
export async function getMyStages(questionIds: readonly string[]): Promise<string> {
  if (questionIds.length === 0) return "";
  return cachedStages([...questionIds]);
}

async function cachedStages(questionIds: string[]): Promise<string> {
  "use cache: private";
  cacheLife({ stale: 60, revalidate: 120, expire: 300 });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_srs_stages", { p_ids: questionIds });
  if (error || typeof data !== "string") return "";
  return data;
}

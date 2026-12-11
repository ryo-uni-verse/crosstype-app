import { type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/dal";
import { exportCsv, exportJson } from "@/lib/sets/io";
import { createClient } from "@/lib/supabase/server";

/**
 * 問題集のエクスポート（RLS で見える問題集。評価テスト用プールは教員だけ）。
 *   /sets/<id>/export?format=csv|json
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/sets/[setId]/export">) {
  const user = await getCurrentUser();
  if (!user) return new Response("ログインしてください。", { status: 401 });
  const { setId } = await ctx.params;
  const format = request.nextUrl.searchParams.get("format") === "json" ? "json" : "csv";
  if (!/^[0-9a-f-]{36}$/i.test(setId)) return new Response("見つかりません。", { status: 404 });

  const supabase = await createClient();
  const { data } = await supabase
    .from("question_sets")
    .select("title, subject, description, questions(display_text, reading_kana, input_type, prompt_hint, explanation, difficulty, unit, sort_order)")
    .eq("id", setId)
    .maybeSingle();
  if (!data) return new Response("見つかりません。", { status: 404 });

  const questions = [...data.questions].sort((a, b) => a.sort_order - b.sort_order);
  const body = format === "json" ? exportJson(data, questions) : exportCsv(questions);
  return new Response(body, {
    headers: {
      "Content-Type": format === "json" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crosstype-set-${setId.slice(0, 8)}.${format}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

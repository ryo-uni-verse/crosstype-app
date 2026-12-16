import { getCurrentUser } from "@/lib/auth/dal";
import { parsePeriod, periodSummaryCsv, todayJst } from "@/lib/analytics/period-summary";
import { getClassPeriodSummary } from "@/lib/data/period-summary";

/** 期間の集計 CSV（担任のみ）。 /classes/<id>/summary/export?from=YYYY-MM-DD&to=YYYY-MM-DD */
export async function GET(request: Request, ctx: RouteContext<"/classes/[classId]/summary/export">) {
  const user = await getCurrentUser();
  if (!user) return new Response("ログインしてください。", { status: 401 });
  const { classId } = await ctx.params;
  const url = new URL(request.url);
  const parsed = parsePeriod({ from: url.searchParams.get("from") ?? "", to: url.searchParams.get("to") ?? "" }, todayJst());
  if (parsed.error) return new Response(parsed.error, { status: 400 });
  const summary = await getClassPeriodSummary(classId, parsed.period);
  if (!summary) return new Response("このクラスのデータは表示できません。", { status: 404 });
  if (!summary.rows) return new Response(summary.error, { status: 503 });

  const { from, to } = parsed.period;
  return new Response(periodSummaryCsv(summary.className, parsed.period, summary.rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crosstype-summary-${classId.slice(0, 8)}-${from.replaceAll("-", "")}-${to.replaceAll("-", "")}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}

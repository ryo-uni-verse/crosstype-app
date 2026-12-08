import { classOverviewCsv } from "@/lib/analytics/class-csv";
import { getCurrentUser } from "@/lib/auth/dal";
import { getClassOverview } from "@/lib/data/class-overview";

/** クラス概況の CSV（担任のみ）。 /classes/<id>/export */
export async function GET(_request: Request, ctx: RouteContext<"/classes/[classId]/export">) {
  const user = await getCurrentUser();
  if (!user) return new Response("ログインしてください。", { status: 401 });
  const { classId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(classId)) return new Response("見つかりません。", { status: 404 });
  const rows = await getClassOverview(classId);
  if (!rows) return new Response("このクラスのデータは表示できません。", { status: 404 });

  const date = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10).replace(/-/g, "");
  return new Response(classOverviewCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crosstype-class-${classId.slice(0, 8)}-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}

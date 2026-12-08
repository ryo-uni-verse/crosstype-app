import { type NextRequest } from "next/server";
import { keysCsv, seriesCsv, sessionsCsv } from "@/lib/analytics/export";
import { getCurrentUser } from "@/lib/auth/dal";
import { getKeyStats, getSessions, resolveTarget } from "@/lib/data/analytics";

const KINDS = ["sessions", "series", "keys"] as const;
type Kind = (typeof KINDS)[number];

/** 1 回の書き出しの上限（それより古いプレイは含めない） */
const MAX_SESSIONS = 5000;

/**
 * 生データの CSV ダウンロード。
 *   /dashboard/export?kind=sessions|series|keys[&student=<担任しているクラスの生徒の ID>]
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new Response("ログインしてください。", { status: 401 });

  const params = request.nextUrl.searchParams;
  const kind = params.get("kind") as Kind | null;
  if (!kind || !KINDS.includes(kind)) return new Response("kind の指定が正しくありません。", { status: 400 });
  const target = await resolveTarget(params.get("student"));
  if (!target) return new Response("この生徒のデータは表示できません。", { status: 404 });

  const csv =
    kind === "keys"
      ? keysCsv(await getKeyStats(target.id))
      : (kind === "sessions" ? sessionsCsv : seriesCsv)(await getSessions(target.id, MAX_SESSIONS));

  const date = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10).replace(/-/g, "");
  const who = target.isSelf ? "me" : target.id.slice(0, 8);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crosstype-${kind}-${who}-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}

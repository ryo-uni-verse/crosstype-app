import { NextResponse, type NextRequest } from "next/server";
import { parseUnitParam } from "@/lib/game/curriculum-progress";
import { createClient } from "@/lib/supabase/server";

/**
 * 「前回の範囲」を記録する（Phase 8-A-2）。
 * 練習画面への移動を待たせないよう、ブラウザは移動と同時にこれを裏で呼ぶ（fetch keepalive）。
 * 以前は Server Action で記録してからリダイレクトしていたため、記録が終わるまで画面が移らなかった。
 */
export async function POST(request: NextRequest) {
  // 別のサイトからの送信を受け付けない（Cookie は SameSite=Lax だが念のため）。
  // Server Action と同じく、Origin のホストを（中継が付ける）x-forwarded-host / host と比べる
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin !== null && (!URL.canParse(origin) || new URL(origin).host !== host)) {
    return new NextResponse(null, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as { units?: unknown } | null;
  const units = parseUnitParam(Array.isArray(body?.units) ? body.units.map(String).join(",") : "");
  if (units.length === 0) return new NextResponse(null, { status: 400 });

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return new NextResponse(null, { status: 401 });
  // 単元 ID の検証と件数の上限は DB の record_practice_range が行う
  const { error } = await supabase.rpc("record_practice_range", { p_unit_ids: units });
  return new NextResponse(null, { status: error ? (error.code === "22023" ? 400 : 500) : 204 });
}

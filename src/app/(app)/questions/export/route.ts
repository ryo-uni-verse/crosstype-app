import { type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/dal";
import { isStaff } from "@/lib/auth/roles";
import { getCurriculum, listCourseQuestions, toCourseUnits } from "@/lib/data/official-questions";
import { exportOfficialCsv, templateCsv } from "@/lib/questions/official-csv";

/**
 * 科目の公式問題の CSV（教員・管理者）。そのまま直して「取り込み」に使える。
 *   /questions/export?course=<科目ID>[&template=1]
 * 担当外の教科は、公開中の問題だけが書き出される（RLS）
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new Response("ログインしてください。", { status: 401 });
  if (!isStaff(user.role)) return new Response("教員だけが使えます。", { status: 403 });
  const courseId = request.nextUrl.searchParams.get("course") ?? "";
  const course = (await getCurriculum()).find((c) => c.id === courseId);
  if (!course) return new Response("科目が見つかりません。", { status: 404 });

  const template = request.nextUrl.searchParams.get("template") === "1";
  const body = template ? templateCsv(toCourseUnits(course)) : exportOfficialCsv(await listCourseQuestions(course.id), toCourseUnits(course));
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crosstype-${course.id}${template ? "-template" : ""}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}

import { getCurrentUser } from "@/lib/auth/dal";
import { getExamResults, getOwnExam } from "@/lib/data/exams";
import { examResultsCsv } from "@/lib/evaluation/exams";

/** 実施回の成績 CSV（担任のみ）。 /classes/<id>/exams/<examId>/export */
export async function GET(_request: Request, ctx: RouteContext<"/classes/[classId]/exams/[examId]/export">) {
  const user = await getCurrentUser();
  if (!user) return new Response("ログインしてください。", { status: 401 });
  const { classId, examId } = await ctx.params;
  const exam = await getOwnExam(classId, examId);
  const rows = exam ? await getExamResults(examId) : null;
  if (!exam || !rows) return new Response("見つかりません。", { status: 404 });

  const date = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10).replace(/-/g, "");
  return new Response(examResultsCsv({ title: exam.title, className: exam.className, scorePolicy: exam.score_policy as "best" | "last" }, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crosstype-exam-${examId.slice(0, 8)}-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}

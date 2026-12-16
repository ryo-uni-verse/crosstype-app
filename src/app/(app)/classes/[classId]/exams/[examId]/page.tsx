import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaff } from "@/lib/auth/dal";
import { getExamQuestions, getExamResults, getOwnExam } from "@/lib/data/exams";
import { EXAM_STATUS_LABEL, FLAG_LABEL, examStatus, examSubjectLabel, flagLabel } from "@/lib/evaluation/exams";
import { formatDateTimeJst } from "@/lib/evaluation/format";

export const metadata: Metadata = { title: "実施回の成績" };

export default function Page({ params }: PageProps<"/classes/[classId]/exams/[examId]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      {params.then(({ classId, examId }) => (
        <Results classId={classId} examId={examId} />
      ))}
    </Suspense>
  );
}

async function Results({ classId, examId }: { classId: string; examId: string }) {
  await requireStaff();
  const exam = await getOwnExam(classId, examId);
  if (!exam) notFound();
  const rows = (await getExamResults(examId)) ?? [];
  const status = examStatus(exam.opens_at, exam.closes_at);
  const done = rows.filter((r) => r.eval_rank !== null).length;
  const flagged = rows.filter((r) => r.flags.length > 0 || r.other_flags).length;

  return (
    <>
      <PageHeader
        title={exam.title}
        description={`${exam.className}・${examSubjectLabel(exam.subject)}・${exam.time_limit_sec / 60} 分・${formatDateTimeJst(exam.opens_at)} 〜 ${formatDateTimeJst(exam.closes_at)}（${EXAM_STATUS_LABEL[status]}）`}
      />
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/classes" className={buttonClass("ghost", "sm")}>
            ← クラスに戻る
          </Link>
          <a href={`/classes/${classId}/exams/${examId}/export`} className={buttonClass("secondary", "sm")} data-testid="exam-csv">
            CSV で書き出す
          </a>
          <span className="ml-auto text-sm text-slate-600">
            受験済み {done} / {rows.length} 人・評定に使う記録: {exam.score_policy === "best" ? "最高" : "最後"}・{exam.max_attempts} 回まで
          </span>
        </div>
        {flagged > 0 && (
          <Alert tone="info" title={`確認の印が付いた生徒が ${flagged} 人います`}>
            印は自動の目安で、減点はしていません。レポートの離脱ログなどを見て判断してください。
            <ul className="mt-1 list-disc pl-5 text-xs">
              {Object.entries(FLAG_LABEL).map(([k, v]) => (
                <li key={k}>
                  <b>{v.label}</b>: {v.detail}
                </li>
              ))}
            </ul>
          </Alert>
        )}
        <Card className="p-0 sm:p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm" data-testid="exam-results">
              <thead className="bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-right">番号</th>
                  <th className="px-3 py-2 text-left">ニックネーム</th>
                  <th className="px-3 py-2 text-left">ログインID</th>
                  <th className="px-3 py-2 text-center">ランク</th>
                  <th className="px-3 py-2 text-right">実効WPM</th>
                  <th className="px-3 py-2 text-right">正確率</th>
                  <th className="px-3 py-2 text-right">受験 / 提出</th>
                  <th className="px-3 py-2 text-left">提出日時</th>
                  <th className="px-3 py-2 text-left">確認の印</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.user_id} data-testid="exam-result">
                    <td className="px-3 py-2 text-right tabular-nums">{r.attendance_no ?? "—"}</td>
                    <td className="px-3 py-2">{r.display_name}</td>
                    <td className="px-3 py-2 font-mono text-xs">{r.login_id ?? "—"}</td>
                    <td className="px-3 py-2 text-center font-mono text-lg font-black text-brand">
                      {r.attempt_id ? (
                        <Link href={`/test/result/${r.attempt_id}`} className="hover:underline">
                          {r.eval_rank}
                        </Link>
                      ) : (
                        <span className="text-sm font-normal text-slate-500">未受験</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{r.effective_wpm?.toFixed(1) ?? "—"}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{r.accuracy !== null ? `${r.accuracy.toFixed(1)}%` : "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {r.attempts_used} / {r.submitted_count}
                    </td>
                    <td className="px-3 py-2 text-xs tabular-nums text-slate-600">{r.submitted_at ? formatDateTimeJst(r.submitted_at) : "—"}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        {r.flags.map((f) => (
                          <span key={f} title={FLAG_LABEL[f]?.detail} className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900">
                            {flagLabel(f)}
                          </span>
                        ))}
                        {r.other_flags && (
                          <span className={cn("rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700")}>ほかの受験に印・中断</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <p className="text-xs text-slate-500">
          CSV には本名を入れていません。学校のパソコンで出席番号（ログインID）と照合して評定に使ってください。
        </p>
        <Suspense fallback={<Skeleton className="h-12 rounded-xl" />}>
          <ExamQuestionList examId={examId} />
        </Suspense>
      </div>
    </>
  );
}

const INPUT_LABEL = { romaji: "かな", english: "英字", code: "コード" } as const;

/** 実施回の固定の出題（全員同じ問題・同じ順番）。折りたたんで置く */
async function ExamQuestionList({ examId }: { examId: string }) {
  const questions = await getExamQuestions(examId);
  if (!questions) {
    return (
      <p className="text-xs text-slate-500" data-testid="exam-questions-none">
        この実施回は出題を固定していません（受験ごとにランダムに出題した、以前の実施回です）。
      </p>
    );
  }
  const chars = questions.reduce((sum, q) => sum + q.target_length, 0);
  return (
    <Card className="p-0 sm:p-0">
      <details data-testid="exam-questions">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-800 select-none hover:bg-slate-50">
          出題順の一覧（{questions.length} 問・約 {chars.toLocaleString("ja-JP")} 字）
        </summary>
        <div className="border-t border-slate-100 px-4 py-3">
          <p className="text-xs text-slate-600">
            実施回を作成したときに決めた出題です。受験する生徒は全員、受け直しも含めてこの順番で出題されます。
            最後の問題まで打った生徒は、最初の問題に戻って制限時間まで続けます。
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-1 pr-2">No</th>
                  <th className="py-1 pr-2">問題</th>
                  <th className="py-1 pr-2">読み</th>
                  <th className="py-1 pr-2">入力</th>
                  <th className="py-1 pr-2">難易度</th>
                  <th className="py-1 text-right">文字数</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q, i) => (
                  <tr key={q.id} className="border-b border-slate-100" data-testid="exam-question">
                    <td className="py-1 pr-2 tabular-nums">{i + 1}</td>
                    <td className="py-1 pr-2">{q.display_text}</td>
                    <td className="py-1 pr-2 text-slate-600">{q.reading_kana ?? ""}</td>
                    <td className="py-1 pr-2">{INPUT_LABEL[q.input_type] ?? q.input_type}</td>
                    <td className="py-1 pr-2" aria-label={`難易度 ${q.difficulty}`}>
                      {"★".repeat(q.difficulty)}
                    </td>
                    <td className="py-1 text-right tabular-nums">{q.target_length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </Card>
  );
}

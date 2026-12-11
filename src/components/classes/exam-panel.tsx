import Link from "next/link";
import { deleteExam } from "@/app/(app)/classes/exam-actions";
import { ConfirmButton } from "@/app/(app)/classes/forms";
import { cn } from "@/components/ui/cn";
import { listClassExams } from "@/lib/data/exams";
import { EXAM_STATUS_LABEL, examStatus, examSubjectLabel } from "@/lib/evaluation/exams";
import { formatDateTimeJst } from "@/lib/evaluation/format";
import { ExamForm } from "./exam-form";

/** 担任: クラスの評価テスト実施回（一覧・作成・成績へのリンク） */
export async function ExamPanel({ classId }: { classId: string }) {
  const exams = await listClassExams(classId);
  return (
    <div className="space-y-4">
      {exams.length === 0 ? (
        <p className="text-sm text-slate-500">まだ実施回はありません。評定に使う評価テストは、実施回を作って受験してもらいます。</p>
      ) : (
        <ul className="divide-y divide-slate-100" data-testid="exam-list">
          {exams.map((e) => {
            const status = examStatus(e.opens_at, e.closes_at);
            return (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5" data-testid="exam-item">
                <div className="min-w-0 text-sm">
                  <span
                    className={cn(
                      "mr-2 rounded px-1.5 py-0.5 text-[11px] font-bold",
                      status === "open" ? "bg-green-100 text-green-800" : status === "upcoming" ? "bg-slate-100 text-slate-700" : "bg-slate-200 text-slate-600",
                    )}
                  >
                    {EXAM_STATUS_LABEL[status]}
                  </span>
                  <span className="font-semibold text-slate-900">{e.title}</span>
                  <span className="block text-xs text-slate-500 tabular-nums">
                    {examSubjectLabel(e.subject)}・{e.time_limit_sec / 60} 分・{formatDateTimeJst(e.opens_at)} 〜 {formatDateTimeJst(e.closes_at)}・
                    {e.max_attempts} 回まで・評定は{e.score_policy === "best" ? "最高" : "最後"}の記録
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/classes/${classId}/exams/${e.id}`}
                    className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    成績一覧
                  </Link>
                  <ConfirmButton
                    action={deleteExam.bind(null, e.id)}
                    confirmMessage={`実施回「${e.title}」を削除しますか？受験記録は練習の評価テストとして残ります。`}
                  >
                    削除
                  </ConfirmButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <details className="rounded-lg border border-slate-200">
        <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-brand">＋ 実施回を作成</summary>
        <div className="border-t border-slate-200 p-4">
          <ExamForm classId={classId} />
        </div>
      </details>
    </div>
  );
}

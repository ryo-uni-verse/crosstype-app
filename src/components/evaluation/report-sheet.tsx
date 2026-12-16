"use client";

import { FLAG_LABEL, flagLabel } from "@/lib/evaluation/exams";
import Link from "next/link";
import { useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { buildReportCsv, subjectLabel } from "@/lib/evaluation/csv";
import { fileStamp, formatDateTimeJst, formatSeconds } from "@/lib/evaluation/format";
import { radarAxes } from "@/lib/evaluation/radar";
import { RANK_LABEL, rankBasis } from "@/lib/evaluation/rank";
import type { EvaluationReport } from "@/lib/evaluation/report";
import { RankTable } from "./rank-table";
import { ReportRadar, ReportSeries } from "./report-charts";

const RANK_COLOR = {
  S: "text-amber-500",
  A: "text-brand",
  B: "text-sky-600",
  C: "text-slate-600",
  D: "text-slate-500",
} as const;

const EVENT_LABEL = { hidden: "タブ・画面を離れた", blur: "ウィンドウを離れた", return: "復帰", paste: "貼り付けを試みた" } as const;

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 評価レポートシート（画面表示・印刷/PDF・PNG 保存・CSV ダウンロード） */
export function ReportSheet({ report }: { report: EvaluationReport }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { attempt, student, session, questions } = report;
  // 日本語のファイル名はブラウザによって無視されるので、日時と受験 ID の先頭で区別する
  const baseName = `crosstype-report-${fileStamp(attempt.started_at)}-${attempt.id.slice(0, 8)}`;

  const saveCsv = () =>
    download(`${baseName}.csv`, new Blob([buildReportCsv(report)], { type: "text/csv;charset=utf-8" }));

  const savePng = async () => {
    if (!sheetRef.current) return;
    setBusy(true);
    setError(null);
    try {
      const { toBlob } = await import("html-to-image");
      const blob = await toBlob(sheetRef.current, { pixelRatio: 2, backgroundColor: "#ffffff", cacheBust: true });
      if (!blob) throw new Error("empty");
      download(`${baseName}.png`, blob);
    } catch {
      setError("画像を作成できませんでした。印刷（PDF 保存）をお試しください。");
    } finally {
      setBusy(false);
    }
  };

  const axes = session
    ? radarAxes({
        effectiveWpm: session.effective_wpm,
        accuracy: session.accuracy,
        timeSeriesWpm: session.time_series_wpm,
        questions: questions.map((q) => ({ difficulty: q.difficulty, correctKeys: q.correct_keys, misses: q.misses })),
      })
    : [];
  const basis = session ? rankBasis(session.effective_wpm, session.accuracy) : null;
  const leaves = session?.tab_blur_count ?? attempt.leave_count;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/test" className="text-sm text-slate-500 hover:text-slate-800">
          ← 評価テストへ
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={saveCsv} data-testid="download-csv">
            CSV ダウンロード
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            印刷 / PDF 保存
          </Button>
          <Button variant="secondary" size="sm" onClick={savePng} disabled={busy} data-testid="download-png">
            {busy ? "作成中…" : "PNG 保存"}
          </Button>
        </div>
      </div>
      {error && (
        <Alert tone="error" className="no-print">
          {error}
        </Alert>
      )}

      <div
        ref={sheetRef}
        className="print-area mx-auto max-w-[800px] space-y-5 rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
        data-testid="report-sheet"
      >
        <header className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-slate-800 pb-3">
          <div>
            <p className="text-xs font-semibold tracking-widest text-slate-500">CrossType</p>
            <h1 className="text-xl font-black text-slate-900">タイピング評価レポートシート</h1>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
            <dt className="text-slate-500">ニックネーム</dt>
            <dd className="font-bold text-slate-900" data-testid="student-name">
              {student.display_name}
            </dd>
            {student.classes.length > 0 && (
              <>
                <dt className="text-slate-500">クラス</dt>
                <dd>{student.classes.join(" / ")}</dd>
              </>
            )}
            {attempt.exam && (
              <>
                <dt className="text-slate-500">実施回</dt>
                <dd className="font-semibold" data-testid="exam-title">
                  {attempt.exam.title}
                </dd>
              </>
            )}
            <dt className="text-slate-500">受験日時</dt>
            <dd className="tabular-nums">{formatDateTimeJst(attempt.started_at)}</dd>
            <dt className="text-slate-500">教科・時間</dt>
            <dd>
              {subjectLabel(attempt.subject)}・{attempt.time_limit_sec / 60} 分
            </dd>
          </dl>
        </header>

        {!session || !basis ? (
          <Alert tone="info" title={attempt.status === "abandoned" ? "中断された受験です" : "まだ提出されていません"}>
            この受験には結果がありません。{leaves > 0 && `画面離脱 ${leaves} 回が記録されています。`}
          </Alert>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 px-8 py-4">
                <p className="text-xs font-semibold text-slate-500">評価ランク</p>
                <p className={cn("font-mono text-7xl font-black", RANK_COLOR[session.eval_rank])} data-testid="eval-rank">
                  {session.eval_rank}
                </p>
                <p className="text-xs font-semibold text-slate-600">{RANK_LABEL[session.eval_rank]}</p>
              </div>
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  ["スコア（実効WPM）", session.effective_wpm.toFixed(1), true],
                  ["WPM", session.wpm.toFixed(1)],
                  ["正確率", `${session.accuracy.toFixed(1)}%`],
                  ["正打鍵 / ミス", `${session.correct_keys} / ${session.miss_count}`],
                  attempt.repeats
                    ? ["解答数（出題 " + attempt.question_count + " 問をくり返し）", String(session.questions_answered)]
                    : ["解答数 / 出題数", `${session.questions_answered} / ${attempt.question_count}`],
                  ["所要時間", formatSeconds(session.duration_sec)],
                  ["最大コンボ", String(session.max_combo)],
                  ["ノーミス問題", String(session.no_miss_questions)],
                  ["画面離脱", `${leaves} 回`, false, leaves > 0],
                ].map(([label, value, strong, warn]) => (
                  <div key={label as string} className="rounded-lg border border-slate-200 px-3 py-2">
                    <dt className="text-[11px] font-semibold text-slate-500">{label}</dt>
                    <dd
                      className={cn(
                        "font-mono font-bold tabular-nums",
                        strong ? "text-2xl text-slate-900" : "text-lg text-slate-800",
                        warn && "text-danger",
                      )}
                    >
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="break-inside-avoid">
              <h2 className="text-sm font-bold text-slate-900">評価の根拠</h2>
              <p className="mt-1 text-xs text-slate-600">
                実効WPM = WPM × (正確率 ÷ 100)² = {session.wpm.toFixed(1)} × ({session.accuracy.toFixed(1)} ÷ 100)² ={" "}
                <strong>{session.effective_wpm.toFixed(1)}</strong>。 実効WPM と正確率の両方を満たした最上位のランクになります。
              </p>
              <div className="mt-2">
                <RankTable result={{ effectiveWpm: session.effective_wpm, accuracy: session.accuracy }} />
              </div>
              <p className="mt-2 text-sm text-slate-700" data-testid="next-rank">
                {basis.next
                  ? `${basis.next.rank} ランクまで: ${[
                      basis.next.effectiveWpmGap > 0 ? `実効WPM あと ${basis.next.effectiveWpmGap}` : null,
                      basis.next.accuracyGap > 0 ? `正確率 あと ${basis.next.accuracyGap}%` : null,
                    ]
                      .filter(Boolean)
                      .join("・")}`
                  : "最上位の S ランクです。"}
              </p>
            </section>

            <section className="grid break-inside-avoid gap-4 sm:grid-cols-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">能力レーダー</h2>
                <div className="flex justify-center">
                  <ReportRadar axes={axes} />
                </div>
              </div>
              <div>
                <table className="mt-6 w-full text-sm" data-testid="radar-table">
                  <tbody>
                    {axes.map((a) => (
                      <tr key={a.key} className="border-b border-slate-100 align-top">
                        <th className="py-1.5 pr-2 text-left font-semibold whitespace-nowrap text-slate-700">{a.label}</th>
                        <td className="py-1.5 pr-2 text-right font-mono font-bold tabular-nums">{a.value ?? "—"}</td>
                        <td className="py-1.5 text-[11px] text-slate-500">
                          {a.value === null ? "計測不足（" + a.description + "）" : a.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {session.time_series_wpm.length > 1 && (
              <section className="break-inside-avoid">
                <h2 className="text-sm font-bold text-slate-900">速度の推移（10 秒ごとの WPM）</h2>
                <div className="flex justify-center">
                  <ReportSeries series={session.time_series_wpm} durationSec={session.duration_sec} />
                </div>
              </section>
            )}

            {questions.length > 0 && (
              <section>
                <h2 className="text-sm font-bold text-slate-900">問題別の結果</h2>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-xs" data-testid="question-table">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-slate-500">
                        <th className="py-1 pr-2">No</th>
                        <th className="py-1 pr-2">問題</th>
                        <th className="py-1 pr-2">難易度</th>
                        <th className="py-1 pr-2 text-right">正打鍵</th>
                        <th className="py-1 pr-2 text-right">ミス</th>
                        <th className="py-1 pr-2 text-right">秒</th>
                        <th className="py-1">完了</th>
                      </tr>
                    </thead>
                    <tbody>
                      {questions.map((q, i) => (
                        <tr key={i} className="border-b border-slate-100">
                          <td className="py-1 pr-2 tabular-nums">{i + 1}</td>
                          <td className="py-1 pr-2">
                            {q.display_text}
                            {(q.round ?? 1) > 1 && <span className="ml-1 text-slate-500">（{q.round} 周目）</span>}
                          </td>
                          <td className="py-1 pr-2">{"★".repeat(q.difficulty)}</td>
                          <td className="py-1 pr-2 text-right tabular-nums">{q.correct_keys}</td>
                          <td className={cn("py-1 pr-2 text-right tabular-nums", q.misses > 0 && "text-danger")}>{q.misses}</td>
                          <td className="py-1 pr-2 text-right tabular-nums">{(q.elapsed_ms / 1000).toFixed(1)}</td>
                          <td className="py-1">{q.completed ? "○" : "途中"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}

        <section className="break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-900">受験の記録</h2>
          {!report.is_owner && attempt.flags.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-1 text-xs" data-testid="report-flags">
              <span className="text-slate-600">確認の印（自動の目安・減点なし）:</span>
              {attempt.flags.map((f) => (
                <span key={f} title={FLAG_LABEL[f]?.detail} className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900">
                  {flagLabel(f)}
                </span>
              ))}
            </div>
          )}
          {attempt.events.length === 0 ? (
            <p className="mt-1 text-xs text-slate-600">画面離脱はありませんでした（厳格モード・キーボードガイドなし）。</p>
          ) : (
            <ul className="mt-1 space-y-0.5 text-xs text-slate-700" data-testid="event-log">
              {attempt.events.map((e, i) => (
                <li key={i} className="tabular-nums">
                  開始 {formatSeconds(e.elapsed_ms / 1000)} 後: {EVENT_LABEL[e.kind]}
                  {e.away_ms !== undefined && `（${(e.away_ms / 1000).toFixed(1)} 秒間）`}
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="flex justify-between border-t border-slate-200 pt-2 text-[10px] text-slate-500">
          <span>受験ID: {attempt.id}</span>
          <span>
            {attempt.submitted_at ? `提出 ${formatDateTimeJst(attempt.submitted_at)}` : ""}
          </span>
        </footer>
      </div>
      <div className="no-print text-center">
        <Link href="/test" className={buttonClass("primary", "md")}>
          評価テストのトップへ
        </Link>
      </div>
    </div>
  );
}

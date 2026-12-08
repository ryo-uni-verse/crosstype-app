import { getSubject } from "@/lib/subjects";
import { formatDateTimeJst } from "./format";
import { radarAxes } from "./radar";
import { rankBasis } from "./rank";
import type { EvaluationReport } from "./report";

/** Excel で文字化けしないよう UTF-8 の BOM を付ける */
export const CSV_BOM = "﻿";

/**
 * CSV の 1 セル。カンマ・改行・引用符を含む値は引用符で囲む。
 * = + - @ で始まる文字列は Excel が数式として実行しうるので、先頭に ' を付けて無害化する。
 */
export function csvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  if (typeof value === "boolean") return value ? "はい" : "いいえ";
  let s = value;
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const row = (...cells: Array<string | number | boolean | null | undefined>) => cells.map(csvCell).join(",");

export const subjectLabel = (code: EvaluationReport["attempt"]["subject"]) =>
  code ? getSubject(code).name : "全教科";

const INPUT_LABEL = { romaji: "かな", english: "英字", code: "コード" } as const;
const EVENT_LABEL = { hidden: "タブ・画面を離れた", blur: "ウィンドウを離れた", return: "復帰" } as const;

/** 評価テストの詳細結果 CSV（概要・ランク根拠・レーダー・問題別・時系列・離脱ログ） */
export function buildReportCsv(report: EvaluationReport): string {
  const { attempt, student, session, questions } = report;
  const lines: string[] = [];

  lines.push(row("CrossType 評価テスト結果"));
  lines.push(row("項目", "値"));
  lines.push(row("氏名", student.display_name));
  lines.push(row("クラス", student.classes.join(" / ")));
  lines.push(row("受験日時", formatDateTimeJst(attempt.started_at)));
  lines.push(row("教科", subjectLabel(attempt.subject)));
  lines.push(row("制限時間(秒)", attempt.time_limit_sec));
  lines.push(row("状態", attempt.status === "submitted" ? "提出済み" : attempt.status === "abandoned" ? "中断" : "受験中"));
  lines.push(row("画面離脱回数", session?.tab_blur_count ?? attempt.leave_count));

  if (session) {
    const basis = rankBasis(session.effective_wpm, session.accuracy);
    lines.push(row("評価ランク", session.eval_rank));
    lines.push(row("実効WPM", session.effective_wpm));
    lines.push(row("WPM", session.wpm));
    lines.push(row("正確率(%)", session.accuracy));
    lines.push(row("正打鍵数", session.correct_keys));
    lines.push(row("ミス数", session.miss_count));
    lines.push(row("最大コンボ", session.max_combo));
    lines.push(row("解答数", session.questions_answered));
    lines.push(row("出題数", attempt.question_count));
    lines.push(row("所要時間(秒)", session.duration_sec));
    if (basis.next) {
      lines.push(row(`${basis.next.rank}ランクまでの実効WPM`, basis.next.effectiveWpmGap));
      lines.push(row(`${basis.next.rank}ランクまでの正確率(%)`, basis.next.accuracyGap));
    }

    lines.push("");
    lines.push(row("レーダー評価", "得点(0-100)", "算出方法"));
    const axes = radarAxes({
      effectiveWpm: session.effective_wpm,
      accuracy: session.accuracy,
      timeSeriesWpm: session.time_series_wpm,
      questions: questions.map((q) => ({ difficulty: q.difficulty, correctKeys: q.correct_keys, misses: q.misses })),
    });
    for (const a of axes) lines.push(row(a.label, a.value ?? "計測不足", a.description));
  }

  lines.push("");
  lines.push(row("問題別結果"));
  lines.push(row("No", "問題", "読み", "入力", "難易度", "正打鍵", "ミス", "正確率(%)", "所要時間(秒)", "完了"));
  questions.forEach((q, i) => {
    const total = q.correct_keys + q.misses;
    lines.push(
      row(
        i + 1,
        q.display_text,
        q.reading_kana,
        INPUT_LABEL[q.input_type],
        q.difficulty,
        q.correct_keys,
        q.misses,
        total > 0 ? Math.round((q.correct_keys * 1000) / total) / 10 : null,
        Math.round(q.elapsed_ms / 100) / 10,
        q.completed,
      ),
    );
  });

  if (session && session.time_series_wpm.length > 0) {
    lines.push("");
    lines.push(row("時系列(10秒ごと)"));
    lines.push(row("経過(秒)", "WPM"));
    session.time_series_wpm.forEach((w, i) => lines.push(row(Math.min((i + 1) * 10, session.duration_sec), w)));
  }

  lines.push("");
  lines.push(row("離脱ログ"));
  lines.push(row("時刻", "開始からの秒", "内容", "離れていた秒"));
  for (const e of attempt.events) {
    lines.push(
      row(
        formatDateTimeJst(e.at),
        Math.round(e.elapsed_ms / 100) / 10,
        EVENT_LABEL[e.kind],
        e.away_ms !== undefined ? Math.round(e.away_ms / 100) / 10 : null,
      ),
    );
  }

  return CSV_BOM + lines.join("\r\n") + "\r\n";
}

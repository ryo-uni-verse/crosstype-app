import { toCsv } from "@/lib/csv";
import { formatIsoJst } from "@/lib/evaluation/format";
import { FORMAT_INFO, MODE_INFO, type SessionMode } from "@/lib/game/modes";
import { getSubject, type SubjectCode } from "@/lib/subjects";
import type { KeyStatRow } from "./heatmap";

/**
 * 授業のデータ分析用の生データ CSV（BOM 付き UTF-8）。
 * 1 行 = 1 件の「整然データ」にして、表計算ソフトや pandas でそのまま集計できるようにする。
 */
export type ExportSession = {
  id: string;
  createdAt: string;
  mode: SessionMode;
  format: keyof typeof FORMAT_INFO;
  subject: SubjectCode | null;
  durationSec: number;
  correctKeys: number;
  missCount: number;
  maxCombo: number;
  questionsAnswered: number;
  wpm: number;
  accuracy: number;
  effectiveWpm: number;
  xpGained: number;
  isEvaluation: boolean;
  evalRank: string | null;
  tabBlurCount: number;
  timeSeriesWpm: number[];
};

export const modeLabel = (mode: SessionMode) => (mode === "evaluation" ? "評価テスト" : MODE_INFO[mode].name);
export const subjectName = (subject: SubjectCode | null) => (subject ? getSubject(subject).name : "教科混合");

export function sessionsCsv(rows: readonly ExportSession[]): string {
  return toCsv(
    [
      "プレイID",
      "日時",
      "モード",
      "形式",
      "教科",
      "時間_秒",
      "正打鍵数",
      "ミス数",
      "WPM",
      "正確率",
      "実効WPM",
      "最大コンボ",
      "解答数",
      "獲得XP",
      "評価テスト",
      "評価ランク",
      "画面離脱回数",
    ],
    rows.map((r) => [
      r.id,
      formatIsoJst(r.createdAt),
      modeLabel(r.mode),
      FORMAT_INFO[r.format].name,
      subjectName(r.subject),
      r.durationSec,
      r.correctKeys,
      r.missCount,
      r.wpm,
      r.accuracy,
      r.effectiveWpm,
      r.maxCombo,
      r.questionsAnswered,
      r.xpGained,
      r.isEvaluation ? 1 : 0,
      r.evalRank,
      r.tabBlurCount,
    ]),
  );
}

/** 10 秒ごとの WPM（縦持ち: 1 行 = 1 プレイの 1 区間） */
export function seriesCsv(rows: readonly ExportSession[]): string {
  return toCsv(
    ["プレイID", "日時", "モード", "教科", "区間番号", "区間終了_秒", "WPM"],
    rows.flatMap((r) =>
      r.timeSeriesWpm.map((wpm, i) => [
        r.id,
        formatIsoJst(r.createdAt),
        modeLabel(r.mode),
        subjectName(r.subject),
        i + 1,
        Math.min((i + 1) * 10, r.durationSec),
        wpm,
      ]),
    ),
  );
}

const keyName = (k: string) => ({ " ": "Space", "\n": "Enter", "\t": "Tab" })[k] ?? k;

export function keysCsv(rows: readonly KeyStatRow[]): string {
  return toCsv(
    ["キー", "正打鍵数", "ミス数", "ミス率", "反応時間サンプル数", "平均反応時間_ms"],
    rows.map((r) => {
      const total = r.hits + r.misses;
      return [
        keyName(r.key),
        r.hits,
        r.misses,
        total > 0 ? Math.round((r.misses * 1000) / total) / 10 : null,
        r.latencySamples,
        r.latencySamples > 0 ? Math.round(r.totalLatencyMs / r.latencySamples) : null,
      ];
    }),
  );
}

import { formatIsoJst } from "@/lib/evaluation/format";
import { toCsv } from "@/lib/csv";

export type ClassCsvRow = {
  /** 出席番号（未設定・Step 2-B の DB 更新前は null / undefined） */
  attendance_no?: number | null;
  display_name: string;
  login_id: string | null;
  level: number;
  xp: number;
  streak_days: number;
  joined_at: string;
  last_played_at: string | null;
  plays_7d: number;
  keys_7d: number;
  best_effective_wpm: number | null;
  recent_accuracy: number | null;
  eval_status: string | null;
  eval_rank: string | null;
  eval_effective_wpm: number | null;
  eval_started_at: string | null;
  eval_leave_count: number | null;
};

const num = (v: number | null, digits = 1) => (v == null ? "" : Number(v).toFixed(digits));
const STATUS: Record<string, string> = { in_progress: "受験中", submitted: "提出済み", abandoned: "中断" };

/** クラス概況の CSV（教員向け）。本名・メールアドレスは入れない（出席番号・ニックネーム・ログインIDで照合する） */
export function classOverviewCsv(rows: ClassCsvRow[]): string {
  return toCsv(
    [
      "出席番号", "ニックネーム", "ログインID", "レベル", "XP", "連続日数", "参加日時", "最終プレイ日時", "7日間プレイ数", "7日間打鍵数",
      "自己ベスト実効WPM", "直近正確率(%)", "評価テスト状態", "評価ランク", "評価実効WPM", "評価受験日時", "評価中の離脱回数",
    ],
    rows.map((r) => [
      r.attendance_no ?? "", r.display_name, r.login_id ?? "", r.level, r.xp, r.streak_days, formatIsoJst(r.joined_at),
      r.last_played_at ? formatIsoJst(r.last_played_at) : "", r.plays_7d, r.keys_7d,
      num(r.best_effective_wpm), num(r.recent_accuracy), r.eval_status ? (STATUS[r.eval_status] ?? r.eval_status) : "",
      r.eval_rank ?? "", num(r.eval_effective_wpm), r.eval_started_at ? formatIsoJst(r.eval_started_at) : "", r.eval_leave_count ?? "",
    ]),
  );
}

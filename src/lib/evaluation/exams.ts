import { z } from "zod";
import { CSV_BOM, csvCell } from "@/lib/csv";
import { getSubject, type SubjectCode } from "@/lib/subjects";
import { formatDateTimeJst } from "./format";
import { TEST_TIME_OPTIONS } from "./payload";

/** 不審な受験の印（自動では減点しない。教員が確認するための目安） */
export const FLAG_LABEL: Record<string, { label: string; detail: string }> = {
  leave: { label: "離脱 3 回以上", detail: "受験中に別のタブ・ウィンドウへ 3 回以上移動しました" },
  paste: { label: "貼り付け", detail: "受験中に貼り付け操作がありました（入力には使えません）" },
  mechanical: { label: "打鍵間隔が一定", detail: "打鍵の間隔が人の入力としては一定すぎます（自動入力の疑い）" },
  synthetic: { label: "自動入力", detail: "ブラウザのスクリプトが作ったキー入力がありました（入力には使われません）" },
  speed: { label: "速すぎる", detail: "実効WPM が 150 を超えています" },
};
export const flagLabel = (f: string) => FLAG_LABEL[f]?.label ?? f;

/**
 * 画面の datetime-local（日本時間として扱う）"2026-12-15T09:00" → ISO。
 * 学校での利用を前提に、入力はすべて日本時間とみなす。
 */
export function jstLocalToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+09:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** ISO → datetime-local の値（日本時間） */
export function isoToJstLocal(iso: string): string {
  return new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString().slice(0, 16);
}

const subjects = ["japanese", "math", "english", "science", "social", "info"] as const;

export const examFormSchema = z
  .object({
    title: z.string().trim().min(1, "名前を入力してください").max(60, "名前は 60 文字以内にしてください"),
    subject: z.enum([...subjects, "all"]),
    timeLimitSec: z.coerce.number().refine((v) => (TEST_TIME_OPTIONS as readonly number[]).includes(v), "制限時間を選んでください"),
    opensAt: z.string().transform((v, ctx) => {
      const iso = jstLocalToIso(v);
      if (!iso) ctx.addIssue({ code: "custom", message: "開始日時を入力してください" });
      return iso ?? "";
    }),
    closesAt: z.string().transform((v, ctx) => {
      const iso = jstLocalToIso(v);
      if (!iso) ctx.addIssue({ code: "custom", message: "終了日時を入力してください" });
      return iso ?? "";
    }),
    maxAttempts: z.coerce.number().int().min(1).max(3),
    scorePolicy: z.enum(["best", "last"]),
  })
  .superRefine((v, ctx) => {
    if (!v.opensAt || !v.closesAt) return;
    const open = Date.parse(v.opensAt);
    const close = Date.parse(v.closesAt);
    if (close <= open) ctx.addIssue({ code: "custom", path: ["closesAt"], message: "終了は開始より後にしてください" });
    else if (close - open > 60 * 86400_000) ctx.addIssue({ code: "custom", path: ["closesAt"], message: "受験期間は 60 日以内にしてください" });
  });

export type ExamStatus = "upcoming" | "open" | "closed";
export function examStatus(opensAt: string, closesAt: string, now = Date.now()): ExamStatus {
  if (now < Date.parse(opensAt)) return "upcoming";
  return now < Date.parse(closesAt) ? "open" : "closed";
}
export const EXAM_STATUS_LABEL: Record<ExamStatus, string> = { upcoming: "予定", open: "受験期間中", closed: "終了" };

export const examSubjectLabel = (s: SubjectCode | null) => (s ? getSubject(s).name : "全教科");

export type ExamResultRow = {
  user_id: string;
  /** 出席番号（未設定・Step 2-B の DB 更新前は null / undefined） */
  attendance_no?: number | null;
  attempt_id: string | null;
  login_id: string | null;
  display_name: string;
  attempts_used: number;
  submitted_count: number;
  eval_rank: string | null;
  effective_wpm: number | null;
  wpm: number | null;
  accuracy: number | null;
  submitted_at: string | null;
  leave_count: number | null;
  flags: string[];
  other_flags: boolean;
};

const row = (...cells: Array<string | number | boolean | null | undefined>) => cells.map(csvCell).join(",");

/**
 * 実施回の成績 CSV。本名は入れない（学校のパソコンで出席番号と照合して付ける）。
 */
export function examResultsCsv(
  exam: { title: string; className: string; scorePolicy: "best" | "last" },
  rows: readonly ExamResultRow[],
): string {
  const lines = [
    row("実施回", exam.title),
    row("クラス", exam.className),
    row("評定に使う記録", exam.scorePolicy === "best" ? "最高" : "最後"),
    "",
    row("出席番号", "ニックネーム", "ログインID", "受験回数", "提出数", "ランク", "実効WPM", "WPM", "正確率(%)", "提出日時", "画面離脱", "確認の印", "ほかの受験に印・中断"),
    ...rows.map((r) =>
      row(
        r.attendance_no ?? "",
        r.display_name,
        r.login_id ?? "",
        r.attempts_used,
        r.submitted_count,
        r.eval_rank ?? "未受験",
        r.effective_wpm,
        r.wpm,
        r.accuracy,
        r.submitted_at ? formatDateTimeJst(r.submitted_at) : "",
        r.leave_count,
        r.flags.map(flagLabel).join(" / "),
        r.other_flags ? "あり" : "",
      ),
    ),
  ];
  return CSV_BOM + lines.join("\r\n") + "\r\n";
}

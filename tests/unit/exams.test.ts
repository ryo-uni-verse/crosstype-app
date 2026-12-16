import { describe, expect, it } from "vitest";
import {
  examFormSchema,
  examResultsCsv,
  examStatus,
  flagLabel,
  isoToJstLocal,
  jstLocalToIso,
  type ExamResultRow,
} from "@/lib/evaluation/exams";

describe("日本時間の日時入力", () => {
  it("datetime-local を日本時間として ISO に変換し、戻せる", () => {
    expect(jstLocalToIso("2026-12-15T09:00")).toBe("2026-12-15T00:00:00.000Z");
    expect(isoToJstLocal("2026-12-15T00:00:00.000Z")).toBe("2026-12-15T09:00");
  });
  it("形式が違えば null", () => {
    expect(jstLocalToIso("")).toBeNull();
    expect(jstLocalToIso("2026/12/15 09:00")).toBeNull();
    expect(jstLocalToIso("2026-13-45T99:00")).toBeNull();
  });
});

describe("実施回の入力", () => {
  const base = {
    title: " 期末テスト ",
    subject: "info",
    timeLimitSec: "180",
    opensAt: "2026-12-15T09:00",
    closesAt: "2026-12-15T10:00",
    maxAttempts: "2",
    scorePolicy: "best",
  };
  it("正しい入力", () => {
    const r = examFormSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.title).toBe("期末テスト");
      expect(r.data.timeLimitSec).toBe(180);
      expect(r.data.opensAt).toBe("2026-12-15T00:00:00.000Z");
    }
  });
  it("終了が開始より前・期間が長すぎる・時間の選択肢外はエラー", () => {
    const fail = (patch: Partial<typeof base>, path: string) => {
      const r = examFormSchema.safeParse({ ...base, ...patch });
      expect(r.success).toBe(false);
      if (!r.success) expect(r.error.issues.map((i) => i.path[0])).toContain(path);
    };
    fail({ closesAt: "2026-12-15T08:00" }, "closesAt");
    fail({ closesAt: "2027-03-01T08:00" }, "closesAt");
    fail({ timeLimitSec: "120" }, "timeLimitSec");
    fail({ title: "  " }, "title");
    fail({ maxAttempts: "4" }, "maxAttempts");
    fail({ opensAt: "" }, "opensAt");
  });
});

describe("実施回の状態", () => {
  const open = "2026-12-15T00:00:00Z";
  const close = "2026-12-15T01:00:00Z";
  it("予定・受験期間中・終了", () => {
    expect(examStatus(open, close, Date.parse("2026-12-14T23:59:00Z"))).toBe("upcoming");
    expect(examStatus(open, close, Date.parse("2026-12-15T00:30:00Z"))).toBe("open");
    expect(examStatus(open, close, Date.parse("2026-12-15T01:00:00Z"))).toBe("closed");
  });
});

describe("成績 CSV", () => {
  const rows: ExamResultRow[] = [
    {
      user_id: "u1", attendance_no: 1, attempt_id: "a1", login_id: "26-1a-01", display_name: "=SUM(A1)", attempts_used: 2, submitted_count: 1,
      eval_rank: "A", effective_wpm: 55.2, wpm: 60, accuracy: 96, submitted_at: "2026-12-15T00:10:00Z", leave_count: 0,
      flags: ["paste", "mechanical"], other_flags: true,
    },
    {
      user_id: "u2", attempt_id: null, login_id: "26-1a-02", display_name: "未受験さん", attempts_used: 0, submitted_count: 0,
      eval_rank: null, effective_wpm: null, wpm: null, accuracy: null, submitted_at: null, leave_count: null, flags: [], other_flags: false,
    },
  ];
  const csv = examResultsCsv({ title: "期末", className: "1年A組", scorePolicy: "best" }, rows);
  it("BOM・見出し・日本時間・印の名前", () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("評定に使う記録,最高");
    expect(csv).toContain("出席番号,ニックネーム,ログインID,受験回数");
    expect(csv).toContain("1,'=SUM(A1),26-1a-01,2,1,A,55.2,60,96,2026/12/15 09:10,0,貼り付け / 打鍵間隔が一定,あり");
    expect(csv).toContain("\r\n,未受験さん,26-1a-02,0,0,未受験");
  });
  it("知らない印はそのまま", () => {
    expect(flagLabel("unknown")).toBe("unknown");
  });
});

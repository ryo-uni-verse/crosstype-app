/**
 * 間隔反復（DB の apply_srs と同じ規則。表示用の定義と、テストできる純粋関数）
 *   段階 1〜5 の次の復習まで: 1・3・7・14・30 日。段階 5 を「定着」とする
 *   クイズ形式でヒントなし・ミスなし → 復習日が来ていれば 1 段階上げる
 *   クイズ形式でミス・ヒント・途中終了 → 段階 1 に戻す
 *   学習形式 → 初めての問題だけ段階 1（段階は上げない）
 */
export const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const SRS_MAX_STAGE = 5;
export const REVIEW_SESSION_SIZE = 20;

export const SRS_STAGE_LABEL: Record<number, string> = {
  0: "未学習",
  1: "覚えはじめ",
  2: "段階 2",
  3: "段階 3",
  4: "段階 4",
  5: "定着",
};

export type SrsState = { stage: number; dueOn: string | null };

export type SrsOutcome = { isQuiz: boolean; failed: boolean };

/** 1 回のプレイの結果から次の状態を求める（today は日本時間の YYYY-MM-DD） */
export function nextSrsState(current: SrsState, outcome: SrsOutcome, today: string): SrsState {
  if (outcome.isQuiz && outcome.failed) return { stage: 1, dueOn: addDays(today, 1) };
  if (outcome.isQuiz) {
    const due = current.stage === 0 || current.dueOn === null || current.dueOn <= today;
    if (!due) return current;
    const stage = Math.min(SRS_MAX_STAGE, current.stage + 1);
    return { stage, dueOn: addDays(today, SRS_INTERVAL_DAYS[stage]) };
  }
  if (current.stage === 0) return { stage: 1, dueOn: addDays(today, 1) };
  return current;
}

/** YYYY-MM-DD に日数を足す（暦の上で数える） */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 日数の差（b − a） */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** 「次の復習: 明日」などの表示 */
export function dueLabel(dueOn: string | null, today: string): string {
  if (!dueOn) return "—";
  const d = daysBetween(today, dueOn);
  if (d <= 0) return "今日";
  if (d === 1) return "明日";
  return `${d}日後`;
}

/** 日本時間の今日（YYYY-MM-DD） */
export function jstToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
}

/** 単元の表示を「科目」と「単元」に分ける（「>」がなければ単元だけ） */
export function splitUnit(unit: string | null | undefined): { course: string | null; name: string } | null {
  if (!unit) return null;
  const i = unit.indexOf(">");
  if (i < 0) return { course: null, name: unit.trim() };
  return { course: unit.slice(0, i).trim(), name: unit.slice(i + 1).trim() };
}

export type RetentionCounts = {
  total: number;
  stages: [number, number, number, number, number, number];
  dueToday: number;
};

/** 定着率（段階 5 の問題の割合、0〜100） */
export function masteredRate(c: RetentionCounts): number {
  return c.total > 0 ? Math.round((c.stages[5] / c.total) * 100) : 0;
}

/** クラスの定着率（%、小数 1 桁）= 定着した問題の延べ数 ÷（生徒数 × 問題数） */
export function classMasteredRate(mastered: number, memberCount: number, totalQuestions: number): number {
  const denom = memberCount * totalQuestions;
  return denom > 0 ? Math.round((mastered / denom) * 1000) / 10 : 0;
}

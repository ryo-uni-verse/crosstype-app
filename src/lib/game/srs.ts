/**
 * 間隔反復（DB の apply_srs と同じ規則。表示用の定義と、テストできる純粋関数）
 *   段階 1〜4 の次の復習まで: 1・3・7・14 日。段階 5 =「卒業済み（定着済み）」で、復習には出ない
 *   クイズ形式（お題だけを見て思い出す）で
 *     ミス・途中終了          → 段階 1 に戻し、翌日に復習
 *     ヒントを使ってミスなし  → 段階は据え置き、翌日にもう一度（連続は 0 に戻す）
 *     ヒントなし・ミスなし    → 復習日（または初めて）なら 1 段階上げる（最大 4）。
 *                               復習日に 2 回続けば卒業。復習日より前なら変えない
 *   学習形式 → 初めての問題だけ段階 1（段階は上げない）
 *   学習形式のフェードアウト（8-B-2。fade はサーバーが段階から計算し直した値）
 *     お題だけ（2） → クイズと同じ
 *     頭文字（1）   → ミス = 段階 1・ヒント = 据え置き翌日・めくらずミスなし = 復習日なら 1 段階上げる（卒業の連続には数えない）
 *   卒業した問題は、どの形式で打っても変えない
 */
export const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 14] as const;
/** 卒業（定着済み）の段階 */
export const SRS_GRADUATED_STAGE = 5;
/** 卒業に必要な「復習日にヒントなし・ミスなし」の連続回数 */
export const SRS_GRADUATION_STREAK = 2;
/** 今日の復習は 1 日この問題数まで */
export const REVIEW_DAILY_LIMIT = 10;
/** 今日の復習で 1 回に出す新しい問題の上限 */
export const REVIEW_NEW_LIMIT = 3;

export const GRADUATED_LABEL = "卒業済み（定着済み）";

export const SRS_STAGE_LABEL: Record<number, string> = {
  0: "未学習",
  1: "覚えはじめ",
  2: "段階 2",
  3: "段階 3",
  4: "段階 4",
  5: GRADUATED_LABEL,
};

export type SrsState = { stage: number; dueOn: string | null; streak: number };

/** missed = ミスした・途中で終わった。hinted = ヒントを使った。fade = 学習形式で隠して出した度合い（省略 = 0） */
export type SrsOutcome = { isQuiz: boolean; missed: boolean; hinted: boolean; fade?: 0 | 1 | 2 };

/** 1 回のプレイの結果から次の状態を求める（today は日本時間の YYYY-MM-DD） */
export function nextSrsState(current: SrsState, outcome: SrsOutcome, today: string): SrsState {
  if (current.stage >= SRS_GRADUATED_STAGE) return current;
  const fade = outcome.isQuiz ? 0 : (outcome.fade ?? 0);
  const hidden = outcome.isQuiz || fade > 0;
  if (hidden && outcome.missed) return { stage: 1, dueOn: addDays(today, 1), streak: 0 };
  if (hidden && outcome.hinted) {
    return { stage: Math.max(current.stage, 1), dueOn: addDays(today, 1), streak: 0 };
  }
  const review = current.stage >= 1 && current.stage <= 4 && (current.dueOn === null || current.dueOn <= today);
  if (fade === 1) {
    if (!review) return current;
    const stage = Math.min(4, current.stage + 1);
    return { stage, dueOn: addDays(today, SRS_INTERVAL_DAYS[stage]), streak: current.streak };
  }
  if (outcome.isQuiz || fade === 2) {
    if (current.stage !== 0 && !review) return current;
    const streak = review ? Math.min(current.streak + 1, SRS_GRADUATION_STREAK) : 0;
    if (streak >= SRS_GRADUATION_STREAK) return { stage: SRS_GRADUATED_STAGE, dueOn: null, streak };
    const stage = Math.min(4, current.stage + 1);
    return { stage, dueOn: addDays(today, SRS_INTERVAL_DAYS[stage]), streak };
  }
  if (current.stage === 0) return { stage: 1, dueOn: addDays(today, 1), streak: current.streak };
  return current;
}

/** 今日の復習の進み具合（DB の review_day_status） */
export type ReviewDayStatus = {
  limit: number;
  answered: number;
  remaining: number;
  due: number;
  cleared: boolean;
};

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

/** 卒業率（卒業済み = 段階 5 の問題の割合、0〜100） */
export function masteredRate(c: RetentionCounts): number {
  return c.total > 0 ? Math.round((c.stages[5] / c.total) * 100) : 0;
}

/** クラスの卒業率（%、小数 1 桁）= 卒業した問題の延べ数 ÷（生徒数 × 問題数） */
export function classMasteredRate(mastered: number, memberCount: number, totalQuestions: number): number {
  const denom = memberCount * totalQuestions;
  return denom > 0 ? Math.round((mastered / denom) * 1000) / 10 : 0;
}

/**
 * 教科別習熟度（0〜100）= カバー率 × 50 + 定着率 × 50
 *   カバー率: その教科の公式問題（練習用）のうち、1 回以上取り組んだ割合
 *   定着率  : 取り組んだ回数のうち、ミス・ヒントなしで打ち切れた割合
 */
export type MasteryRow = {
  subject: string;
  totalQuestions: number;
  practicedQuestions: number;
  attempts: number;
  wrongAttempts: number;
};

export type Mastery = {
  coverage: number;
  retention: number;
  score: number;
};

export function masteryOf(row: MasteryRow): Mastery {
  const coverage = row.totalQuestions > 0 ? Math.min(1, row.practicedQuestions / row.totalQuestions) : 0;
  const retention = row.attempts > 0 ? Math.max(0, (row.attempts - row.wrongAttempts) / row.attempts) : 0;
  return {
    coverage: Math.round(coverage * 100),
    retention: Math.round(retention * 100),
    score: Math.round(coverage * 50 + retention * 50),
  };
}

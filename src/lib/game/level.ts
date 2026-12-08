/**
 * レベル計算（DB の public.level_for_xp と同じ式）
 *   Lv = floor(sqrt(xp / 50)) + 1
 *   Lv L に必要な累積 XP = 50 × (L - 1)^2
 */
export const XP_PER_LEVEL_UNIT = 50;

export function levelForXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(xp, 0) / XP_PER_LEVEL_UNIT)) + 1;
}

export function xpForLevel(level: number): number {
  return XP_PER_LEVEL_UNIT * Math.max(level - 1, 0) ** 2;
}

/** 現在レベル内の進捗（XP バー表示用） */
export function levelProgress(xp: number): {
  level: number;
  current: number;
  required: number;
  ratio: number;
} {
  const level = levelForXp(xp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const current = Math.max(xp, 0) - base;
  const required = next - base;
  return { level, current, required, ratio: required > 0 ? current / required : 0 };
}

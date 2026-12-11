import type { SubjectCode } from "@/lib/subjects";
import type { RpgDifficulty } from "./modes";

/**
 * RPG バトルの規則（純粋関数とデータ）。
 *   攻撃力   = 直近 3 秒の打鍵速度（KPM）から 1〜3 倍
 *   クリティカル = コンボが 10 の倍数に達した打鍵は 3 倍
 *   問題完了 = 攻撃力 × 5 の追加ダメージ
 *   被ダメージ = 一定間隔のモンスターの攻撃 ＋ ミス 1 回ごとの反撃
 */
export const PLAYER_MAX_HP = 100;
export const MISS_DAMAGE = 3;
export const CRITICAL_MULTIPLIER = 3;
export const QUESTION_CLEAR_MULTIPLIER = 5;
/** 攻撃力の計算に使う直近の時間幅 */
export const POWER_WINDOW_MS = 3_000;

export type MonsterSpec = {
  name: string;
  title: string;
  maxHp: number;
  /** 攻撃の間隔（ミリ秒） */
  attackIntervalMs: number;
  attackDamage: number;
};

const MONSTER_NAMES: Record<SubjectCode | "mixed", { name: string; title: string }> = {
  japanese: { name: "墨染めスライム", title: "古文書から生まれた" },
  math: { name: "証明ゴーレム", title: "公式で組み上がった" },
  english: { name: "スペルドラゴン", title: "綴りを喰らう" },
  science: { name: "フラスコキメラ", title: "実験室から逃げ出した" },
  social: { name: "埴輪ナイト", title: "古墳を守る" },
  info: { name: "バグワーム", title: "プログラムに潜む" },
  cross: { name: "ブリッジゴースト", title: "教科のすき間に棲む" },
  mixed: { name: "カオスキューブ", title: "全教科を混ぜ合わせた" },
};

const DIFFICULTY: Record<RpgDifficulty, { label: string; maxHp: number; attackIntervalMs: number; attackDamage: number }> = {
  easy: { label: "やさしい", maxHp: 120, attackIntervalMs: 9_000, attackDamage: 10 },
  normal: { label: "ふつう", maxHp: 220, attackIntervalMs: 8_000, attackDamage: 10 },
  hard: { label: "つよい", maxHp: 350, attackIntervalMs: 7_000, attackDamage: 12 },
};

export function difficultyLabel(difficulty: RpgDifficulty): string {
  return DIFFICULTY[difficulty].label;
}

export function monsterFor(subject: SubjectCode | null, difficulty: RpgDifficulty): MonsterSpec {
  const names = MONSTER_NAMES[subject ?? "mixed"];
  const d = DIFFICULTY[difficulty];
  return { ...names, maxHp: d.maxHp, attackIntervalMs: d.attackIntervalMs, attackDamage: d.attackDamage };
}

/** 攻撃力: 100 KPM で 1.0、200 KPM で 2.0、300 KPM 以上で 3.0（下限 1.0） */
export function attackPower(recentKpm: number): number {
  return Math.round(Math.min(3, Math.max(1, recentKpm / 100)) * 10) / 10;
}

/** 直近 POWER_WINDOW_MS の打鍵時刻から KPM を求める */
export function recentKpm(timestamps: readonly number[], now: number): number {
  const from = now - POWER_WINDOW_MS;
  const count = timestamps.filter((t) => t > from && t <= now).length;
  return (count * 60_000) / POWER_WINDOW_MS;
}

export function isCritical(combo: number): boolean {
  return combo > 0 && combo % 10 === 0;
}

/** 1 打鍵のダメージ */
export function keyDamage(power: number, combo: number): { damage: number; critical: boolean } {
  const critical = isCritical(combo);
  return { damage: Math.round(power * (critical ? CRITICAL_MULTIPLIER : 1)), critical };
}

/** 問題を打ち終えたときの追加ダメージ */
export function questionDamage(power: number): number {
  return Math.round(power * QUESTION_CLEAR_MULTIPLIER);
}

/** 経過時間 elapsedMs までに受けるはずのモンスターの攻撃回数 */
export function attacksDue(elapsedMs: number, intervalMs: number): number {
  return Math.max(0, Math.floor(elapsedMs / intervalMs));
}

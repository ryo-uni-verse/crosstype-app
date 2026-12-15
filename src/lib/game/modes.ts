import type { Enums } from "@/types/database";

/** 通常プレイのモード（評価テストは Phase 4 で別画面） */
export const GAME_MODES = ["score_attack", "precision", "rpg_battle", "endless", "weakness", "review"] as const;
/** 専用の画面から始めるモード（問題集の画面では選べない） */
export const DEDICATED_MODES = ["weakness", "review"] as const satisfies readonly GameMode[];
export type GameMode = (typeof GAME_MODES)[number];
export type PlayFormat = Enums<"play_format">;

export type ModeInfo = {
  name: string;
  /** 一言の説明（カード用） */
  tagline: string;
  description: string;
  /** 結果画面・ランキングで主に見る指標 */
  focus: string;
  /** XP 係数（DB の submit_play_session と同じ値） */
  xpRate: number;
};

export const MODE_INFO: Record<GameMode, ModeInfo> = {
  score_attack: {
    name: "計測モード",
    tagline: "制限時間内のスコアアタック",
    description: "60秒または120秒で、どれだけ正確に多く打てるかを競います。コンボが続くほど 1 打鍵の得点が上がります。",
    focus: "スコア・実効WPM",
    xpRate: 1.0,
  },
  precision: {
    name: "丁寧モード",
    tagline: "正確率 98% を目指す精度重視",
    description: "ミスをするとコンボが途切れ、得点が大きく減り、ライフが 1 つ減ります。ライフがなくなると終了です。",
    focus: "正確率・ノーミス問題数",
    xpRate: 1.3,
  },
  rpg_battle: {
    name: "RPGバトル",
    tagline: "速さが攻撃力になるバトル",
    description: "打鍵の速さが攻撃力、10 コンボごとにクリティカル。モンスターは一定時間ごとに攻撃してきて、ミスでもダメージを受けます。討伐すると、打った量に応じたボーナス XP（最大 30）。",
    focus: "討伐・与ダメージ",
    xpRate: 1.2,
  },
  endless: {
    name: "エンドレス",
    tagline: "時間無制限で知識を定着",
    description: "制限時間はありません。全問を繰り返し出題し、1 問ごとの初回正答率・ノーミス率をじっくり評価します。Esc でいつでも終了できます。",
    focus: "初回正答率・ノーミス率",
    xpRate: 1.1,
  },
  weakness: {
    name: "苦手克服",
    tagline: "あなたの苦手を自動で出題",
    description: "これまでのプレイから、ミス率が高いキー・反応が遅いキー・間違えた用語を集計し、それらを多く含む問題を重点的に出題します。",
    focus: "苦手キー・苦手用語",
    xpRate: 1.2,
  },
  review: {
    name: "今日の復習",
    tagline: "忘れかけた用語をクイズで復習",
    description:
      "復習日が来た用語を優先して、クイズ形式で出題します。ヒントなし・ミスなしで答えると次の復習までの間隔が延び（1→3→7→14日）、復習日に 2 回続くと卒業です。間違えると翌日にもう一度出題されます。",
    focus: "初回正答率・定着",
    xpRate: 1.0,
  },
};

export const FORMAT_INFO: Record<PlayFormat, { name: string; description: string }> = {
  learning: {
    name: "学習（表示打ち）",
    description:
      "用語・読み・解説を見ながら入力して、知識と指の動きを定着させます。覚えてきた用語は、記憶の段階に合わせて頭文字だけ・お題だけと答えを隠していきます（計測モード・RPG バトルは除く）。",
  },
  quiz: {
    name: "クイズ（想起打ち）",
    description: "定義やヒントだけを見て、答えの用語を思い出して入力します。Enter キーで段階的にヒントを表示できます。",
  },
};

export const TIME_LIMIT_OPTIONS = [60, 120] as const;
export const LIVES_OPTIONS = [1, 3, 5] as const;
export const RPG_DIFFICULTIES = ["easy", "normal", "hard"] as const;
export type RpgDifficulty = (typeof RPG_DIFFICULTIES)[number];

/** GameSession が扱うモード（評価テストは /test の専用画面から使う） */
export type SessionMode = GameMode | "evaluation";

/** プレイ開始時に決める設定 */
export type GameSettings<M extends SessionMode = GameMode> = {
  mode: M;
  format: PlayFormat;
  /** 出題数（null = 無制限に巡回） */
  questionLimit: number | null;
  /** 制限時間（秒。null = なし） */
  timeLimitSec: number | null;
  /** ライフ（丁寧モードのみ） */
  lives: number | null;
  rpgDifficulty: RpgDifficulty;
};

export function isDedicatedMode(mode: GameMode): boolean {
  return (DEDICATED_MODES as readonly GameMode[]).includes(mode);
}

export function isGameMode(value: unknown): value is GameMode {
  return typeof value === "string" && (GAME_MODES as readonly string[]).includes(value);
}

/** モードの既定設定。出題数はモードの性質で決める */
export function defaultSettings(mode: GameMode, totalQuestions: number, format: PlayFormat = "learning"): GameSettings {
  const base: GameSettings = {
    mode,
    format,
    questionLimit: null,
    timeLimitSec: null,
    lives: null,
    rpgDifficulty: "normal",
  };
  switch (mode) {
    case "score_attack":
      return { ...base, timeLimitSec: 60 };
    case "precision":
      return { ...base, lives: 3, questionLimit: Math.min(10, totalQuestions) };
    case "rpg_battle":
      return base;
    case "endless":
      return base;
    case "weakness":
      return { ...base, questionLimit: totalQuestions };
    case "review":
      return { ...base, format: "quiz", questionLimit: totalQuestions };
  }
}

/** 計測・RPG・エンドレスは問題を巡回する（時間・HP・中断で終わる） */
export function cyclesQuestions(settings: GameSettings): boolean {
  return settings.questionLimit === null;
}

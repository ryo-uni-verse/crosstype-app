/** 打鍵単位: 打鍵対象の pos から len 文字ぶんを、candidates のいずれかの綴りで打つ */
export type Unit = {
  len: number;
  candidates: readonly string[];
  /** ん/っ を次の単位と合成したもの（n 1 打・子音の重ね打ち・改行 + インデント） */
  compound: boolean;
};

export type InputKind = "romaji" | "english" | "code";

/** 表示の好み（利用者の打ち方から学習する） */
export type TypingPrefs = {
  /** ん の表示: 常に nn / 次が子音なら n 1 打 */
  nDisplay: "nn" | "n";
  /** っ の表示: 子音の重ね打ち / ltu / xtu */
  sokuon: "double" | "ltu" | "xtu";
  /** かな単位ごとに選ばれた綴り（例: { し: "shi" }） */
  choices: Readonly<Record<string, string>>;
};

export const DEFAULT_PREFS: TypingPrefs = { nDisplay: "nn", sokuon: "double", choices: {} };

export interface TypingGraph {
  readonly kind: InputKind;
  /** 正規化済みの打鍵対象（ローマ字モードはひらがな、それ以外はそのままの文字列） */
  readonly text: string;
  unitsAt(pos: number): readonly Unit[];
  /** pos 以降を打つときのおすすめの綴り（表示用。必ず受理される） */
  preferredFrom(pos: number, prefs: TypingPrefs): string;
}

export class UntypeableTextError extends Error {
  constructor(
    public readonly text: string,
    public readonly position: number,
  ) {
    super(`打鍵できない文字が含まれています: 「${text[position]}」（${position + 1}文字目）`);
    this.name = "UntypeableTextError";
  }
}

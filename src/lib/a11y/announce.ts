/**
 * タイピング画面の読み上げ文（スクリーンリーダー用）。
 * 1 打鍵ごとには読み上げず、出題・答え合わせ・ヒント・（設定で）ミスしたキーを短く伝える。
 */
import { answerLabel, formulaLabel, quizLabel, quizPrompt, type QuestionLayout } from "@/lib/game/question-kinds";
import { MAX_HINT_LEVEL, isQuizQuestion, maskAnswer } from "@/lib/game/quiz";

type Q = {
  displayText: string;
  readingKana: string | null;
  promptHint: string | null;
  explanation: string | null;
  inputType: "romaji" | "english" | "code";
  kind?: string;
  layout?: QuestionLayout;
};

/** 答えの読み上げ（化学式は下付き・上付きを言葉にする） */
const spokenAnswer = (q: Q) => (q.layout?.type === "formula" ? formulaLabel(q.displayText) : answerLabel(q));

const KEY_NAMES: Record<string, string> = {
  " ": "スペース",
  "\n": "エンター",
  "\t": "タブ",
  "-": "ハイフン",
  _: "アンダースコア",
  ".": "ピリオド",
  ",": "カンマ",
  ":": "コロン",
  ";": "セミコロン",
  "'": "シングルクォート",
  '"': "ダブルクォート",
  "(": "左かっこ",
  ")": "右かっこ",
  "[": "左角かっこ",
  "]": "右角かっこ",
  "{": "左波かっこ",
  "}": "右波かっこ",
  "=": "イコール",
  "+": "プラス",
  "*": "アスタリスク",
  "/": "スラッシュ",
  "\\": "バックスラッシュ",
  "#": "シャープ",
  "!": "エクスクラメーション",
  "?": "クエスチョン",
  "<": "小なり",
  ">": "大なり",
  "%": "パーセント",
  "&": "アンド",
  "|": "縦棒",
  "@": "アットマーク",
  "^": "キャレット",
  "~": "チルダ",
  "`": "バッククォート",
  $: "ドル",
};

/** キーの読み方（英字は大文字・小文字を区別して伝える） */
export function describeKey(key: string): string {
  if (KEY_NAMES[key]) return KEY_NAMES[key];
  if (/^[a-z]$/.test(key)) return key.toUpperCase();
  if (/^[A-Z]$/.test(key)) return `大文字の${key}`;
  return key;
}

/** 出題の読み上げ */
export function announceQuestion(q: Q, opts: { index: number; total: number | null; quiz: boolean; target: string }): string {
  const head = opts.total ? `第${opts.index + 1}問、全${opts.total}問。` : `第${opts.index + 1}問。`;
  if (opts.quiz && isQuizQuestion(q)) {
    const length = [...opts.target].length;
    const unit = q.inputType === "romaji" ? "読み" : "答え";
    const l = q.layout;
    const main = l?.type === "cloze" ? `${l.before}、空欄、${l.after}` : (quizPrompt(q).main ?? "");
    const chunks = l?.type === "reorder" ? `語群は ${l.chunks.join("、")}。` : "";
    return `${head}${quizLabel(q)} ${main}。${chunks}${unit}は${length}文字。`;
  }
  if (q.inputType === "romaji") {
    const reading = q.readingKana && q.readingKana !== q.displayText ? `、読み ${opts.target}` : "";
    return `${head}${q.displayText}${reading}。${q.promptHint ? `${q.promptHint}。` : ""}`;
  }
  if (q.inputType === "english") {
    return `${head}${q.promptHint ? `${q.promptHint}。` : ""}${opts.target}`;
  }
  const lines = opts.target.split("\n").length;
  return `${head}${q.promptHint ? `${q.promptHint}。` : ""}コード ${lines} 行。`;
}

/** 答え合わせの読み上げ（次の出題の前に続けて読む） */
export function announceAnswered(q: Q, opts: { firstTry: boolean; quiz: boolean }): string {
  if (opts.quiz && isQuizQuestion(q)) {
    if (opts.firstTry) return `初回正答、${spokenAnswer(q)}。`;
    const meaning = q.layout?.type === "cloze" ? null : q.promptHint;
    return `もう一度覚えよう。答えは ${spokenAnswer(q)}。${meaning ? `意味は ${meaning}。` : ""}`;
  }
  return opts.firstTry ? "ノーミス。" : "完了。";
}

/** ヒントが進んだときの読み上げ */
export function announceHint(q: Q, level: number, target: string, progress: number): string {
  if (level >= MAX_HINT_LEVEL) {
    const reading = q.inputType === "romaji" && target !== q.displayText ? `、読み ${target}` : "";
    return `答えは ${q.displayText}${reading}。`;
  }
  const masked = maskAnswer(target, level, progress);
  const visible = [...masked].findIndex((c) => c === "○");
  const shown = (visible === -1 ? masked : [...masked].slice(0, visible).join("")).trim();
  return shown ? `ヒント${level}。最初は ${shown}。` : `ヒント${level}。`;
}

/** 学習形式のフェードアウトで 1 文字めくったときの読み上げ（8-B-2） */
export function announceReveal(q: Q, shownChars: number, target: string): string {
  const chars = [...target];
  if (shownChars >= chars.length) {
    const reading = q.inputType === "romaji" && target !== q.displayText ? `、読み ${target}` : "";
    return `答えは ${q.displayText}${reading}。`;
  }
  return `ヒント。最初は ${chars.slice(0, shownChars).join("")}。`;
}

/** ミスしたときの読み上げ（設定で ON にしたときだけ） */
export function announceMiss(nextKey: string | null): string {
  return nextKey ? `ミス。次は ${describeKey(nextKey)}。` : "ミス。";
}

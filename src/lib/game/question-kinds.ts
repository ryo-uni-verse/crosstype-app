/**
 * 出題の形式ごとの見せ方（Phase 7-D）。DB の問題を、プレイ画面で使う形に整える純粋関数。
 *   年代    クイズでは「出来事 → 年」「年 → 出来事」のどちらかで出す（学習形式は「1543年 鉄砲伝来」をそのまま打つ）
 *   化学式  半角で打ち（H2O）、表示は下付き・上付き（H₂O）にする
 *   並べ替え 語群を並べ替えて見せ、正しい順の文を打つ
 *   穴埋め  ヒントの文の空欄に入る語を打つ
 *   説明文  お題と説明の型を見て、模範解答を写して打つ（クイズ形式でも答えを見せる）
 */
import {
  explainInfo,
  parseYear,
  reorderChunks,
  splitCloze,
  type ExplainTemplate,
  type QuestionKind,
} from "@/lib/questions/kinds";
import type { PlayFormat } from "./modes";
import type { GameQuestion } from "./session";

export type QuestionLayout =
  | { type: "formula" }
  /** to_year: 出来事を見て年を打つ／to_event: 年を見て出来事を打つ／both: 学習形式（両方を見て打つ） */
  | { type: "year"; direction: "to_year" | "to_event" | "both"; year: string; event: string; answer: string; context: string | null }
  /** chunks は並べ替えた語群、answerChunks は正しい順 */
  | { type: "reorder"; chunks: string[]; answerChunks: string[] }
  | { type: "cloze"; before: string; after: string; answer: string }
  | { type: "explain"; template: ExplainTemplate | null; keywords: string[] };

type Rand = () => number;

/** 形式に合わせて問題を整える（format はクイズ・学習のどちらで出すか） */
export function prepareQuestion(q: GameQuestion, format: PlayFormat, rand: Rand = Math.random): GameQuestion {
  const kind: QuestionKind = q.kind ?? "term";
  switch (kind) {
    case "formula":
      return { ...q, layout: { type: "formula" } };
    case "year":
      return prepareYear(q, format, rand);
    case "reorder": {
      const answerChunks = reorderChunks(q.displayText, q.extra);
      if (answerChunks.length < 2) return q;
      return { ...q, layout: { type: "reorder", chunks: shuffleNotSame(answerChunks, rand), answerChunks } };
    }
    case "cloze": {
      const parts = q.promptHint ? splitCloze(q.promptHint) : null;
      if (!parts) return q;
      return { ...q, layout: { type: "cloze", ...parts, answer: q.displayText } };
    }
    case "explain":
      return { ...q, layout: { type: "explain", ...explainInfo(q.extra) } };
    default:
      return q;
  }
}

export function prepareQuestions(questions: readonly GameQuestion[], format: PlayFormat, rand: Rand = Math.random): GameQuestion[] {
  return questions.map((q) => prepareQuestion(q, format, rand));
}

function prepareYear(q: GameQuestion, format: PlayFormat, rand: Rand): GameQuestion {
  const y = parseYear(q.displayText, q.inputType === "romaji" ? q.readingKana : null);
  if (!y) return q;
  const base = { year: y.year, event: y.event, answer: q.displayText, context: q.promptHint };
  // 学習形式・ヒントのない問題は、年と出来事をまとめて打つ
  if (format !== "quiz" || !q.promptHint) return { ...q, layout: { type: "year", direction: "both", ...base } };
  const canAskEvent = q.inputType !== "romaji" || y.eventReading !== null;
  if (canAskEvent && rand() < 0.5) {
    return {
      ...q,
      displayText: y.event,
      readingKana: q.inputType === "romaji" ? y.eventReading : null,
      layout: { type: "year", direction: "to_event", ...base },
    };
  }
  // 年は半角数字で打つ
  return { ...q, displayText: y.year, readingKana: null, inputType: "english", layout: { type: "year", direction: "to_year", ...base } };
}

/** 元の順と同じにならないように並べ替える（語が全部同じなら元のまま） */
function shuffleNotSame<T>(items: readonly T[], rand: Rand): T[] {
  for (let tries = 0; tries < 10; tries++) {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.some((v, i) => v !== items[i])) return a;
  }
  return [...items].reverse();
}

type Shown = Pick<GameQuestion, "displayText" | "promptHint" | "layout">;

/** 答え合わせ・振り返りに出す答え（年代は「1543年 鉄砲伝来」、穴埋めは空欄を埋めた文） */
export function answerLabel(q: Shown): string {
  const l = q.layout;
  if (l?.type === "year") return l.answer;
  if (l?.type === "cloze") return `${l.before}${l.answer}${l.after}`;
  return q.displayText;
}

/** クイズで出題の上に出す問いかけ */
export function quizLabel(q: Shown): string {
  const l = q.layout;
  switch (l?.type) {
    case "formula":
      return "化学式は？";
    case "year":
      return l.direction === "to_event" ? `${l.year}年の出来事は？` : "何年？";
    case "reorder":
      return "正しい順に並べて打とう";
    case "cloze":
      return "空欄に入る語は？";
    default:
      return "この用語は？";
  }
}

/** クイズで大きく出すお題（年 → 出来事・出来事 → 年 で変わる） */
export function quizPrompt(q: Shown): { main: string | null; sub: string | null } {
  const l = q.layout;
  if (l?.type === "year" && l.direction === "to_year") return { main: l.event, sub: l.context };
  if (l?.type === "cloze") return { main: null, sub: null };
  return { main: q.promptHint, sub: null };
}

export type FormulaPart = { text: string; kind: "base" | "sub" | "sup" };

/**
 * 化学式の表示（半角で書いたものを下付き・上付きに分ける）
 *   H2O → H, 2(下), O ／ SO4^2- → SO, 4(下), 2-(上) ／ NH4+ → NH, 4(下), +(上) ／ 2H2 → 2, H, 2(下)
 */
export function formulaParts(formula: string): FormulaPart[] {
  const out: FormulaPart[] = [];
  const push = (text: string, kind: FormulaPart["kind"]) => {
    const last = out.at(-1);
    if (last && last.kind === kind) last.text += text;
    else out.push({ text, kind });
  };
  const chars = [...formula];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const prev = chars[i - 1] ?? "";
    if (c === "^") {
      // ^ の後ろは価数（数字と + -）
      let j = i + 1;
      while (j < chars.length && /[0-9+-]/.test(chars[j])) j++;
      if (j > i + 1) push(chars.slice(i + 1, j).join(""), "sup");
      i = j - 1;
      continue;
    }
    if (/[0-9]/.test(c) && /[A-Za-z)]/.test(prev)) {
      push(c, "sub");
      continue;
    }
    // 式の終わりの + / -（NH4+・Cl-）は価数
    if ((c === "+" || c === "-") && /^[+-]*$/.test(chars.slice(i).join("")) && /[A-Za-z0-9)]/.test(prev)) {
      push(c, "sup");
      continue;
    }
    push(c, "base");
  }
  return out;
}

/** 読み上げ用（H2O →「H 2 O」のままだと分かりにくいので、下付き・上付きを言葉にする） */
export function formulaLabel(formula: string): string {
  return formulaParts(formula)
    .map((p) => (p.kind === "sub" ? `下付き${p.text}` : p.kind === "sup" ? `上付き${p.text}` : p.text))
    .join(" ");
}

/** 並べ替え: 打ち終えた文字数から、使い終えた語群（正しい順で何個目まで）を数える */
export function reorderUsed(answerChunks: readonly string[], progress: number): number {
  let pos = 0;
  let used = 0;
  for (const c of answerChunks) {
    pos += c.length;
    if (progress >= pos) used++;
    else break;
    pos += 1; // 区切りの空白
  }
  return used;
}

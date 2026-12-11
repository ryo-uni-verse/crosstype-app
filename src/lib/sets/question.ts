import { z } from "zod";
import { buildGraph, type InputKind } from "@/lib/typing";
import { katakanaToHiragana } from "@/lib/typing/romaji/normalize";

/** 問題集の上限（DB の save_question_set と同じ） */
export const MAX_QUESTIONS = 500;

export const INPUT_TYPES = ["romaji", "english", "code"] as const satisfies readonly InputKind[];
export const INPUT_TYPE_LABEL: Record<InputKind, string> = { romaji: "かな（ローマ字）", english: "英字", code: "コード" };

/** DB の questions_romaji_needs_kana と同じ条件 */
export const KANA_RE = /^[ぁ-ゖゝゞー、。・「」！？!?,.0-9A-Za-z ]{1,200}$/;

/** 編集中の 1 問（id は既存の問題だけ） */
export type QuestionDraft = {
  id?: string;
  display_text: string;
  reading_kana: string;
  input_type: InputKind;
  prompt_hint: string;
  explanation: string;
  /** null = 長さから自動 */
  difficulty: number | null;
  /** 単元（「科目 > 単元」の形を推奨。空 = なし） */
  unit: string;
};

export const MAX_UNIT_LENGTH = 60;

export const emptyDraft = (input_type: InputKind = "romaji"): QuestionDraft => ({
  display_text: "",
  reading_kana: "",
  input_type,
  prompt_hint: "",
  explanation: "",
  difficulty: null,
  unit: "",
});

/** 打鍵対象の長さから難易度を付ける（かなは 1 文字 ≒ 2 打鍵） */
export function autoDifficulty(length: number, inputType: InputKind): number {
  const keystrokes = inputType === "romaji" ? length * 2 : length;
  if (keystrokes <= 8) return 1;
  if (keystrokes <= 16) return 2;
  if (keystrokes <= 26) return 3;
  if (keystrokes <= 40) return 4;
  return 5;
}

/** 保存する形に整える（前後の空白・カタカナの読み・コード以外の改行） */
export function normalizeDraft(q: QuestionDraft): QuestionDraft {
  const isCode = q.input_type === "code";
  return {
    ...q,
    display_text: isCode ? q.display_text.replace(/\r\n?/g, "\n").replace(/\s+$/, "") : q.display_text.trim(),
    reading_kana: q.input_type === "romaji" ? katakanaToHiragana(q.reading_kana.trim()) : "",
    prompt_hint: q.prompt_hint.trim(),
    explanation: q.explanation.trim(),
    unit: (q.unit ?? "").replace(/\s+/g, " ").trim(),
  };
}

/** 1 問の検証。問題なければ null、あれば理由 */
export function validateDraft(raw: QuestionDraft): string | null {
  const q = normalizeDraft(raw);
  if (!q.display_text) return "問題（表示）を入力してください";
  if ([...q.display_text].length > 500) return "問題（表示）は 500 文字以内にしてください";
  if (q.prompt_hint.length > 1000 || q.explanation.length > 1000) return "ヒント・解説は 1000 文字以内にしてください";
  if (q.unit.length > MAX_UNIT_LENGTH) return `単元は ${MAX_UNIT_LENGTH} 文字以内にしてください`;
  if (q.input_type === "romaji") {
    if (!q.reading_kana) return "読み（ひらがな）を入力してください";
    if (!KANA_RE.test(q.reading_kana)) return "読みに使えない文字があります（ひらがな・ー・、。・「」！？・英数字のみ）";
  }
  try {
    buildGraph(q.input_type === "romaji" ? q.reading_kana : q.display_text, q.input_type, { autoIndent: true });
  } catch {
    return q.input_type === "romaji"
      ? "読みにローマ字で打てない文字があります"
      : "キーボードで打てない文字（全角文字など）が含まれています";
  }
  return null;
}

export function difficultyOf(raw: QuestionDraft): number {
  const q = normalizeDraft(raw);
  if (q.difficulty !== null) return q.difficulty;
  const target = q.input_type === "romaji" ? q.reading_kana : q.display_text;
  return autoDifficulty([...target].length, q.input_type);
}

/** Server Action が受け取る形 */
export const draftSchema = z.object({
  id: z.guid().optional(),
  display_text: z.string().max(2000),
  reading_kana: z.string().max(1000),
  input_type: z.enum(INPUT_TYPES),
  prompt_hint: z.string().max(2000),
  explanation: z.string().max(2000),
  difficulty: z.number().int().min(1).max(5).nullable(),
  unit: z.string().max(200).default(""),
});

export const draftsSchema = z.array(draftSchema).max(MAX_QUESTIONS);

/** save_question_set に渡す行 */
export function toDbRow(raw: QuestionDraft) {
  const q = normalizeDraft(raw);
  return {
    id: q.id,
    display_text: q.display_text,
    reading_kana: q.input_type === "romaji" ? q.reading_kana : null,
    input_type: q.input_type,
    prompt_hint: q.prompt_hint || null,
    explanation: q.explanation || null,
    difficulty: difficultyOf(q),
    unit: q.unit || null,
  };
}

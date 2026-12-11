import type { Enums } from "@/types/database";

export type QuestionKind = Enums<"question_kind">;
export type QuestionStatus = Enums<"question_status">;
export type QuestionOrigin = Enums<"question_origin">;

export const QUESTION_KINDS: readonly QuestionKind[] = ["term", "year", "formula", "sentence", "reorder", "cloze", "explain", "code"];

export const KIND_LABEL: Record<QuestionKind, string> = {
  term: "用語",
  year: "年代",
  formula: "化学式",
  sentence: "例文",
  reorder: "並べ替え",
  cloze: "穴埋め",
  explain: "説明文",
  code: "コード",
};

/** 出題の画面がまだ専用になっていない形式（7-D で対応。今は通常のタイピング問題として出る） */
export const KINDS_PENDING_UI: readonly QuestionKind[] = ["reorder", "cloze", "explain"];

export const STATUS_LABEL: Record<QuestionStatus, string> = {
  draft: "下書き",
  review: "確認待ち",
  published: "公開",
  suspended: "停止",
};

export const ORIGIN_LABEL: Record<QuestionOrigin, string> = {
  teacher: "先生",
  ai_draft: "AI 下書き",
  legacy: "既存",
};

/** 化学式は外付けキーボードでそのまま打てる半角英数字と記号だけ（例: H2O, CO2, NH4+, SO4^2-）。DB の questions_formula_ascii と同じ */
export const FORMULA_RE = /^[A-Za-z0-9()+\-^. ]{1,60}$/;

/** 問題の key（DB の CHECK と同じ） */
export const QUESTION_KEY_RE = /^[a-z0-9][a-z0-9._#/-]{0,119}$/;

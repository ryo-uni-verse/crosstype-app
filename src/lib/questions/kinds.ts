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

// ---------------------------------------------------------------------------
// 形式ごとの書き方（Phase 7-D）。CSV 取り込み・seed・プレイ画面で同じ規則を使う
// （scripts/build-seed.mts からも読むので、このファイルは相対 import 以外を実行時に使わない）
// ---------------------------------------------------------------------------

/** 年代: 問題は「1543年 鉄砲伝来」、読みは「1543ねん てっぽうでんらい」の形 */
const YEAR_DISPLAY_RE = /^(\d{1,4})年[\s\u3000]*(\S.*)$/;
const YEAR_READING_RE = /^(\d{1,4})ねん[\s\u3000]*(\S.*)$/;

export type YearParts = { year: string; event: string; eventReading: string | null };

export function parseYear(display: string, reading: string | null): YearParts | null {
  const d = YEAR_DISPLAY_RE.exec(display.trim());
  if (!d) return null;
  const r = reading ? YEAR_READING_RE.exec(reading.trim()) : null;
  return { year: d[1], event: d[2].trim(), eventReading: r && r[1] === d[1] ? r[2].trim() : null };
}

/** 穴埋めの空欄（ヒントの文の中に 1 つだけ書く）: ( ) / （ ） / ___ */
const CLOZE_BLANK_RE = /\(\s*\)|（[\s\u3000]*）|_{2,}|＿{2,}/g;

export function splitCloze(sentence: string): { before: string; after: string } | null {
  const matches = [...sentence.matchAll(CLOZE_BLANK_RE)];
  if (matches.length !== 1) return null;
  const m = matches[0];
  return { before: sentence.slice(0, m.index), after: sentence.slice(m.index! + m[0].length) };
}

/** 並べ替えの語群: 追加情報の chunks（["look forward", "to", ...]）か、問題を空白で区切ったもの */
export function reorderChunks(display: string, extra: unknown): string[] {
  const chunks = (extra as { chunks?: unknown } | null)?.chunks;
  if (Array.isArray(chunks) && chunks.every((c) => typeof c === "string")) return chunks.map((c) => c.trim()).filter(Boolean);
  return display.trim().split(/\s+/);
}

export const EXPLAIN_TEMPLATES = ["define", "compare", "cause", "procedure", "evidence"] as const;
export type ExplainTemplate = (typeof EXPLAIN_TEMPLATES)[number];

export const EXPLAIN_TEMPLATE_LABEL: Record<ExplainTemplate, string> = {
  define: "定義する",
  compare: "比較する",
  cause: "因果を説明する",
  procedure: "手順を説明する",
  evidence: "根拠を示す",
};

/** 説明の型（画面に出す文の形） */
export const EXPLAIN_TEMPLATE_PATTERN: Record<ExplainTemplate, string> = {
  define: "〇〇とは、△△である。",
  compare: "Aは〜であるのに対し、Bは〜である。",
  cause: "〜ため、〜となる。",
  procedure: "まず〜し、次に〜し、最後に〜する。",
  evidence: "〜と考える。なぜなら〜からである。",
};

export function explainInfo(extra: unknown): { template: ExplainTemplate | null; keywords: string[] } {
  const e = (extra ?? {}) as { template?: unknown; keywords?: unknown };
  const template = EXPLAIN_TEMPLATES.find((t) => t === e.template) ?? null;
  const keywords = Array.isArray(e.keywords) ? e.keywords.filter((k): k is string => typeof k === "string" && k.length > 0) : [];
  return { template, keywords };
}

export type KindCheckInput = {
  kind: QuestionKind;
  display: string;
  reading: string | null;
  input: "romaji" | "english" | "code";
  hint: string;
  extra: unknown;
};

/** 形式ごとの書き方を確かめる（errors があれば取り込めない） */
export function checkKind({ kind, display, reading, input, hint, extra }: KindCheckInput): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  switch (kind) {
    case "formula":
      if (input !== "english" || !FORMULA_RE.test(display)) {
        errors.push(`化学式は半角英数字で、入力を「英字」にしてください（例: H2O、SO4^2-）: ${display}`);
      }
      break;
    case "year": {
      const y = parseYear(display, input === "romaji" ? reading : null);
      if (!y) errors.push(`年代は「1543年 鉄砲伝来」のように、年・「年」・出来事の順に書いてください: ${display}`);
      else if (input === "romaji" && !y.eventReading) {
        warnings.push("読みが「1543ねん てっぽうでんらい」の形ではないため、クイズでは「出来事 → 年」の向きだけで出題します");
      }
      break;
    }
    case "reorder": {
      if (input !== "english") errors.push("並べ替えは入力を「英字」にしてください");
      const chunks = reorderChunks(display, extra);
      const norm = (t: string) => t.trim().replace(/\s+/g, " ");
      if (chunks.length < 2 || chunks.length > 12) errors.push("並べ替えの語群は 2〜12 個にしてください");
      else if (norm(chunks.join(" ")) !== norm(display)) errors.push("追加情報の chunks を順につなぐと、問題（正しい文）と同じになるようにしてください");
      break;
    }
    case "cloze":
      if (!splitCloze(hint)) errors.push("穴埋めはヒントに空欄のある文を書き、空欄を ( ) か ___ で 1 つだけ示してください");
      break;
    case "explain": {
      const e = (extra ?? {}) as { template?: unknown; keywords?: unknown };
      if (e.template !== undefined && !EXPLAIN_TEMPLATES.some((t) => t === e.template)) {
        errors.push(`説明の型（template）は ${EXPLAIN_TEMPLATES.join(" / ")} のどれかにしてください`);
      }
      const { keywords } = explainInfo(extra);
      // キーワードは必須（将来「自由記述」でキーワードを含むかを判定できるように。7-E）
      if (keywords.length === 0) errors.push("説明文にはキーワード（追加情報の keywords）を 1 つ以上書いてください（模範解答の大事な語）");
      else if (keywords.length > 6) errors.push("キーワードは 6 個までにしてください");
      const missing = keywords.filter((k) => !display.includes(k));
      if (missing.length > 0) errors.push(`キーワードが模範解答に入っていません: ${missing.join("・")}`);
      if ([...display].length > 100) warnings.push("説明文が長めです（1〜2 文・100 字以内を目安に）");
      break;
    }
    default:
      break;
  }
  return { errors, warnings };
}

/** ヒントに答えがそのまま入っていないかを確かめる形式か（穴埋めはヒントが文そのものなので確かめない） */
export const checksHintLeak = (kind: QuestionKind) => kind !== "code" && kind !== "cloze";

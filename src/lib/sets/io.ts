import { toCsv } from "@/lib/csv";
import type { InputKind } from "@/lib/typing";
import { MAX_QUESTIONS, type QuestionDraft } from "./question";

/**
 * 問題集の一括インポート・エクスポート。
 *   CSV : 見出し行あり。display_text, reading_kana, input_type, prompt_hint, explanation, difficulty, unit
 *         （日本語の見出し 問題, 読み, 入力種別, ヒント, 解説, 難易度, 単元 も可。unit 列はなくてもよい）
 *   JSON: シードと同じ形 { title, subject, description, questions: [{ display, reading, inputType, hint, explanation, difficulty, unit }] }
 *         または questions の配列だけ
 */
export const CSV_HEADER = ["display_text", "reading_kana", "input_type", "prompt_hint", "explanation", "difficulty", "unit"] as const;

const HEADER_ALIASES: Record<string, (typeof CSV_HEADER)[number]> = {
  display_text: "display_text",
  display: "display_text",
  問題: "display_text",
  表示: "display_text",
  reading_kana: "reading_kana",
  reading: "reading_kana",
  読み: "reading_kana",
  よみ: "reading_kana",
  input_type: "input_type",
  inputtype: "input_type",
  type: "input_type",
  入力種別: "input_type",
  種別: "input_type",
  prompt_hint: "prompt_hint",
  hint: "prompt_hint",
  ヒント: "prompt_hint",
  explanation: "explanation",
  解説: "explanation",
  difficulty: "difficulty",
  難易度: "difficulty",
  unit: "unit",
  単元: "unit",
};

const TYPE_ALIASES: Record<string, InputKind> = {
  romaji: "romaji",
  かな: "romaji",
  ローマ字: "romaji",
  "かな（ローマ字）": "romaji",
  english: "english",
  英字: "english",
  英語: "english",
  code: "code",
  コード: "code",
};

export type ImportResult = { drafts: QuestionDraft[]; errors: string[] };

/** RFC 4180 の CSV を行の配列に（引用符内のカンマ・改行・"" に対応） */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** 入力種別が書かれていないとき: 読みがあれば かな、改行があればコード、それ以外は英字 */
function inferType(display: string, reading: string): InputKind {
  if (reading.trim()) return "romaji";
  return display.includes("\n") ? "code" : "english";
}

function toDraft(
  v: {
    display?: unknown;
    reading?: unknown;
    type?: unknown;
    hint?: unknown;
    explanation?: unknown;
    difficulty?: unknown;
    unit?: unknown;
  },
  line: string,
  errors: string[],
): QuestionDraft | null {
  const str = (x: unknown) => (typeof x === "string" ? x : typeof x === "number" ? String(x) : "");
  const display = str(v.display);
  const reading = str(v.reading);
  if (!display.trim()) {
    errors.push(`${line}: 問題（display_text）が空なので読み飛ばしました`);
    return null;
  }
  const typeText = str(v.type).trim().toLowerCase();
  let input_type = inferType(display, reading);
  if (typeText) {
    const t = TYPE_ALIASES[typeText] ?? TYPE_ALIASES[str(v.type).trim()];
    if (!t) errors.push(`${line}: 入力種別「${str(v.type)}」が分からないので「${input_type}」にしました`);
    else input_type = t;
  }
  const dText = str(v.difficulty).trim();
  let difficulty: number | null = null;
  if (dText) {
    const d = Number(dText);
    if (Number.isInteger(d) && d >= 1 && d <= 5) difficulty = d;
    else errors.push(`${line}: 難易度「${dText}」は 1〜5 ではないので自動にしました`);
  }
  return {
    display_text: display,
    reading_kana: reading,
    input_type,
    prompt_hint: str(v.hint),
    explanation: str(v.explanation),
    difficulty,
    unit: str(v.unit),
  };
}

function limit(result: ImportResult): ImportResult {
  if (result.drafts.length > MAX_QUESTIONS) {
    result.errors.push(`${MAX_QUESTIONS} 問を超えた分（${result.drafts.length - MAX_QUESTIONS} 問）は読み込みませんでした`);
    result.drafts = result.drafts.slice(0, MAX_QUESTIONS);
  }
  return result;
}

export function importCsv(text: string): ImportResult {
  const rows = parseCsv(text);
  const errors: string[] = [];
  if (rows.length === 0) return { drafts: [], errors: ["CSV が空です"] };
  const header = rows[0].map((h) => HEADER_ALIASES[h.trim().toLowerCase()] ?? HEADER_ALIASES[h.trim()]);
  const hasHeader = header.includes("display_text");
  const columns = hasHeader ? header : [...CSV_HEADER];
  if (!hasHeader) errors.push("見出し行がないので、列の順を display_text, reading_kana, input_type, prompt_hint, explanation, difficulty, unit とみなしました");
  const drafts: QuestionDraft[] = [];
  rows.slice(hasHeader ? 1 : 0).forEach((r, i) => {
    const get = (k: (typeof CSV_HEADER)[number]) => {
      const idx = columns.indexOf(k);
      // 書き出し時に数式よけで付けた先頭の ' を外す
      return idx >= 0 ? r[idx]?.replace(/^'(?=[=+\-@])/, "") : undefined;
    };
    const d = toDraft(
      {
        display: get("display_text"),
        reading: get("reading_kana"),
        type: get("input_type"),
        hint: get("prompt_hint"),
        explanation: get("explanation"),
        difficulty: get("difficulty"),
        unit: get("unit"),
      },
      `${i + (hasHeader ? 2 : 1)} 行目`,
      errors,
    );
    if (d) drafts.push(d);
  });
  return limit({ drafts, errors });
}

export type JsonSet = { title?: string; subject?: string; description?: string; inputType?: string; questions: unknown[] };

export function importJson(text: string): ImportResult & { meta?: Omit<JsonSet, "questions"> } {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^﻿/, ""));
  } catch {
    return { drafts: [], errors: ["JSON として読み込めませんでした"] };
  }
  const set = (Array.isArray(data) ? { questions: data } : data) as Partial<JsonSet> | null;
  if (!set || !Array.isArray(set.questions)) return { drafts: [], errors: ["questions の配列が見つかりません"] };
  const errors: string[] = [];
  const drafts: QuestionDraft[] = [];
  set.questions.forEach((q, i) => {
    if (typeof q !== "object" || q === null) {
      errors.push(`${i + 1} 問目: 形式が正しくないので読み飛ばしました`);
      return;
    }
    const o = q as Record<string, unknown>;
    const d = toDraft(
      {
        display: o.display ?? o.display_text,
        reading: o.reading ?? o.reading_kana,
        type: o.inputType ?? o.input_type ?? set.inputType,
        hint: o.hint ?? o.prompt_hint,
        explanation: o.explanation,
        difficulty: o.difficulty,
        unit: o.unit,
      },
      `${i + 1} 問目`,
      errors,
    );
    if (d) drafts.push(d);
  });
  const { title, subject, description } = set;
  return { ...limit({ drafts, errors }), meta: { title, subject, description } };
}

export function importFile(name: string, text: string): ImportResult {
  return /\.json$/i.test(name) || /^\s*[[{]/.test(text) ? importJson(text) : importCsv(text);
}

export type ExportQuestion = {
  display_text: string;
  reading_kana: string | null;
  input_type: InputKind;
  prompt_hint: string | null;
  explanation: string | null;
  difficulty: number;
  unit?: string | null;
};

export function exportCsv(questions: readonly ExportQuestion[]): string {
  return toCsv(
    CSV_HEADER,
    questions.map((q) => [q.display_text, q.reading_kana, q.input_type, q.prompt_hint, q.explanation, q.difficulty, q.unit ?? null]),
  );
}

export function exportJson(
  set: { title: string; subject: string; description: string },
  questions: readonly ExportQuestion[],
): string {
  return (
    JSON.stringify(
      {
        title: set.title,
        subject: set.subject,
        description: set.description,
        questions: questions.map((q) => ({
          display: q.display_text,
          ...(q.reading_kana ? { reading: q.reading_kana } : {}),
          inputType: q.input_type,
          ...(q.prompt_hint ? { hint: q.prompt_hint } : {}),
          ...(q.explanation ? { explanation: q.explanation } : {}),
          difficulty: q.difficulty,
          ...(q.unit ? { unit: q.unit } : {}),
        })),
      },
      null,
      2,
    ) + "\n"
  );
}

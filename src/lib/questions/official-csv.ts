/**
 * 公式問題の CSV 取り込み・書き出し（Phase 7-B）。
 *
 * 取り込みは「全件を検証 → 差分を確認 → 反映」の順。検証に 1 件でもエラーがあれば反映しない。
 *   見出し: キー, 単元, 形式, 問題, 読み, 入力, ヒント, 解説, 難易度, 作成, 出典, 追加情報（英語の見出しも可）
 *   - キー: 空なら新しい問題（反映時に key を付ける）。書き出した CSV のキーを残せば同じ問題の修正になる
 *   - 単元: 単元 ID・単元名・「科目 > 単元」のどれでもよい（選んだ科目の単元だけ）
 *   - 状態の列は書き出し専用（取り込みでは無視）
 */
import { toCsv } from "@/lib/csv";
import { parseCsv } from "@/lib/sets/io";
import { difficultyOf, normalizeDraft, validateDraft, type QuestionDraft } from "@/lib/sets/question";
import type { InputKind } from "@/lib/typing";
import {
  checkKind,
  checksHintLeak,
  KIND_LABEL,
  ORIGIN_LABEL,
  QUESTION_KEY_RE,
  STATUS_LABEL,
  type QuestionKind,
  type QuestionOrigin,
  type QuestionStatus,
} from "./kinds";

export const MAX_IMPORT_ROWS = 2000;

export const OFFICIAL_CSV_HEADER = [
  "キー",
  "単元",
  "形式",
  "問題",
  "読み",
  "入力",
  "ヒント",
  "解説",
  "難易度",
  "作成",
  "出典",
  "追加情報",
  "状態",
] as const;

type Field =
  | "key"
  | "unit"
  | "kind"
  | "display"
  | "reading"
  | "input"
  | "hint"
  | "explanation"
  | "difficulty"
  | "origin"
  | "source"
  | "extra"
  | "status";

const HEADER: Record<string, Field> = {
  キー: "key",
  key: "key",
  単元: "unit",
  unit: "unit",
  unit_id: "unit",
  形式: "kind",
  kind: "kind",
  問題: "display",
  表示: "display",
  display: "display",
  display_text: "display",
  読み: "reading",
  reading: "reading",
  reading_kana: "reading",
  入力: "input",
  入力種別: "input",
  input_type: "input",
  ヒント: "hint",
  hint: "hint",
  prompt_hint: "hint",
  解説: "explanation",
  explanation: "explanation",
  難易度: "difficulty",
  difficulty: "difficulty",
  作成: "origin",
  origin: "origin",
  出典: "source",
  source: "source",
  追加情報: "extra",
  extra: "extra",
  状態: "status",
  status: "status",
};

const KIND_ALIASES: Record<string, QuestionKind> = Object.fromEntries([
  ...Object.entries(KIND_LABEL).flatMap(([k, label]) => [
    [k, k],
    [label, k],
  ]),
  ["例文・構文", "sentence"],
  ["構文", "sentence"],
  ["年号", "year"],
  ["プログラム", "code"],
]) as Record<string, QuestionKind>;

const INPUT_ALIASES: Record<string, InputKind> = {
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

const ORIGIN_ALIASES: Record<string, Exclude<QuestionOrigin, "legacy">> = {
  teacher: "teacher",
  先生: "teacher",
  教員: "teacher",
  ai_draft: "ai_draft",
  ai: "ai_draft",
  "ai 下書き": "ai_draft",
  ai下書き: "ai_draft",
};

export type CourseUnits = {
  courseId: string;
  courseName: string;
  units: ReadonlyArray<{ id: string; name: string }>;
};

/** 反映する 1 問（import_official_questions に渡す形） */
export type ImportRow = {
  line: number;
  /** CSV にキーがなかった（新しい問題） */
  isNew: boolean;
  key: string;
  unit_id: string;
  kind: QuestionKind;
  display_text: string;
  reading_kana: string | null;
  prompt_hint: string | null;
  explanation: string | null;
  input_type: InputKind;
  difficulty: number;
  origin: Exclude<QuestionOrigin, "legacy">;
  source: string | null;
  extra: Record<string, unknown>;
};

export type Issue = { line: number; message: string };

export type ParseResult = { rows: ImportRow[]; errors: Issue[]; warnings: Issue[] };

const randomKeyPart = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join("");

/** 新しい問題の key（科目 ID/ランダム）。取り込むときに付ける */
export const newQuestionKey = (courseId: string) => `${courseId}/${randomKeyPart()}${randomKeyPart()}`;

function resolveUnit(ref: string, course: CourseUnits): string | null {
  const r = ref.replace(/\s+/g, " ").trim();
  if (!r) return null;
  for (const u of course.units) {
    if (u.id === r || u.name === r || `${course.courseName} > ${u.name}` === r) return u.id;
  }
  return null;
}

/** CSV を読み、1 行ずつ検証する（DB に問い合わせない検証だけ） */
export function parseOfficialCsv(text: string, course: CourseUnits): ParseResult {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const rows: ImportRow[] = [];
  const table = parseCsv(text);
  if (table.length === 0) return { rows, errors: [{ line: 1, message: "CSV が空です" }], warnings };

  const header = table[0].map((h) => HEADER[h.trim()] ?? HEADER[h.trim().toLowerCase()]);
  if (!header.includes("display") || !header.includes("unit")) {
    return {
      rows,
      errors: [{ line: 1, message: "1 行目に見出し（少なくとも「単元」「問題」）が必要です。書き出した CSV かひな形を使ってください" }],
      warnings,
    };
  }
  const body = table.slice(1);
  if (body.length > MAX_IMPORT_ROWS) {
    return { rows, errors: [{ line: 1, message: `一度に取り込めるのは ${MAX_IMPORT_ROWS} 問までです（${body.length} 問あります）` }], warnings };
  }

  const seenKeys = new Map<string, number>();
  const seenDisplay = new Map<string, number>();

  body.forEach((cells, i) => {
    const line = i + 2;
    const get = (f: Field) => {
      const idx = header.indexOf(f);
      // 書き出し時に数式よけで付けた先頭の ' を外す
      return idx >= 0 ? (cells[idx] ?? "").replace(/^'(?=[=+\-@])/, "") : "";
    };
    const err = (message: string) => errors.push({ line, message });
    const warn = (message: string) => warnings.push({ line, message });
    const before = errors.length;

    // キー
    const keyText = get("key").trim();
    if (keyText && !QUESTION_KEY_RE.test(keyText)) err(`キー「${keyText}」の形式が正しくありません（英小文字・数字・. _ # / - のみ）`);
    if (keyText) {
      const prev = seenKeys.get(keyText);
      if (prev) err(`キー「${keyText}」が ${prev} 行目と重複しています`);
      else seenKeys.set(keyText, line);
    }

    // 単元
    const unitText = get("unit");
    const unitId = resolveUnit(unitText, course);
    if (!unitText.trim()) err("単元が空です");
    else if (!unitId) err(`単元「${unitText.trim()}」は ${course.courseName} にありません`);

    // 入力種別・形式
    const display = get("display");
    const reading = get("reading");
    const inputText = get("input").trim();
    let input: InputKind | undefined = INPUT_ALIASES[inputText] ?? INPUT_ALIASES[inputText.toLowerCase()];
    if (inputText && !input) err(`入力「${inputText}」が分かりません（かな・英字・コード）`);
    if (!input) input = reading.trim() ? "romaji" : display.includes("\n") ? "code" : "english";

    const kindText = get("kind").trim();
    let kind: QuestionKind | undefined = KIND_ALIASES[kindText] ?? KIND_ALIASES[kindText.toLowerCase()];
    if (kindText && !kind) err(`形式「${kindText}」が分かりません（${Object.values(KIND_LABEL).join("・")}）`);
    if (!kind) kind = input === "code" ? "code" : "term";

    // 難易度
    const dText = get("difficulty").trim();
    let difficulty: number | null = null;
    if (dText) {
      const d = Number(dText);
      if (Number.isInteger(d) && d >= 1 && d <= 5) difficulty = d;
      else err(`難易度「${dText}」は 1〜5 で書いてください（空なら自動）`);
    }

    // 作成
    const originText = get("origin").trim();
    const origin = originText ? (ORIGIN_ALIASES[originText] ?? ORIGIN_ALIASES[originText.toLowerCase()]) : "teacher";
    if (!origin) err(`作成「${originText}」が分かりません（先生・AI 下書き）`);

    // 出典・追加情報
    const source = get("source").trim();
    if (source.length > 200) err("出典は 200 文字以内にしてください");
    let extra: Record<string, unknown> = {};
    const extraText = get("extra").trim();
    if (extraText) {
      try {
        const v: unknown = JSON.parse(extraText);
        if (typeof v !== "object" || v === null || Array.isArray(v)) throw new Error();
        extra = v as Record<string, unknown>;
      } catch {
        err("追加情報は JSON のオブジェクト（{ ... }）で書いてください");
      }
    }

    // 問題そのもの（打てるか）
    const draft: QuestionDraft = normalizeDraft({
      display_text: display,
      reading_kana: reading,
      input_type: input,
      prompt_hint: get("hint"),
      explanation: get("explanation"),
      difficulty,
      unit: "",
    });
    const invalid = validateDraft(draft);
    if (invalid) err(invalid);

    const kindCheck = checkKind({
      kind,
      display: draft.display_text,
      reading: draft.reading_kana || null,
      input: draft.input_type,
      hint: draft.prompt_hint,
      extra,
    });
    kindCheck.errors.forEach(err);
    kindCheck.warnings.forEach(warn);
    if (!draft.prompt_hint) err("ヒント（クイズで出すお題）が空です");
    else if ([...draft.display_text].length >= 2 && checksHintLeak(kind) && draft.prompt_hint.includes(draft.display_text)) {
      err("ヒントに答え（問題）がそのまま入っています");
    } else if (checksHintLeak(kind) && draft.input_type === "romaji" && draft.reading_kana.length >= 3 && draft.prompt_hint.includes(draft.reading_kana)) {
      err("ヒントに答えの読みがそのまま入っています");
    }
    if (!draft.explanation) warn("解説が空です（学習モードで表示されます）");

    // 穴埋めは答え（空欄の語）が同じでも文が違えば別の問題なので、文（ヒント）も含めて比べる
    const dupKey = `${kind}\u0000${draft.display_text}${kind === "cloze" ? `\u0000${draft.prompt_hint}` : ""}`;
    const prevDisplay = seenDisplay.get(dupKey);
    if (prevDisplay) err(`${prevDisplay} 行目と同じ問題です: ${draft.display_text}`);
    else seenDisplay.set(dupKey, line);

    if (errors.length > before || !unitId || !origin) return;
    rows.push({
      line,
      isNew: !keyText,
      key: keyText || newQuestionKey(course.courseId),
      unit_id: unitId,
      kind,
      display_text: draft.display_text,
      reading_kana: draft.input_type === "romaji" ? draft.reading_kana : null,
      prompt_hint: draft.prompt_hint || null,
      explanation: draft.explanation || null,
      input_type: draft.input_type,
      difficulty: difficultyOf(draft),
      origin,
      source: source || null,
      extra,
    });
  });

  if (body.length === 0) errors.push({ line: 2, message: "問題が 1 行もありません" });
  return { rows, errors, warnings };
}

/** DB にある公式問題（差分の比較・書き出しに使う） */
export type ExistingQuestion = {
  id: string;
  key: string | null;
  course_id: string | null;
  course_name?: string | null;
  unit_id: string | null;
  kind: QuestionKind;
  display_text: string;
  reading_kana: string | null;
  prompt_hint: string | null;
  explanation: string | null;
  input_type: InputKind;
  difficulty: number;
  origin: QuestionOrigin;
  source: string | null;
  extra: unknown;
  status: QuestionStatus;
};

const FIELD_LABEL = {
  display_text: "問題",
  reading_kana: "読み",
  prompt_hint: "ヒント",
  explanation: "解説",
  input_type: "入力",
  difficulty: "難易度",
  unit_id: "単元",
  kind: "形式",
  source: "出典",
  extra: "追加情報",
} as const;
type DiffField = keyof typeof FIELD_LABEL;

/** キーの順を揃えて比べる（jsonb はキーの順を保たない） */
const canonical = (v: unknown): string =>
  v && typeof v === "object" && !Array.isArray(v)
    ? `{${Object.keys(v as object)
        .sort()
        .map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`)
        .join(",")}}`
    : JSON.stringify(v ?? null);

function changedFields(row: ImportRow, q: ExistingQuestion): Array<{ field: string; before: string; after: string }> {
  const norm = (f: DiffField, v: unknown) => (f === "extra" ? canonical(v ?? {}) : v == null ? "" : String(v));
  const after: Record<DiffField, unknown> = {
    display_text: row.display_text,
    reading_kana: row.input_type === "romaji" ? row.reading_kana : null,
    prompt_hint: row.prompt_hint,
    explanation: row.explanation,
    input_type: row.input_type,
    difficulty: row.difficulty,
    unit_id: row.unit_id,
    kind: row.kind,
    source: row.source,
    extra: row.extra,
  };
  return (Object.keys(FIELD_LABEL) as DiffField[])
    .filter((f) => norm(f, q[f]) !== norm(f, after[f]))
    .map((f) => ({
      field: FIELD_LABEL[f],
      before: f === "extra" ? canonical(q.extra ?? {}) : String(q[f] ?? ""),
      after: f === "extra" ? canonical(row.extra) : String(after[f] ?? ""),
    }));
}

export type ImportDiff = {
  added: ImportRow[];
  changed: Array<{ row: ImportRow; before: ExistingQuestion; fields: ReturnType<typeof changedFields> }>;
  unchanged: number;
  /** CSV に無いので停止にする問題（「CSV に無い問題を停止にする」を選んだとき） */
  missing: ExistingQuestion[];
  errors: Issue[];
  warnings: Issue[];
};

/**
 * 差分（DB の import_official_questions と同じ判定）。
 * @param byKey   CSV のキーに当たる既存の問題（科目をまたぐものも含む）
 * @param inCourse この科目の既存の公式問題（停止の対象を数える）
 * @param sameDisplay 同じ表示の既存の問題（別のキー）。重複の注意に使う
 */
export function diffImport(
  parsed: ParseResult,
  byKey: ReadonlyMap<string, ExistingQuestion & { official: boolean; subjectOk: boolean }>,
  inCourse: readonly ExistingQuestion[],
  sameDisplay: readonly ExistingQuestion[],
  courseId: string,
): ImportDiff {
  const errors = [...parsed.errors];
  const warnings = [...parsed.warnings];
  const diff: ImportDiff = { added: [], changed: [], unchanged: 0, missing: [], errors, warnings };

  for (const row of parsed.rows) {
    const q = row.isNew ? undefined : byKey.get(row.key);
    if (!q) {
      if (!row.isNew) warnings.push({ line: row.line, message: `キー「${row.key}」の問題はまだ無いので、このキーで新しく追加します` });
      diff.added.push(row);
    } else if (!q.official || !q.subjectOk) {
      errors.push({ line: row.line, message: `キー「${row.key}」はほかの問題集の問題で使われています` });
    } else {
      const fields = changedFields(row, q);
      if (fields.length > 0) diff.changed.push({ row, before: q, fields });
      else diff.unchanged += 1;
      if (q.course_id && q.course_id !== courseId) {
        warnings.push({ line: row.line, message: `この問題は今「${q.course_name ?? q.course_id}」の単元にあります。取り込むと単元が移ります` });
      }
    }
    const dup = sameDisplay.find((d) => d.display_text === row.display_text && d.kind === row.kind && d.key !== row.key && d.status !== "suspended");
    if (dup) {
      warnings.push({
        line: row.line,
        message: `同じ問題「${row.display_text}」が${dup.course_id === courseId ? "この科目" : `「${dup.course_name ?? dup.course_id ?? "単元なし"}」`}にもあります`,
      });
    }
  }

  const keys = new Set(parsed.rows.map((r) => r.key));
  diff.missing = inCourse.filter((q) => q.status !== "suspended" && (!q.key || !keys.has(q.key)));
  errors.sort((a, b) => a.line - b.line);
  warnings.sort((a, b) => a.line - b.line);
  return diff;
}

/** import_official_questions に渡す形 */
export const toRpcRows = (rows: readonly ImportRow[]) =>
  rows.map((row) => {
    const r: Partial<ImportRow> = { ...row };
    delete r.line;
    delete r.isNew;
    return r as Omit<ImportRow, "line" | "isNew">;
  });

/** 科目の問題を CSV に書き出す（そのまま直して取り込める） */
export function exportOfficialCsv(questions: readonly ExistingQuestion[], course: CourseUnits): string {
  const unitName = new Map(course.units.map((u) => [u.id, u.name]));
  return toCsv(
    OFFICIAL_CSV_HEADER,
    questions.map((q) => [
      q.key,
      q.unit_id ? (unitName.get(q.unit_id) ?? q.unit_id) : null,
      KIND_LABEL[q.kind],
      q.display_text,
      q.reading_kana,
      q.input_type === "romaji" ? "かな" : q.input_type === "english" ? "英字" : "コード",
      q.prompt_hint,
      q.explanation,
      q.difficulty,
      q.origin === "legacy" ? null : ORIGIN_LABEL[q.origin],
      q.source,
      q.extra && typeof q.extra === "object" && Object.keys(q.extra).length > 0 ? JSON.stringify(q.extra) : null,
      STATUS_LABEL[q.status],
    ]),
  );
}

/** ひな形（見出しと記入例） */
export function templateCsv(course: CourseUnits): string {
  const unit = course.units[0]?.name ?? "";
  return toCsv(OFFICIAL_CSV_HEADER, [
    [null, unit, "用語", "（例）光合成", "こうごうせい", "かな", "（例）光のエネルギーで二酸化炭素と水から有機物をつくるはたらき", "（例）葉緑体で行われる。", null, "先生", "（例）教科書 p.32", null, null],
  ]);
}

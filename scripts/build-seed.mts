/**
 * supabase/seed/curriculum.json（科目・単元のマスタ）と supabase/seed/questions/*.json → supabase/seed.sql
 *   node scripts/build-seed.mts   （npm run seed:build）
 *
 * - 読みがなのカタカナはひらがなに変換する（DB の CHECK 制約に合わせる）
 * - 問題には変わらない key がある（省略時は「問題集の key#何問目か」）。問題の UUID は key から決定的に作る
 * - 単元は単元 ID（例: phys-basic.motion）か「科目 > 単元」の表示で指定する。DB には単元 ID と表示の両方を入れる
 * - JSON から消えた問題は削除せず「停止」にする（生徒の成績・復習の段階を残すため）
 * - 難易度は打鍵対象の長さから自動で付ける（JSON に difficulty があればそれを優先）
 * - 同じ単元に同じ問題（同じ表示。穴埋めは表示と文）があればエラー、同じ科目のほかの単元にあれば警告（Step 3-0）
 * - 1 つの問題集（JSON ファイル）は MAX_SET_QUESTIONS 問まで（1 回に読める行数の上限に合わせる。Step 3-0）
 * - supabase/seed.sql（全部）に加えて、SQL Editor で流しやすい大きさに分けた supabase/seed-parts/*.sql も作る（Step 3-0）。
 *   指定したファイルだけの SQL は  npm run seed:build -- --files draft-a.json,draft-b.json --out supabase/seed-batches/名前.sql
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { checkKind, FORMULA_RE } from "../src/lib/questions/kinds.ts";
import { katakanaToHiragana } from "../src/lib/typing/romaji/normalize.ts";

export type SubjectCode = "japanese" | "math" | "english" | "science" | "social" | "info" | "cross";
export type QuestionKind = "term" | "year" | "formula" | "sentence" | "reorder" | "cloze" | "explain" | "code";
export type QuestionStatus = "draft" | "review" | "published" | "suspended";
export type QuestionOrigin = "teacher" | "ai_draft" | "legacy";

export type SeedQuestion = {
  /** 変わらない識別子。省略すると「問題集の key#何問目か」（7-A より前の問題との互換） */
  key?: string;
  display: string;
  reading?: string;
  hint?: string;
  explanation?: string;
  difficulty?: number;
  /** 単元 ID（例: phys-basic.motion）か「科目 > 単元」。省略すると問題集の unit */
  unit?: string;
  /** 問題集と違う入力種別の問題（評価テストプールで かな/英字 を混ぜるため） */
  inputType?: SeedSet["inputType"];
  kind?: QuestionKind;
  status?: QuestionStatus;
  origin?: QuestionOrigin;
  /** 出典（教科書・資料集の名前やページ。本文は入れない） */
  source?: string;
  /** 形式ごとの追加情報（説明文の型・キーワード・模範解答など） */
  extra?: Record<string, unknown>;
};

export type SeedSet = {
  key: string;
  subject: SubjectCode;
  inputType: "romaji" | "english" | "code";
  title: string;
  description: string;
  /** 評価テストの出題プール（生徒には直接見せない・練習一覧に出さない） */
  testPool?: boolean;
  /** 問題の既定の単元（単元 ID か「科目 > 単元」） */
  unit?: string;
  /** 問題の既定の形式 */
  kind?: QuestionKind;
  /** 問題の既定の作り手（省略時は legacy = 7-A より前からある問題） */
  origin?: QuestionOrigin;
  questions: SeedQuestion[];
};

export type CurriculumUnit = { id: string; name: string; aliases?: string[]; children?: CurriculumUnit[] };
export type CurriculumCourse = { id: string; subject: SubjectCode; name: string; units: CurriculumUnit[] };
export type Curriculum = { courses: CurriculumCourse[] };

export type ResolvedUnit = { id: string; courseId: string; parentId: string | null; label: string; subject: SubjectCode };

const ROOT = join(import.meta.dirname, "..");
const SEED_DIR = join(ROOT, "supabase/seed/questions");
const CURRICULUM = join(ROOT, "supabase/seed/curriculum.json");
const OUT = join(ROOT, "supabase/seed.sql");
const PARTS_DIR = join(ROOT, "supabase/seed-parts");

/** 1 つの問題集（JSON ファイル）の問題数の上限（1 回に読める行数の上限 1,000 行に合わせる） */
export const MAX_SET_QUESTIONS = 1000;
/** 分けた SQL 1 つの大きさの目安（バイト）。問題集の途中では分けないので、大きな問題集 1 つだと超えることがある */
export const PART_MAX_BYTES = 600_000;
/** 分けた SQL の教科の順 */
const SUBJECT_ORDER: readonly SubjectCode[] = ["japanese", "math", "english", "science", "social", "info", "cross"];

export type SeedWarning = { key: string; message: string };

/** 重複の判定に使う形（全角・半角や空白の違いは同じとみなす） */
export const normalizeForDuplicate = (t: string | null | undefined) => (t ?? "").normalize("NFKC").trim().replace(/\s+/g, " ");

const KINDS: readonly QuestionKind[] = ["term", "year", "formula", "sentence", "reorder", "cloze", "explain", "code"];
const KEY_RE = /^[a-z0-9][a-z0-9._#/-]{0,119}$/;
export { FORMULA_RE };

/** DB の questions_romaji_needs_kana と同じ条件 */
const KANA_RE = /^[ぁ-ゖゝゞー、。・「」！？!?,.0-9A-Za-z ]{1,200}$/;

export function deterministicUuid(name: string): string {
  const h = createHash("sha1").update(`crosstype:${name}`).digest("hex");
  const variant = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function autoDifficulty(length: number, inputType: SeedSet["inputType"]): number {
  // かなは 1 文字 ≒ 2 打鍵、英字・コードは 1 文字 = 1 打鍵として長さを揃える
  const keystrokes = inputType === "romaji" ? length * 2 : length;
  if (keystrokes <= 8) return 1;
  if (keystrokes <= 16) return 2;
  if (keystrokes <= 26) return 3;
  if (keystrokes <= 40) return 4;
  return 5;
}

export function loadCurriculum(path = CURRICULUM): Curriculum {
  return JSON.parse(readFileSync(path, "utf8")) as Curriculum;
}

/** 単元 ID・「科目 > 単元」・7-A より前の表示（aliases）から単元を引く表 */
export function indexCurriculum(cur: Curriculum): { byId: Map<string, ResolvedUnit>; byLabel: Map<string, ResolvedUnit> } {
  const byId = new Map<string, ResolvedUnit>();
  const byLabel = new Map<string, ResolvedUnit>();
  const courseIds = new Set<string>();
  const courseNames = new Set<string>();
  const addLabel = (label: string, u: ResolvedUnit) => {
    if (byLabel.has(label)) throw new Error(`単元の表示が重複しています: ${label}`);
    byLabel.set(label, u);
  };
  for (const c of cur.courses) {
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(c.id)) throw new Error(`科目 ID の形式が正しくありません: ${c.id}`);
    if (courseIds.has(c.id) || courseNames.has(c.name)) throw new Error(`科目が重複しています: ${c.id} ${c.name}`);
    courseIds.add(c.id);
    courseNames.add(c.name);
    const walk = (u: CurriculumUnit, parentId: string | null) => {
      if (!u.id.startsWith(`${c.id}.`) || !/^[a-z0-9][a-z0-9.-]{0,79}$/.test(u.id)) {
        throw new Error(`単元 ID は「科目 ID.」で始めてください: ${u.id}`);
      }
      if (byId.has(u.id)) throw new Error(`単元 ID が重複しています: ${u.id}`);
      if (u.name.length < 1 || u.name.length > 40) throw new Error(`単元名は 40 文字以内: ${u.name}`);
      const label = `${c.name} > ${u.name}`;
      if (label.length > 60) throw new Error(`「科目 > 単元」は 60 文字以内: ${label}`);
      const r: ResolvedUnit = { id: u.id, courseId: c.id, parentId, label, subject: c.subject };
      byId.set(u.id, r);
      addLabel(label, r);
      for (const a of u.aliases ?? []) addLabel(a, r);
      if (u.children?.length && parentId) throw new Error(`小単元の下に単元は置けません: ${u.id}`);
      u.children?.forEach((ch) => walk(ch, u.id));
    };
    c.units.forEach((u) => walk(u, null));
  }
  return { byId, byLabel };
}

export function loadSeedSets(dir = SEED_DIR): SeedSet[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as SeedSet);
}

/** seed の内容と DB の内容が同じか（同じなら状態を変えない） */
const SAME_CONTENT =
  "(public.questions.display_text, public.questions.reading_kana, public.questions.prompt_hint, public.questions.explanation," +
  " public.questions.input_type, public.questions.unit_id, public.questions.kind, public.questions.extra)" +
  " is not distinct from (excluded.display_text, excluded.reading_kana, excluded.prompt_hint, excluded.explanation," +
  " excluded.input_type, excluded.unit_id, excluded.kind, excluded.extra)";

const lit = (v: string | null | undefined) => (v == null ? "null" : `'${v.replace(/'/g, "''")}'`);

function buildCurriculumSql(cur: Curriculum): string[] {
  const lines = ["-- 科目・単元のマスタ（supabase/seed/curriculum.json）"];
  const courseRows = cur.courses.map(
    (c, i) => `  (${lit(c.id)}, ${lit(c.subject)}, ${lit(c.name)}, ${i}, true)`,
  );
  lines.push(
    "insert into public.courses (id, subject, name, sort_order, is_active) values",
    courseRows.join(",\n"),
    "on conflict (id) do update set subject = excluded.subject, name = excluded.name,",
    "  sort_order = excluded.sort_order, is_active = true;",
    `update public.courses set is_active = false where id not in (${cur.courses.map((c) => lit(c.id)).join(", ")});`,
  );
  // 単元 → 小単元の順に入れる（小単元は親が先にあることをトリガーで確かめる）
  const top: string[] = [];
  const sub: string[] = [];
  const all: string[] = [];
  for (const c of cur.courses) {
    c.units.forEach((u, i) => {
      top.push(`  (${lit(u.id)}, ${lit(c.id)}, null, ${lit(u.name)}, ${i * 100}, true)`);
      all.push(lit(u.id));
      u.children?.forEach((ch, k) => {
        sub.push(`  (${lit(ch.id)}, ${lit(c.id)}, ${lit(u.id)}, ${lit(ch.name)}, ${i * 100 + k + 1}, true)`);
        all.push(lit(ch.id));
      });
    });
  }
  for (const rows of [top, sub]) {
    if (rows.length === 0) continue;
    lines.push(
      "insert into public.units (id, course_id, parent_id, name, sort_order, is_active) values",
      rows.join(",\n"),
      "on conflict (id) do update set course_id = excluded.course_id, parent_id = excluded.parent_id,",
      "  name = excluded.name, sort_order = excluded.sort_order, is_active = true;",
    );
  }
  lines.push(`update public.units set is_active = false where id not in (${all.join(", ")});`, "");
  return lines;
}

export function questionKey(set: SeedSet, q: SeedQuestion, i: number): string {
  return q.key ?? `${set.key}#${i}`;
}

type BuildContext = {
  resolveUnit: (ref: string, where: string) => ResolvedUnit;
  seenKeys: Set<string>;
  /** 同じ単元の同じ問題（エラー）・同じ科目の同じ表示（警告）を見つけるための表 */
  inUnit: Map<string, string>;
  inCourse: Map<string, { key: string; unitId: string }>;
  warnings: SeedWarning[];
};

function newContext(cur: Curriculum): BuildContext {
  const { byId, byLabel } = indexCurriculum(cur);
  return {
    resolveUnit: (ref, where) => {
      const u = byId.get(ref) ?? byLabel.get(ref);
      if (!u) throw new Error(`[${where}] 単元が curriculum.json にありません: ${ref}`);
      return u;
    },
    seenKeys: new Set(),
    inUnit: new Map(),
    inCourse: new Map(),
    warnings: [],
  };
}

/** 問題集 1 つ分の SQL（検査しながら作る） */
function buildSetSql(set: SeedSet, ctx: BuildContext): string[] {
  const { resolveUnit, seenKeys } = ctx;
  const lines: string[] = [];
  if (!KEY_RE.test(set.key)) throw new Error(`問題集の key の形式が正しくありません: ${set.key}`);
  if (set.questions.length > MAX_SET_QUESTIONS) {
    throw new Error(`問題集 ${set.key} は ${set.questions.length} 問あります。1 つのファイルは ${MAX_SET_QUESTIONS} 問までにしてください（ファイルを分ける）`);
  }
  const setId = deterministicUuid(set.key);
  const pool = set.testPool === true;
  lines.push(`-- ${set.title}（${set.questions.length}問）`);
  lines.push(
    "insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, is_official, created_by)",
    `values (${lit(setId)}, ${lit(set.subject)}, ${lit(set.title)}, ${lit(set.description)}, ${!pool}, ${pool}, true, null)`,
    "on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,",
    "  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool, is_official = true;",
    "insert into public.questions (id, key, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty,",
    "  unit_id, unit, kind, status, origin, source, extra, sort_order) values",
  );
  const ids: string[] = [];
  const rows = set.questions.map((q, i) => {
    const key = questionKey(set, q, i);
    const where = key;
    if (!KEY_RE.test(key)) throw new Error(`[${where}] key の形式が正しくありません`);
    if (seenKeys.has(key)) throw new Error(`[${where}] key が重複しています`);
    seenKeys.add(key);
    const inputType = q.inputType ?? set.inputType;
    const reading = inputType === "romaji" ? katakanaToHiragana(q.reading ?? "") : null;
    if (inputType === "romaji" && !KANA_RE.test(reading ?? "")) {
      throw new Error(`[${where}] 読みがなに使えない文字があります: ${q.reading}`);
    }
    const target = reading ?? q.display;
    const difficulty = q.difficulty ?? autoDifficulty([...target].length, inputType);
    const unitRef = q.unit ?? set.unit;
    const unit = unitRef ? resolveUnit(unitRef, where) : null;
    if (unit && unit.subject !== set.subject) {
      throw new Error(`[${where}] 単元 ${unit.id} は問題集の教科（${set.subject}）と違います`);
    }
    if (!pool && !unit) throw new Error(`[${where}] 練習用の問題には単元が必要です`);
    const kind = q.kind ?? set.kind ?? (inputType === "code" ? "code" : "term");
    if (!KINDS.includes(kind)) throw new Error(`[${where}] 形式が正しくありません: ${kind}`);
    const origin = q.origin ?? set.origin ?? "legacy";
    // AI の下書きは教科担当の先生が確認するまで公開しない
    const status = q.status ?? (origin === "ai_draft" ? "review" : "published");
    if (origin === "ai_draft" && status === "published") {
      throw new Error(`[${where}] AI の下書きは seed で公開にできません（教科担当の確認が必要）`);
    }
    if (q.source !== undefined && (q.source.length < 1 || q.source.length > 200)) {
      throw new Error(`[${where}] 出典は 200 文字以内`);
    }
    const extra = q.extra ?? {};
    if (typeof extra !== "object" || Array.isArray(extra)) throw new Error(`[${where}] extra はオブジェクト`);
    // 形式ごとの書き方（CSV 取り込みと同じ規則）
    const kindCheck = checkKind({ kind, display: q.display, reading: reading ?? null, input: inputType, hint: q.hint ?? "", extra });
    if (kindCheck.errors.length > 0) throw new Error(`[${where}] ${kindCheck.errors[0]}`);
    // 同じ問題の重複（評価テスト用のプールは数えない）。穴埋めは答えの語が同じでも文が違えば別の問題
    if (unit && !pool) {
      const display = normalizeForDuplicate(q.display);
      const sameKey = [unit.id, kind === "cloze" ? `cloze\u0000${normalizeForDuplicate(q.hint)}` : "", display].join("\u0000");
      const dup = ctx.inUnit.get(sameKey);
      if (dup) throw new Error(`[${where}] 同じ単元（${unit.label}）に同じ問題があります: ${dup}「${q.display}」`);
      ctx.inUnit.set(sameKey, key);
      if (kind !== "cloze") {
        const courseKey = `${unit.courseId}\u0000${display}`;
        const other = ctx.inCourse.get(courseKey);
        if (other && other.unitId !== unit.id) {
          ctx.warnings.push({ key, message: `同じ科目のほかの単元に同じ表示の問題があります: ${other.key}「${q.display}」` });
        } else if (!other) ctx.inCourse.set(courseKey, { key, unitId: unit.id });
      }
    }
    const id = lit(deterministicUuid(key));
    ids.push(id);
    return `  (${id}, ${lit(key)}, ${lit(setId)}, ${lit(q.display)}, ${lit(reading)}, ${lit(q.hint)}, ${lit(q.explanation)}, ${lit(inputType)}, ${difficulty},
   ${lit(unit?.id)}, ${lit(unit?.label)}, ${lit(kind)}, ${lit(status)}, ${lit(origin)}, ${lit(q.source)}, ${lit(JSON.stringify(extra))}::jsonb, ${i})`;
  });
  // 問題は ID ごとに上書きする（消して入れ直すと、生徒の問題別成績・復習の段階まで消えてしまう）。
  // JSON から消えた問題も削除せず「停止」にする
  lines.push(
    `${rows.join(",\n")}`,
    "on conflict (id) do update set key = excluded.key, set_id = excluded.set_id, display_text = excluded.display_text,",
    "  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,",
    "  input_type = excluded.input_type, difficulty = excluded.difficulty, unit_id = excluded.unit_id, unit = excluded.unit,",
    "  kind = excluded.kind, origin = excluded.origin, source = excluded.source,",
    "  extra = excluded.extra, sort_order = excluded.sort_order,",
    // 内容が同じなら、先生が決めた状態（公開・差し戻し・停止）を残す。内容が変わったら seed の状態（AI 下書きは確認待ち）に戻す
    `  status = case when ${SAME_CONTENT} then public.questions.status else excluded.status end`,
    // 教科担当が確認した問題は上書きしない（先生の確認・修正を優先する。直すときは CSV 取り込みで）
    "where public.questions.reviewed_by is null;",
    `update public.questions set status = 'suspended' where set_id = ${lit(setId)} and status <> 'suspended' and id not in (${ids.join(", ")});`,
    "",
  );
  return lines;
}

const HEADER = [
  "-- このファイルは scripts/build-seed.mts が生成します。直接編集しないでください。",
  "-- 元データ: supabase/seed/curriculum.json, supabase/seed/questions/*.json",
];

/** 全部の問題集を検査し、1 つの SQL にする（supabase/seed.sql）。warnings を渡すと警告を受け取れる */
export function buildSeedSql(sets: SeedSet[], cur: Curriculum = loadCurriculum(), warnings?: SeedWarning[]): string {
  const ctx = newContext(cur);
  const lines: string[] = [...HEADER, "begin;", "", ...buildCurriculumSql(cur)];
  for (const set of sets) lines.push(...buildSetSql(set, ctx));
  lines.push("commit;", "");
  warnings?.push(...ctx.warnings);
  return lines.join("\n");
}

export type SeedPart = { name: string; subject: SubjectCode | null; setKeys: string[]; questions: number; sql: string };

/**
 * SQL Editor で流しやすい大きさに分けた SQL（Step 3-0）。教科ごとに、問題集の切れ目で約 PART_MAX_BYTES ずつ。
 * どのファイルも単独で流せるよう、先頭に科目・単元のマスタ（小さい）を入れる。何度・どの順で流しても同じ結果になる。
 * 検査（key の重複など）は全部の問題集をまとめて行う。
 */
export function buildSeedParts(sets: SeedSet[], cur: Curriculum = loadCurriculum(), maxBytes = PART_MAX_BYTES): SeedPart[] {
  const ctx = newContext(cur);
  const curriculumSql = buildCurriculumSql(cur);
  const parts: SeedPart[] = [];
  for (const subject of SUBJECT_ORDER) {
    const chunks: Array<{ setKeys: string[]; questions: number; lines: string[]; bytes: number }> = [];
    for (const set of sets.filter((s) => s.subject === subject)) {
      const lines = buildSetSql(set, ctx);
      const bytes = Buffer.byteLength(lines.join("\n"));
      const last = chunks.at(-1);
      if (last && last.bytes + bytes <= maxBytes) {
        last.setKeys.push(set.key);
        last.questions += set.questions.length;
        last.lines.push(...lines);
        last.bytes += bytes;
      } else {
        chunks.push({ setKeys: [set.key], questions: set.questions.length, lines, bytes });
      }
    }
    chunks.forEach((c, i) => {
      const name = `${String(SUBJECT_ORDER.indexOf(subject) + 1).padStart(2, "0")}-${subject}${chunks.length > 1 ? `-${i + 1}` : ""}.sql`;
      parts.push({ name, subject, setKeys: c.setKeys, questions: c.questions, sql: wrapPart(curriculumSql, c.lines, c.setKeys) });
    });
  }
  const unknown = sets.filter((s) => !SUBJECT_ORDER.includes(s.subject));
  if (unknown.length > 0) throw new Error(`教科が正しくありません: ${unknown.map((s) => `${s.key}（${s.subject}）`).join(", ")}`);
  return parts;
}

/** 指定した問題集だけの SQL（--files。全部の問題集で key の重複などを確かめたうえで、指定分だけを出す） */
export function buildSelectedSql(all: SeedSet[], selectedKeys: ReadonlySet<string>, cur: Curriculum = loadCurriculum()): SeedPart {
  const ctx = newContext(cur);
  const lines: string[] = [];
  const setKeys: string[] = [];
  let questions = 0;
  for (const set of all) {
    const setLines = buildSetSql(set, ctx);
    if (!selectedKeys.has(set.key)) continue;
    lines.push(...setLines);
    setKeys.push(set.key);
    questions += set.questions.length;
  }
  return { name: "selected", subject: null, setKeys, questions, sql: wrapPart(buildCurriculumSql(cur), lines, setKeys) };
}

function wrapPart(curriculumSql: string[], lines: string[], setKeys: string[]): string {
  return [
    ...HEADER,
    `-- 問題集: ${setKeys.join(", ")}`,
    "-- 単独で流せます（先頭で科目・単元のマスタも入れ直します）。何度流しても学習記録は消えません。",
    "begin;",
    "",
    ...curriculumSql,
    ...lines,
    "commit;",
    "",
  ].join("\n");
}

function partsIndex(parts: SeedPart[]): string {
  const kb = (s: string) => Math.ceil(Buffer.byteLength(s) / 1024);
  return [
    "# 分けた seed（SQL Editor 用）",
    "",
    "`npm run seed:build` が `supabase/seed.sql`（全部）と同じ内容を、教科ごと・約 600KB ずつに分けて作ります。直接編集しないでください。",
    "",
    "- **どのファイルも単独で流せます**（先頭で科目・単元のマスタも入れ直します）。順番も自由です。",
    "- 何度流しても学習記録は消えません（`supabase/seed.sql` と同じ）。",
    "- 流したあと、管理者で **管理 › 公式問題集 › 「公開データのキャッシュを更新」** を押してください。",
    "",
    "| ファイル | 問題 | 大きさ | 問題集 |",
    "|---|--:|--:|---|",
    ...parts.map((p) => `| \`${p.name}\` | ${p.questions} | ${kb(p.sql)} KB | ${p.setKeys.join("<br>")} |`),
    "",
  ].join("\n");
}

function parseArgs(argv: string[]): { files: string[] | null; out: string | null } {
  let files: string[] | null = null;
  let out: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--files") files = (argv[++i] ?? "").split(",").map((f) => f.trim()).filter(Boolean);
    else if (argv[i] === "--out") out = argv[++i] ?? null;
  }
  return { files, out };
}

if (import.meta.main ?? process.argv[1]?.endsWith("build-seed.mts")) {
  const files = readdirSync(SEED_DIR).filter((f) => f.endsWith(".json")).sort();
  const sets = loadSeedSets();
  const cur = loadCurriculum();
  const args = parseArgs(process.argv.slice(2));
  const warnings: SeedWarning[] = [];
  const full = buildSeedSql(sets, cur, warnings);

  if (args.files) {
    // 指定したファイルだけの SQL（seed.sql・分けた SQL は書き換えない）
    const missing = args.files.filter((f) => !files.includes(basename(f)));
    if (missing.length > 0) throw new Error(`supabase/seed/questions にないファイル: ${missing.join(", ")}`);
    const keys = new Set(args.files.map((f) => sets[files.indexOf(basename(f))].key));
    const part = buildSelectedSql(sets, keys, cur);
    const out = resolve(ROOT, args.out ?? "supabase/seed-batches/selected.sql");
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, part.sql);
    console.log(`${relative(ROOT, out)} を生成しました（${part.setKeys.length} 問題集・${part.questions} 問・${Math.ceil(Buffer.byteLength(part.sql) / 1024)} KB）`);
  } else {
    writeFileSync(OUT, full);
    const parts = buildSeedParts(sets, cur);
    rmSync(PARTS_DIR, { recursive: true, force: true });
    mkdirSync(PARTS_DIR, { recursive: true });
    for (const p of parts) writeFileSync(join(PARTS_DIR, p.name), p.sql);
    writeFileSync(join(PARTS_DIR, "README.md"), partsIndex(parts));
    const total = sets.reduce((n, s) => n + s.questions.length, 0);
    console.log(`supabase/seed.sql を生成しました（${cur.courses.length} 科目・${sets.length} 問題集・${total} 問）`);
    console.log(`supabase/seed-parts/ に ${parts.length} ファイルに分けて生成しました（最大 ${Math.max(...parts.map((p) => Math.ceil(Buffer.byteLength(p.sql) / 1024)))} KB）`);
  }
  for (const w of warnings) console.warn(`警告 [${w.key}] ${w.message}`);
  if (warnings.length > 0) console.warn(`警告 ${warnings.length} 件（エラーではないので SQL は生成しました）`);
}

/**
 * supabase/seed/curriculum.json（科目・単元のマスタ）と supabase/seed/questions/*.json → supabase/seed.sql
 *   node scripts/build-seed.mts   （npm run seed:build）
 *
 * - 読みがなのカタカナはひらがなに変換する（DB の CHECK 制約に合わせる）
 * - 問題には変わらない key がある（省略時は「問題集の key#何問目か」）。問題の UUID は key から決定的に作る
 * - 単元は単元 ID（例: phys-basic.motion）か「科目 > 単元」の表示で指定する。DB には単元 ID と表示の両方を入れる
 * - JSON から消えた問題は削除せず「停止」にする（生徒の成績・復習の段階を残すため）
 * - 難易度は打鍵対象の長さから自動で付ける（JSON に difficulty があればそれを優先）
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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

export function buildSeedSql(sets: SeedSet[], cur: Curriculum = loadCurriculum()): string {
  const { byId, byLabel } = indexCurriculum(cur);
  const resolveUnit = (ref: string, where: string): ResolvedUnit => {
    const u = byId.get(ref) ?? byLabel.get(ref);
    if (!u) throw new Error(`[${where}] 単元が curriculum.json にありません: ${ref}`);
    return u;
  };
  const lines: string[] = [
    "-- このファイルは scripts/build-seed.mts が生成します。直接編集しないでください。",
    "-- 元データ: supabase/seed/curriculum.json, supabase/seed/questions/*.json",
    "begin;",
    "",
    ...buildCurriculumSql(cur),
  ];
  const seenKeys = new Set<string>();

  for (const set of sets) {
    if (!KEY_RE.test(set.key)) throw new Error(`問題集の key の形式が正しくありません: ${set.key}`);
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
  }

  lines.push("commit;", "");
  return lines.join("\n");
}

if (import.meta.main ?? process.argv[1]?.endsWith("build-seed.mts")) {
  const sets = loadSeedSets();
  const cur = loadCurriculum();
  writeFileSync(OUT, buildSeedSql(sets, cur));
  const total = sets.reduce((n, s) => n + s.questions.length, 0);
  console.log(`supabase/seed.sql を生成しました（${cur.courses.length} 科目・${sets.length} 問題集・${total} 問）`);
}

/**
 * supabase/seed/questions/*.json → supabase/seed.sql
 *   node scripts/build-seed.mts   （npm run seed:build）
 *
 * - 読みがなのカタカナはひらがなに変換する（DB の CHECK 制約に合わせる）
 * - 問題集・問題の UUID は key から決定的に作るので、何度流しても重複しない（upsert）
 * - 難易度は打鍵対象の長さから自動で付ける（JSON に difficulty があればそれを優先）
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { katakanaToHiragana } from "../src/lib/typing/romaji/normalize.ts";

export type SeedQuestion = {
  display: string;
  reading?: string;
  hint?: string;
  explanation?: string;
  difficulty?: number;
  /** 単元（「科目 > 単元」）。省略すると問題集の unit */
  unit?: string;
  /** 問題集と違う入力種別の問題（評価テストプールで かな/英字 を混ぜるため） */
  inputType?: SeedSet["inputType"];
};

export type SeedSet = {
  key: string;
  subject: "japanese" | "math" | "english" | "science" | "social" | "info";
  inputType: "romaji" | "english" | "code";
  title: string;
  description: string;
  /** 評価テストの出題プール（生徒には直接見せない・練習一覧に出さない） */
  testPool?: boolean;
  /** 問題の既定の単元（「科目 > 単元」） */
  unit?: string;
  questions: SeedQuestion[];
};

const ROOT = join(import.meta.dirname, "..");
const SEED_DIR = join(ROOT, "supabase/seed/questions");
const OUT = join(ROOT, "supabase/seed.sql");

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

export function loadSeedSets(dir = SEED_DIR): SeedSet[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as SeedSet);
}

const lit = (v: string | null | undefined) => (v == null ? "null" : `'${v.replace(/'/g, "''")}'`);

export function buildSeedSql(sets: SeedSet[]): string {
  const lines: string[] = [
    "-- このファイルは scripts/build-seed.mts が生成します。直接編集しないでください。",
    "-- 元データ: supabase/seed/questions/*.json",
    "begin;",
    "",
  ];

  for (const set of sets) {
    const setId = deterministicUuid(set.key);
    const pool = set.testPool === true;
    lines.push(`-- ${set.title}（${set.questions.length}問）`);
    lines.push(
      "insert into public.question_sets (id, subject, title, description, is_public, is_official_test_pool, created_by)",
      `values (${lit(setId)}, ${lit(set.subject)}, ${lit(set.title)}, ${lit(set.description)}, ${!pool}, ${pool}, null)`,
      "on conflict (id) do update set subject = excluded.subject, title = excluded.title, description = excluded.description,",
      "  is_public = excluded.is_public, is_official_test_pool = excluded.is_official_test_pool;",
      "insert into public.questions (id, set_id, display_text, reading_kana, prompt_hint, explanation, input_type, difficulty, unit, sort_order) values",
    );

    const rows = set.questions.map((q, i) => {
      const inputType = q.inputType ?? set.inputType;
      const reading = inputType === "romaji" ? katakanaToHiragana(q.reading ?? "") : null;
      if (inputType === "romaji" && !KANA_RE.test(reading ?? "")) {
        throw new Error(`[${set.key}#${i}] 読みがなに使えない文字があります: ${q.reading}`);
      }
      const target = reading ?? q.display;
      const difficulty = q.difficulty ?? autoDifficulty([...target].length, inputType);
      const unit = q.unit ?? set.unit ?? null;
      if (unit !== null && (unit.length < 1 || unit.length > 60)) {
        throw new Error(`[${set.key}#${i}] 単元は 60 文字以内にしてください: ${unit}`);
      }
      return `  (${lit(deterministicUuid(`${set.key}#${i}`))}, ${lit(setId)}, ${lit(q.display)}, ${lit(reading)}, ${lit(q.hint)}, ${lit(q.explanation)}, ${lit(inputType)}, ${difficulty}, ${lit(unit)}, ${i})`;
    });
    // 問題は ID ごとに上書きする（消して入れ直すと、生徒の問題別成績・復習の段階まで消えてしまう）。
    // ID は「問題集の key + 何問目か」から作るので、問題を足すときは末尾に追加する
    const ids = set.questions.map((_, i) => lit(deterministicUuid(`${set.key}#${i}`)));
    lines.push(
      `${rows.join(",\n")}`,
      "on conflict (id) do update set set_id = excluded.set_id, display_text = excluded.display_text,",
      "  reading_kana = excluded.reading_kana, prompt_hint = excluded.prompt_hint, explanation = excluded.explanation,",
      "  input_type = excluded.input_type, difficulty = excluded.difficulty, unit = excluded.unit, sort_order = excluded.sort_order;",
      `delete from public.questions where set_id = ${lit(setId)} and id not in (${ids.join(", ")});`,
      "",
    );
  }

  lines.push("commit;", "");
  return lines.join("\n");
}

if (import.meta.main ?? process.argv[1]?.endsWith("build-seed.mts")) {
  const sets = loadSeedSets();
  writeFileSync(OUT, buildSeedSql(sets));
  const total = sets.reduce((n, s) => n + s.questions.length, 0);
  console.log(`supabase/seed.sql を生成しました（${sets.length} 問題集・${total} 問）`);
}

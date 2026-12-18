import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  autoDifficulty,
  buildSeedParts,
  buildSeedSql,
  buildSelectedSql,
  deterministicUuid,
  indexCurriculum,
  loadCurriculum,
  loadSeedSets,
  MAX_SET_QUESTIONS,
  questionKey,
  type SeedSet,
  type SeedWarning,
} from "../../scripts/build-seed.mts";
import { parseShuffle, pickForSession, pickSessionQuestions, SESSION_QUESTION_COUNT } from "@/lib/game/sample";
import { QUESTION_KINDS } from "@/lib/questions/kinds";
import { exportOfficialCsv, parseOfficialCsv, type ExistingQuestion } from "@/lib/questions/official-csv";
import { fetchAllPages } from "@/lib/supabase/paging";
import { katakanaToHiragana } from "@/lib/typing/romaji/normalize";

/** 決まった並びの乱数（テストを毎回同じ結果にする） */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe("1 回の練習の分を選ぶ（Step 3-0）", () => {
  const items = Array.from({ length: 120 }, (_, i) => `q${i}`);

  it("問題が上限以下なら、すべてをそのまま返す", () => {
    const r = pickSessionQuestions(items.slice(0, 30), "0".repeat(30), 50, seeded());
    expect(r.questions).toEqual(items.slice(0, 30));
    expect(r.stages).toBe("0".repeat(30));
  });

  it("上限を超えると上限の数だけ、元の並びのまま返す（段階の文字列も揃える）", () => {
    const stages = items.map((_, i) => String(i % 6)).join("");
    const r = pickSessionQuestions(items, stages, 50, seeded());
    expect(r.questions).toHaveLength(50);
    const idx = r.questions.map((q) => Number(q.slice(1)));
    expect(idx).toEqual([...idx].sort((a, b) => a - b));
    expect(r.stages).toBe(idx.map((i) => String(i % 6)).join(""));
  });

  it("まだ覚えていない問題（段階 0〜4）を優先し、卒業した問題（段階 5）は足りないときだけ", () => {
    // 100 問が段階 5、20 問が段階 0〜4
    const stages = items.map((_, i) => (i < 20 ? String(i % 5) : "5")).join("");
    const r = pickSessionQuestions(items, stages, 50, seeded(7));
    expect(r.questions.slice(0, 20)).toEqual(items.slice(0, 20));
    expect([...r.stages].filter((c) => c === "5")).toHaveLength(30);
  });

  it("段階が分からない（空文字）ときも選べる", () => {
    const r = pickSessionQuestions(items, "", SESSION_QUESTION_COUNT, seeded(3));
    expect(r.questions).toHaveLength(SESSION_QUESTION_COUNT);
    expect(r.stages).toBe("");
  });

  it("乱数が違えば選ばれる問題も違う", () => {
    const a = pickSessionQuestions(items, "", 50, seeded(1)).questions;
    const b = pickSessionQuestions(items, "", 50, seeded(99)).questions;
    expect(a).not.toEqual(b);
  });

  it("サーバーでは、同じ問題・段階・選び直しの番号なら同じ問題を選ぶ（先読みと表示が食い違わない）", () => {
    const qs = items.map((id) => ({ id }));
    const stages = "0".repeat(120);
    const a = pickForSession(qs, stages, 0);
    expect(pickForSession(qs, stages, 0)).toEqual(a);
    expect(a.questions).toHaveLength(SESSION_QUESTION_COUNT);
    // 選び直し（s=1）や、練習して段階が変わると入れ替わる
    expect(pickForSession(qs, stages, 1).questions).not.toEqual(a.questions);
    expect(pickForSession(qs, "1" + stages.slice(1), 0).questions).not.toEqual(a.questions);
  });

  it("選び直しの番号（URL の s=）は 0 以上の整数だけ", () => {
    expect(parseShuffle("3")).toBe(3);
    expect(parseShuffle(undefined)).toBe(0);
    expect(parseShuffle("-1")).toBe(0);
    expect(parseShuffle("1.5")).toBe(0);
    expect(parseShuffle(["2", "5"])).toBe(2);
    expect(parseShuffle("9999999")).toBe(0);
  });
});

describe("1,000 行を超える一覧を続けて読む（Step 3-0）", () => {
  const rows = Array.from({ length: 2345 }, (_, i) => i);
  const fake = (limit: number) => (from: number, to: number) =>
    Promise.resolve({ data: rows.slice(from, Math.min(to + 1, from + limit)), error: null });

  it("上限ごとに続きを読み、全部を返す", async () => {
    const calls: Array<[number, number]> = [];
    const all = await fetchAllPages((from, to) => {
      calls.push([from, to]);
      return fake(1000)(from, to);
    });
    expect(all).toEqual(rows);
    expect(calls).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it("ちょうど上限の倍数でも、最後に空のページを読んで終わる", async () => {
    const data = rows.slice(0, 2000);
    const all = await fetchAllPages((from, to) => Promise.resolve({ data: data.slice(from, to + 1), error: null }));
    expect(all).toHaveLength(2000);
  });

  it("エラーはそのまま投げる", async () => {
    await expect(fetchAllPages(() => Promise.resolve({ data: null, error: { message: "boom" } }))).rejects.toThrow("boom");
  });
});

describe("seed の重複検査・分割（Step 3-0）", () => {
  const curriculum = loadCurriculum();
  const set = (questions: SeedSet["questions"], key = "test-set", subject: SeedSet["subject"] = "info"): SeedSet => ({
    key,
    subject,
    inputType: "romaji",
    title: "テスト",
    description: "",
    origin: "ai_draft",
    questions,
  });
  const term = (key: string, display: string, unit = "info-2.society", hint = "説明") => ({
    key,
    display,
    reading: "てすと",
    hint,
    unit,
  });

  it("同じ単元に同じ表示の問題があるとエラー（全角・半角や空白の違いも同じとみなす）", () => {
    expect(() => buildSeedSql([set([term("ai/t/a-01", "機械学習"), term("ai/t/a-02", "機械学習 ", "info-2.society", "別の説明")])], curriculum)).toThrow(
      /同じ単元.*ai\/t\/a-01/,
    );
    expect(() => buildSeedSql([set([term("ai/t/a-01", "ＡＩ"), term("ai/t/a-02", "AI")])], curriculum)).toThrow(/同じ単元/);
  });

  it("別のファイルにあっても、同じ単元なら重複になる", () => {
    expect(() =>
      buildSeedSql([set([term("ai/t/a-01", "機械学習")], "set-a"), set([term("ai/t/b-01", "機械学習")], "set-b")], curriculum),
    ).toThrow(/同じ単元/);
  });

  it("穴埋めは答えの語が同じでも、文が違えば別の問題", () => {
    const cloze = (key: string, hint: string) => ({ key, display: "to", hint, unit: "en-grammar.infinitive", kind: "cloze" as const });
    const s: SeedSet = { ...set([], "cloze-set", "english"), inputType: "english", questions: [cloze("ai/t/c-01", "I want ( ) go."), cloze("ai/t/c-02", "She decided ( ) stay.")] };
    expect(() => buildSeedSql([s], curriculum)).not.toThrow();
    s.questions[1].hint = "I want ( ) go.";
    expect(() => buildSeedSql([s], curriculum)).toThrow(/同じ単元/);
  });

  it("同じ科目のほかの単元に同じ表示があれば警告（SQL は作る）", () => {
    const warnings: SeedWarning[] = [];
    const sql = buildSeedSql([set([term("ai/t/a-01", "データベース"), term("ai/t/a-02", "データベース", "info-2.system")])], curriculum, warnings);
    expect(sql).toContain("ai/t/a-02");
    expect(warnings).toEqual([{ key: "ai/t/a-02", message: expect.stringContaining("ai/t/a-01") }]);
  });

  it(`1 つの問題集は ${MAX_SET_QUESTIONS} 問まで`, () => {
    const many = Array.from({ length: MAX_SET_QUESTIONS + 1 }, (_, i) => term(`ai/t/m-${i}`, `用語${i}`));
    expect(() => buildSeedSql([set(many)], curriculum)).toThrow(/1 つのファイルは 1000 問まで/);
  });

  it("今の seed には重複も警告もない", () => {
    const warnings: SeedWarning[] = [];
    expect(() => buildSeedSql(loadSeedSets(), curriculum, warnings)).not.toThrow();
    expect(warnings).toEqual([]);
  });

  it("分けた SQL: 全部の問題集が 1 回ずつ入り、どれも単独で流せる形", () => {
    const sets = loadSeedSets();
    const parts = buildSeedParts(sets, curriculum);
    expect(parts.flatMap((p) => p.setKeys).sort()).toEqual(sets.map((s) => s.key).sort());
    expect(parts.reduce((n, p) => n + p.questions, 0)).toBe(sets.reduce((n, s) => n + s.questions.length, 0));
    for (const p of parts) {
      expect(p.sql).toMatch(/^-- このファイルは/);
      expect(p.sql).toContain("begin;");
      expect(p.sql.trimEnd().endsWith("commit;")).toBe(true);
      expect(p.sql).toContain("insert into public.courses");
      expect(p.sql).toContain("insert into public.units");
      // 教科ごとに分かれている
      expect(new Set(p.setKeys.map((k) => sets.find((s) => s.key === k)!.subject))).toEqual(new Set([p.subject]));
    }
  });

  it("分けた SQL: 大きさの目安を超えたら、問題集の切れ目で分ける", () => {
    const sets = loadSeedSets().filter((s) => s.subject === "social");
    const parts = buildSeedParts(sets, curriculum, 60_000);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.map((p) => p.name)).toEqual(parts.map((_, i) => `05-social-${i + 1}.sql`));
    // 問題集 1 つで目安を超えるときだけ、目安より大きくなる
    for (const p of parts.filter((p) => p.setKeys.length > 1)) {
      expect(Buffer.byteLength(p.sql)).toBeLessThan(60_000 + 40_000); // マスタの分（約 30KB）を足した大きさまで
    }
  });

  it("指定したファイルだけの SQL（ほかの問題集とも key の重複を確かめる）", () => {
    const sets = loadSeedSets();
    const part = buildSelectedSql(sets, new Set(["draft-info-2"]), curriculum);
    expect(part.setKeys).toEqual(["draft-info-2"]);
    expect(part.sql).toContain("ai/info-2/society-01");
    expect(part.sql).not.toContain("ai/info-1/");
    const dup = [...sets, set([{ ...term("ai/info-2/society-01", "別の語"), unit: "info-2.content" }], "dup-set")];
    expect(() => buildSelectedSql(dup, new Set(["dup-set"]), curriculum)).toThrow(/key が重複/);
  });

  it("リポジトリの seed.sql・seed-parts が JSON と同じ内容（npm run seed:build のし忘れがない）", () => {
    const root = join(import.meta.dirname, "../..");
    const sets = loadSeedSets();
    expect(readFileSync(join(root, "supabase/seed.sql"), "utf8")).toBe(buildSeedSql(sets, curriculum));
    const parts = buildSeedParts(sets, curriculum);
    const dir = join(root, "supabase/seed-parts");
    expect(readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()).toEqual(parts.map((p) => p.name).sort());
    for (const p of parts) expect(readFileSync(join(dir, p.name), "utf8"), p.name).toBe(p.sql);
  });
});

describe("形式ごとの見本（docs/question-samples.json。Step 3 の問題生成の手本）", () => {
  const curriculum = loadCurriculum();
  const root = join(import.meta.dirname, "../..");
  const samples = JSON.parse(readFileSync(join(root, "docs/question-samples.json"), "utf8")) as SeedSet[];

  it("8 つの形式がすべてそろっている", () => {
    const kinds = new Set(samples.flatMap((s) => s.questions.map((q) => q.kind)));
    expect([...kinds].sort()).toEqual([...QUESTION_KINDS].sort());
  });

  it("seed と同じ検査を通る（今の seed と key・問題の重複もない）", () => {
    const warnings: SeedWarning[] = [];
    expect(() => buildSeedSql([...loadSeedSets(), ...samples], curriculum, warnings)).not.toThrow();
    expect(warnings).toEqual([]);
  });

  it("先生の CSV 取り込みと同じ検査を通る（ヒントに答えが入っていない など）", () => {
    expectCsvImportClean(samples, curriculum);
  });
});

/** 先生の CSV 取り込み（parseOfficialCsv）と同じ検査に、seed 形式の問題集をかける。 */
function expectCsvImportClean(sets: SeedSet[], curriculum: ReturnType<typeof loadCurriculum>) {
  const { byId } = indexCurriculum(curriculum);
  for (const s of sets) {
    const rows: ExistingQuestion[] = s.questions.map((q, i) => {
      const unit = byId.get(q.unit!)!;
      const inputType = q.inputType ?? s.inputType;
      return {
        id: deterministicUuid(questionKey(s, q, i)),
        key: questionKey(s, q, i),
        course_id: unit.courseId,
        unit_id: unit.id,
        kind: q.kind ?? "term",
        display_text: q.display,
        reading_kana: inputType === "romaji" ? katakanaToHiragana(q.reading ?? "") : null,
        prompt_hint: q.hint ?? null,
        explanation: q.explanation ?? null,
        input_type: inputType,
        difficulty: autoDifficulty([...(inputType === "romaji" ? q.reading! : q.display)].length, inputType),
        origin: "ai_draft",
        source: null,
        extra: q.extra ?? {},
        status: "review",
      };
    });
    for (const courseId of new Set(rows.map((r) => r.course_id!))) {
      const c = curriculum.courses.find((x) => x.id === courseId)!;
      const course = { courseId, courseName: c.name, units: c.units.flatMap((u) => [u, ...(u.children ?? [])]).map((u) => ({ id: u.id, name: u.name })) };
      const inCourse = rows.filter((r) => r.course_id === courseId);
      const parsed = parseOfficialCsv(exportOfficialCsv(inCourse, course), course);
      expect(parsed.errors, courseId).toEqual([]);
      expect(parsed.warnings, courseId).toEqual([]);
      expect(parsed.rows).toHaveLength(inCourse.length);
    }
  }
}

describe("Step 3 で追加した問題（supabase/seed/questions/draft-*-step3-*.json）", () => {
  const curriculum = loadCurriculum();
  const step3 = loadSeedSets().filter((s) => /-step3-/.test(s.key));

  it("ファイルがある", () => {
    expect(step3.length).toBeGreaterThan(0);
  });

  it("seed の検査で警告が出ない", () => {
    const warnings: SeedWarning[] = [];
    buildSeedSql(loadSeedSets(), curriculum, warnings);
    const keys = new Set(step3.flatMap((s) => s.questions.map((q) => q.key)));
    expect(warnings.filter((w) => keys.has(w.key))).toEqual([]);
  });

  it("AI 下書きで、先生の CSV 取り込みと同じ検査を通る", () => {
    for (const s of step3) expect(s.origin, s.key).toBe("ai_draft");
    expectCsvImportClean(step3, curriculum);
  });
});

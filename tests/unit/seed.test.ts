import { describe, expect, it } from "vitest";
import {
  autoDifficulty,
  buildSeedSql,
  deterministicUuid,
  FORMULA_RE,
  indexCurriculum,
  loadCurriculum,
  loadSeedSets,
  questionKey,
  type SeedSet,
} from "../../scripts/build-seed.mts";
import { parseYear } from "@/lib/questions/kinds";
import { exportOfficialCsv, parseOfficialCsv, type ExistingQuestion } from "@/lib/questions/official-csv";
import { buildGraph, TypingMatcher } from "@/lib/typing";
import { katakanaToHiragana } from "@/lib/typing/romaji/normalize";

const sets = loadSeedSets();
const curriculum = loadCurriculum();
const { byId, byLabel } = indexCurriculum(curriculum);

describe("シードデータ", () => {
  it("6教科すべてと教科横断に公式問題集がある", () => {
    const subjects = new Set(sets.map((s) => s.subject));
    expect([...subjects].sort()).toEqual(["cross", "english", "info", "japanese", "math", "science", "social"]);
  });

  it("年代の問題は「年 → 出来事」で打つ読みも取り出せる", () => {
    const years = sets.flatMap((s) => s.questions.filter((q) => (q.kind ?? s.kind) === "year"));
    expect(years.length).toBeGreaterThan(0);
    for (const q of years) {
      const y = parseYear(q.display, katakanaToHiragana(q.reading ?? ""));
      expect(y?.eventReading, q.display).toBeTruthy();
      const m = new TypingMatcher(buildGraph(y!.eventReading!, "romaji", { autoIndent: false }));
      while (!m.isFinished) expect(m.input(m.nextKey!).correct).toBe(true);
    }
  });

  it("AI の下書きは確認待ちで入る（生徒にはまだ出ない）", () => {
    const sql = buildSeedSql(sets);
    const drafts = sets.filter((s) => s.origin === "ai_draft");
    expect(drafts.length).toBeGreaterThan(0);
    for (const s of drafts) expect(sql).toContain(s.title.replace(/'/g, "''"));
    expect(sql).toMatch(/'ai_draft'/);
    expect(sql).not.toMatch(/'published', 'ai_draft'/);
  });

  describe("AI の下書き（7-E）", () => {
    const drafts = sets
      .filter((s) => !s.testPool)
      .flatMap((s) =>
        s.questions
          .filter((q) => (q.origin ?? s.origin) === "ai_draft")
          .map((q) => ({ ...q, kind: q.kind ?? s.kind ?? "term", inputType: q.inputType ?? s.inputType })),
      );

    it("7-E の下書きは「ai/科目/単元-番号」の key を持ち、どの下書きにもヒントと解説がある", () => {
      const keyed = drafts.filter((q) => q.key?.startsWith("ai/"));
      expect(keyed.length).toBeGreaterThan(200);
      for (const q of keyed) expect(q.key).toMatch(/^ai\/[a-z0-9-]+\/[a-z0-9-]+-\d{2,3}$/);
      for (const q of drafts) {
        expect(q.hint, q.display).toBeTruthy();
        expect(q.explanation, q.display).toBeTruthy();
      }
    });

    it("ヒント（クイズのお題）に答えがそのまま入っていない", () => {
      for (const q of drafts) {
        const hint = q.hint ?? "";
        if (q.kind === "cloze" || q.kind === "explain") continue;
        if (q.kind === "year") {
          const y = parseYear(q.display, katakanaToHiragana(q.reading ?? ""))!;
          // 「出来事 → 年」でも「年 → 出来事」でも答えが見えないように
          expect(hint.includes(y.year), `${q.display} のヒントに年`).toBe(false);
          expect(hint.includes(y.event), `${q.display} のヒントに出来事`).toBe(false);
          continue;
        }
        expect(hint.toLowerCase().includes(q.display.toLowerCase()), `${q.display} のヒント`).toBe(false);
        if (q.inputType === "romaji") expect(katakanaToHiragana(hint).includes(katakanaToHiragana(q.reading ?? "")), q.display).toBe(false);
      }
    });

    it("説明文には必ずキーワードがあり、模範解答に入っている（将来の自由記述の判定に使う）", () => {
      const explains = sets.flatMap((s) => s.questions.filter((q) => (q.kind ?? s.kind) === "explain"));
      expect(explains.length).toBeGreaterThan(20);
      for (const q of explains) {
        const keywords = (q.extra as { keywords?: string[] } | undefined)?.keywords ?? [];
        expect(keywords.length, q.display).toBeGreaterThanOrEqual(1);
        for (const k of keywords) expect(q.display, k).toContain(k);
        expect([...q.display].length, q.display).toBeLessThanOrEqual(100);
      }
    });

    it("書き出した CSV を、先生の CSV 取り込みと同じ検査にかけてもエラーにならない", () => {
      const byCourse = new Map<string, ExistingQuestion[]>();
      for (const s of sets.filter((x) => !x.testPool)) {
        s.questions.forEach((q, i) => {
          if ((q.origin ?? s.origin) !== "ai_draft") return;
          const unit = byId.get(q.unit ?? s.unit ?? "") ?? byLabel.get(q.unit ?? s.unit ?? "")!;
          const inputType = q.inputType ?? s.inputType;
          const list = byCourse.get(unit.courseId) ?? [];
          list.push({
            id: deterministicUuid(questionKey(s, q, i)),
            key: questionKey(s, q, i),
            course_id: unit.courseId,
            unit_id: unit.id,
            kind: q.kind ?? s.kind ?? "term",
            display_text: q.display,
            reading_kana: inputType === "romaji" ? katakanaToHiragana(q.reading ?? "") : null,
            prompt_hint: q.hint ?? null,
            explanation: q.explanation ?? null,
            input_type: inputType,
            difficulty: q.difficulty ?? autoDifficulty([...(inputType === "romaji" ? q.reading! : q.display)].length, inputType),
            origin: "ai_draft",
            source: q.source ?? null,
            extra: q.extra ?? {},
            status: "review",
          });
          byCourse.set(unit.courseId, list);
        });
      }
      expect(byCourse.size).toBeGreaterThan(5);
      for (const [courseId, qs] of byCourse) {
        const c = curriculum.courses.find((x) => x.id === courseId)!;
        const units = c.units.flatMap((u) => [u, ...(u.children ?? [])]).map((u) => ({ id: u.id, name: u.name }));
        const course = { courseId, courseName: c.name, units };
        const parsed = parseOfficialCsv(exportOfficialCsv(qs, course), course);
        expect(parsed.errors, courseId).toEqual([]);
        expect(parsed.rows).toHaveLength(qs.length);
      }
    });

    it("穴埋めの答えは 1 語で、空欄に入れると文になる", () => {
      for (const q of drafts.filter((d) => d.kind === "cloze")) {
        expect(q.display, q.hint).toMatch(/^[A-Za-z'-]+$/);
      }
    });
  });

  it("seed を再実行しても、先生が確認・変更した状態を戻さない", () => {
    const sql = buildSeedSql(sets.slice(0, 1), curriculum);
    // 教科担当が確認した問題は上書きしない
    expect(sql).toMatch(/where public\.questions\.reviewed_by is null;/);
    // 内容が同じなら状態（公開・差し戻し・停止）を残す
    expect(sql).toMatch(/status = case when \(public\.questions\.display_text, .*\) is not distinct from \(excluded\.display_text, .*\) then public\.questions\.status else excluded\.status end/);
  });

  it("問題集の key が重複しない", () => {
    const keys = sets.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("UUID は決定的で、形式が正しい", () => {
    expect(deterministicUuid("a")).toBe(deterministicUuid("a"));
    expect(deterministicUuid("a")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("SQL を生成できる（読みがなの文字種を検証）", () => {
    expect(() => buildSeedSql(sets, curriculum)).not.toThrow();
  });

  it("練習用の問題は全問、科目・単元のマスタにある単元に割り当てられている", () => {
    for (const set of sets.filter((s) => !s.testPool)) {
      for (const q of set.questions) {
        const ref = q.unit ?? set.unit;
        const unit = byId.get(ref!) ?? byLabel.get(ref!);
        expect(unit, `${set.key}: ${q.display}（${ref}）`).toBeDefined();
        expect(unit!.subject).toBe(set.subject);
      }
    }
  });

  it("7-A より前の問題は key が「問題集の key#何問目か」で、UUID が変わらない（成績が引き継がれる）", () => {
    const set = sets.find((s) => s.key === "official-science-terms")!;
    expect(questionKey(set, set.questions[3], 3)).toBe("official-science-terms#3");
    const sql = buildSeedSql([set], curriculum);
    expect(sql).toContain(`'${deterministicUuid("official-science-terms#3")}', 'official-science-terms#3'`);
  });

  it("問題は ID ごとに上書きし、JSON から消えた問題は削除せず停止にする（生徒の成績を消さない）", () => {
    const sql = buildSeedSql(sets.slice(0, 1), curriculum);
    expect(sql).toMatch(/on conflict \(id\) do update set key = excluded\.key, set_id = excluded\.set_id/);
    expect(sql).toMatch(/update public\.questions set status = 'suspended' where set_id = '[0-9a-f-]+' and status <> 'suspended' and id not in \(/);
    expect(sql).not.toMatch(/delete from public\.questions/);
  });

  it("公式問題集は is_official = true で入る", () => {
    const sql = buildSeedSql(sets.slice(0, 1), curriculum);
    expect(sql).toMatch(/is_official_test_pool, is_official, created_by\)/);
    expect(sql).toMatch(/, true, null\)\non conflict/);
  });

  describe("問題の形式・公開状態の検証", () => {
    const base = (q: Partial<SeedSet["questions"][number]>, set: Partial<SeedSet> = {}): SeedSet => ({
      key: "t-set",
      subject: "science",
      inputType: "english",
      title: "t",
      description: "t",
      unit: "chem-basic.structure",
      ...set,
      questions: [{ display: "H2O", hint: "水", explanation: "x", ...q }],
    });

    it("化学式は半角英数字（H2O）だけ。下付き文字（H₂O）はエラー", () => {
      expect(() => buildSeedSql([base({ kind: "formula" })], curriculum)).not.toThrow();
      expect(() => buildSeedSql([base({ kind: "formula", display: "H₂O" })], curriculum)).toThrow(/化学式/);
      expect(() => buildSeedSql([base({ kind: "formula", reading: "えいちつーおー" }, { inputType: "romaji" })], curriculum)).toThrow(/化学式/);
      for (const f of ["H2O", "CO2", "NaCl", "Ca(OH)2", "NH4+", "SO4^2-", "C6H12O6"]) expect(f).toMatch(FORMULA_RE);
      for (const f of ["H₂O", "CO₂", "Ｈ2Ｏ", "SO₄²⁻"]) expect(f).not.toMatch(FORMULA_RE);
    });

    it("AI の下書きは確認待ちで入り、公開にはできない", () => {
      const sql = buildSeedSql([base({ origin: "ai_draft" })], curriculum);
      expect(sql).toContain("'term', 'review', 'ai_draft'");
      expect(() => buildSeedSql([base({ origin: "ai_draft", status: "published" })], curriculum)).toThrow(/AI の下書き/);
    });

    it("単元がマスタに無い・教科が違う・key が重複するとエラー", () => {
      expect(() => buildSeedSql([base({ unit: "化学基礎 > 存在しない単元" })], curriculum)).toThrow(/curriculum\.json/);
      expect(() => buildSeedSql([base({ unit: "info-1.python" })], curriculum)).toThrow(/教科/);
      expect(() => buildSeedSql([base({ key: "dup" }), { ...base({ key: "dup" }), key: "t-set-2" }], curriculum)).toThrow(/重複/);
    });

    it("説明文の形式は追加情報（型・キーワード・模範解答）を extra に持てる", () => {
      const set = base(
        {
          kind: "explain",
          display: "光合成とは、光のエネルギーを使って二酸化炭素と水から有機物をつくるはたらき",
          reading: "こうごうせいとは、ひかりのエネルギーをつかってにさんかたんそとみずからゆうきぶつをつくるはたらき",
          unit: "cross-explain.define",
          extra: { template: "define", topic: "光合成とは何か", keywords: ["光", "二酸化炭素", "有機物"] },
        },
        { subject: "cross", inputType: "romaji", unit: undefined },
      );
      const sql = buildSeedSql([set], curriculum);
      expect(sql).toContain("'explain', 'published', 'legacy'");
      expect(sql).toContain('"template":"define"');
    });
  });

  describe("科目・単元のマスタ", () => {
    it("学習指導要領の主要5教科＋情報の科目（英語は分野）と、教科横断の 2 科目がある（計 37）", () => {
      expect(curriculum.courses).toHaveLength(37);
      const count = (subject: string) => curriculum.courses.filter((c) => c.subject === subject).length;
      expect({
        japanese: count("japanese"),
        math: count("math"),
        english: count("english"),
        science: count("science"),
        social: count("social"),
        info: count("info"),
        cross: count("cross"),
      }).toEqual({ japanese: 6, math: 6, english: 4, science: 9, social: 8, info: 2, cross: 2 });
    });

    it("教科横断（説明テンプレート）は 定義・比較・因果・手順・根拠 の 5 つの型を持つ", () => {
      const c = curriculum.courses.find((x) => x.id === "cross-explain")!;
      expect(c.units.map((u) => u.name)).toEqual(["定義する", "比較する", "因果を説明する", "手順を説明する", "根拠を示す"]);
    });

    it("どの科目にも単元があり、単元の表示は 60 文字以内", () => {
      for (const c of curriculum.courses) expect(c.units.length, c.name).toBeGreaterThan(0);
      for (const u of byId.values()) expect(u.label.length).toBeLessThanOrEqual(60);
    });
  });

  for (const set of sets) {
    it(`${set.title}: 全問がガイドどおりにミスなしで打ち切れる`, () => {
      for (const q of set.questions) {
        const inputType = q.inputType ?? set.inputType;
        const target = inputType === "romaji" ? q.reading! : q.display;
        const m = new TypingMatcher(buildGraph(target, inputType, { autoIndent: false }));
        let guard = 0;
        while (!m.isFinished && guard++ < 2000) {
          expect(m.input(m.nextKey!).correct, `${q.display}`).toBe(true);
        }
        expect(m.isFinished, q.display).toBe(true);
        // 評価テストの出題は表示打ちだけなので、ヒント・解説は練習用の問題集だけに求める
        if (!set.testPool) {
          expect(q.hint, `${q.display} のヒント`).toBeTruthy();
          expect(q.explanation, `${q.display} の解説`).toBeTruthy();
        }
      }
    });
  }

  describe("評価テストの出題プール", () => {
    const pools = sets.filter((s) => s.testPool);
    const difficultyOf = (set: (typeof sets)[number], q: (typeof sets)[number]["questions"][number]) => {
      const inputType = q.inputType ?? set.inputType;
      const target = inputType === "romaji" ? q.reading! : q.display;
      return q.difficulty ?? autoDifficulty([...target].length, inputType);
    };

    it("6教科すべてにプールがある", () => {
      expect(pools.map((s) => s.subject).sort()).toEqual(["english", "info", "japanese", "math", "science", "social"]);
    });

    it("各プールに難易度 1〜5 がそろっている", () => {
      for (const set of pools) {
        const levels = new Set(set.questions.map((q) => difficultyOf(set, q)));
        expect([...levels].sort(), set.title).toEqual([1, 2, 3, 4, 5]);
      }
    });

    it("全体で かな と 英字 の両方を含み、どちらも 3 割以上ある", () => {
      const all = pools.flatMap((set) => set.questions.map((q) => q.inputType ?? set.inputType));
      const kana = all.filter((t) => t === "romaji").length / all.length;
      expect(kana).toBeGreaterThan(0.3);
      expect(kana).toBeLessThan(0.7);
    });

    it("プールは非公開・評価テスト用として出力される", () => {
      const sql = buildSeedSql(pools, curriculum);
      expect(sql).toMatch(/, false, true, true, null\)/);
      expect(sql).not.toMatch(/, true, false, true, null\)/);
    });
  });
});

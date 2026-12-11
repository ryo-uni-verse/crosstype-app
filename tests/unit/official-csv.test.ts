import { describe, expect, it } from "vitest";
import {
  diffImport,
  exportOfficialCsv,
  parseOfficialCsv,
  toRpcRows,
  type CourseUnits,
  type ExistingQuestion,
} from "@/lib/questions/official-csv";

const course: CourseUnits = {
  courseId: "chem-basic",
  courseName: "化学基礎",
  units: [
    { id: "chem-basic.structure", name: "物質の構成" },
    { id: "chem-basic.change", name: "物質の変化とその利用" },
  ],
};
const map = (...qs: Array<ExistingQuestion & { official?: boolean; subjectOk?: boolean }>) =>
  new Map(qs.map((q) => [q.key!, { official: true, subjectOk: true, ...q }]));
const H = "キー,単元,形式,問題,読み,入力,ヒント,解説,難易度,作成,出典,追加情報";
const csv = (...lines: string[]) => [H, ...lines].join("\n");

const existing = (over: Partial<ExistingQuestion> = {}): ExistingQuestion => ({
  id: "00000000-0000-4000-8000-000000000001",
  key: "chem-basic/water",
  course_id: "chem-basic",
  unit_id: "chem-basic.structure",
  kind: "formula",
  display_text: "H2O",
  reading_kana: null,
  prompt_hint: "水",
  explanation: "水分子",
  input_type: "english",
  difficulty: 1,
  origin: "teacher",
  source: null,
  extra: {},
  status: "published",
  ...over,
});

describe("公式問題の CSV 取り込み: 検証", () => {
  it("正しい行を読み、単元は ID・単元名・「科目 > 単元」のどれでもよい", () => {
    const r = parseOfficialCsv(
      csv(
        ",物質の構成,化学式,H2O,,英字,水,水分子,,先生,教科書 p.10,",
        ',chem-basic.change,用語,酸化,さんか,かな,物質が酸素と結びつく変化,電子を失う変化でもある。,,AI 下書き,,"{""note"":""x""}"',
        ",化学基礎 > 物質の構成,,同素体,どうそたい,,同じ元素からなる性質の異なる単体,ダイヤモンドと黒鉛など。,,,,",
      ),
      course,
    );
    expect(r.errors).toEqual([]);
    expect(r.rows.map((x) => [x.unit_id, x.kind, x.input_type, x.origin])).toEqual([
      ["chem-basic.structure", "formula", "english", "teacher"],
      ["chem-basic.change", "term", "romaji", "ai_draft"],
      ["chem-basic.structure", "term", "romaji", "teacher"],
    ]);
    expect(r.rows[0].source).toBe("教科書 p.10");
    expect(r.rows[1].extra).toEqual({ note: "x" });
    // キーが無い行は新しい key を付ける（科目 ID/ランダム）
    expect(r.rows[0].isNew).toBe(true);
    expect(r.rows[0].key).toMatch(/^chem-basic\/[a-z0-9]{12}$/);
    expect(toRpcRows(r.rows)[0]).not.toHaveProperty("line");
  });

  it("打てない文字・下付きの化学式・単元の誤り・ヒントに答え・重複をすべてエラーにする", () => {
    const r = parseOfficialCsv(
      csv(
        ",物質の構成,化学式,H₂O,,英字,水,,,,,", // 下付き
        ",存在しない単元,用語,原子,げんし,かな,物質をつくる最小の粒子,,,,,",
        ",物質の構成,用語,原子核,げんしかく,かな,原子核とは原子の中心,,,,,", // ヒントに答え
        ",物質の構成,用語,電子,でんし,かな,,,,,,", // ヒントなし
        ",物質の構成,用語,陽子,ようし,かな,正の電荷をもつ粒子,,,,,",
        ",物質の構成,用語,陽子,ようし,かな,正の電荷をもつ粒子,,,,,", // 重複
        ",物質の構成,用語,中性子,ちゅうせいし★,かな,電荷をもたない粒子,,,,,", // 読みに使えない文字
        "Bad Key,物質の構成,用語,分子,ぶんし,かな,原子が結びついた粒子,,,,,",
        ",物質の構成,用語,イオン,いおん,かな,電荷をもつ粒子,,9,,,",
      ),
      course,
    );
    const lines = r.errors.map((e) => e.line);
    expect(lines).toEqual(expect.arrayContaining([2, 3, 4, 5, 7, 8, 9, 10]));
    expect(r.errors.find((e) => e.line === 2)?.message).toMatch(/化学式|打てない/);
    expect(r.errors.find((e) => e.line === 3)?.message).toMatch(/化学基礎 にありません/);
    expect(r.errors.find((e) => e.line === 4)?.message).toMatch(/ヒントに答え/);
    expect(r.errors.find((e) => e.line === 7)?.message).toMatch(/6 行目と同じ問題/);
    // エラーの行は反映する行に入れない
    expect(r.rows.map((x) => x.display_text)).toEqual(["陽子"]);
  });

  it("見出しが無い・空の CSV はエラー", () => {
    expect(parseOfficialCsv("a,b,c\n1,2,3", course).errors[0].message).toMatch(/見出し/);
    expect(parseOfficialCsv("", course).errors[0].message).toMatch(/空/);
    expect(parseOfficialCsv(H, course).errors[0].message).toMatch(/1 行も/);
  });

  it("並べ替え・穴埋め・説明文・年代は形式ごとの書き方を確かめる", () => {
    const ok = parseOfficialCsv(
      csv(
        ',物質の構成,説明文,原子は物質をつくる最小の粒子である,げんしはぶっしつをつくるさいしょうのりゅうしである,かな,原子とは何か,,,,,"{""template"":""define"",""keywords"":[""粒子""]}"',
        ",物質の構成,穴埋め,atom,,英字,An ( ) is the smallest particle.,,,,,",
        ",物質の構成,並べ替え,It is an atom,,英字,それは原子です,,,,,",
      ),
      course,
    );
    expect(ok.errors).toEqual([]);
    expect(ok.rows.map((r) => r.kind)).toEqual(["explain", "cloze", "reorder"]);

    // 穴埋めは答えが同じでも、文が違えば別の問題（同じ文なら重複）
    const cloze = parseOfficialCsv(
      csv(
        ",物質の構成,穴埋め,to,,英字,I want ( ) go.,,,,,",
        ",物質の構成,穴埋め,to,,英字,I'm looking forward ( ) it.,,,,,",
        ",物質の構成,穴埋め,to,,英字,I want ( ) go.,,,,,",
      ),
      course,
    );
    expect(cloze.errors.map((e) => e.line)).toEqual([4]);

    const bad = parseOfficialCsv(
      csv(
        ',物質の構成,説明文,原子は粒子である,げんしはりゅうしである,かな,原子とは,,,,,"{""keywords"":[""分子""]}"',
        ",物質の構成,穴埋め,atom,,英字,An atom is small.,,,,,",
        ",物質の構成,並べ替え,atom,,英字,原子,,,,,",
        ",物質の構成,年代,鉄砲伝来,てっぽうでんらい,かな,種子島,,,,,",
      ),
      course,
    );
    expect(bad.errors.map((e) => e.line)).toEqual([2, 3, 4, 5]);
  });
});

describe("公式問題の CSV 取り込み: 差分", () => {
  const parse = (...lines: string[]) => parseOfficialCsv(csv(...lines), course);

  it("キーが同じで内容が同じなら変化なし、違えば変更（項目ごとの前後）、新しい行は追加", () => {
    const p = parse(
      "chem-basic/water,物質の構成,化学式,H2O,,英字,水,水分子,1,先生,,",
      "chem-basic/co2,物質の構成,化学式,CO2,,英字,二酸化炭素,,1,先生,,",
      ",物質の構成,化学式,NaCl,,英字,塩化ナトリウム,,,先生,,",
    );
    const co2 = existing({ id: "2", key: "chem-basic/co2", display_text: "CO", prompt_hint: "一酸化炭素", explanation: null });
    const d = diffImport(p, map(existing(), co2), [existing(), co2], [], "chem-basic");
    expect(d.errors).toEqual([]);
    expect(d.unchanged).toBe(1);
    expect(d.added.map((r) => r.display_text)).toEqual(["NaCl"]);
    expect(d.changed).toHaveLength(1);
    expect(d.changed[0].fields).toEqual([
      { field: "問題", before: "CO", after: "CO2" },
      { field: "ヒント", before: "一酸化炭素", after: "二酸化炭素" },
    ]);
    expect(d.missing).toEqual([]);
  });

  it("CSV に無い科目の問題は停止の候補になり、ほかの問題集のキーはエラー", () => {
    const p = parse("teacher-own#0,物質の構成,用語,原子,げんし,かな,物質をつくる最小の粒子,,,,,");
    const d = diffImport(
      p,
      map(existing({ key: "teacher-own#0", official: false, kind: "term" } as never)),
      [existing()],
      [],
      "chem-basic",
    );
    expect(d.errors[0].message).toMatch(/ほかの問題集/);
    expect(d.missing.map((q) => q.key)).toEqual(["chem-basic/water"]);
  });

  it("追加情報はキーの順が違っても同じとみなす・同じ問題がほかの科目にあれば注意", () => {
    const p = parse('chem-basic/water,物質の構成,化学式,H2O,,英字,水,水分子,1,先生,,"{""b"":1,""a"":2}"');
    const d = diffImport(
      p,
      map(existing({ extra: { a: 2, b: 1 } })),
      [],
      [existing({ id: "9", key: "chem/water", course_id: "chem", course_name: "化学" })],
      "chem-basic",
    );
    expect(d.unchanged).toBe(1);
    expect(d.warnings.some((w) => /「化学」にもあります/.test(w.message))).toBe(true);
  });
});

describe("公式問題の CSV 書き出し", () => {
  it("書き出した CSV をそのまま取り込むと、変化なしになる（往復できる）", () => {
    const qs = [
      existing(),
      existing({
        id: "2",
        key: "official-science-terms#5",
        kind: "term",
        display_text: "酸化",
        reading_kana: "さんか",
        input_type: "romaji",
        prompt_hint: "物質が酸素と結びつく変化",
        explanation: "=電子を失う変化",
        difficulty: 2,
        unit_id: "chem-basic.change",
        origin: "legacy",
        source: "資料集",
        extra: { note: "x, y" },
      }),
    ];
    const text = exportOfficialCsv(qs, course);
    expect(text.startsWith("﻿キー,単元,形式,問題")).toBe(true);
    const p = parseOfficialCsv(text, course);
    expect(p.errors).toEqual([]);
    const d = diffImport(p, map(...qs), qs, [], "chem-basic");
    expect(d.unchanged).toBe(2);
    expect(d.changed).toEqual([]);
    expect(d.added).toEqual([]);
    expect(d.missing).toEqual([]);
  });
});

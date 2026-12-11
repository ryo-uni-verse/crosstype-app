import { describe, expect, it } from "vitest";
import { autoDifficulty as seedDifficulty } from "../../scripts/build-seed.mts";
import { exportCsv, exportJson, importCsv, importFile, importJson, parseCsv } from "@/lib/sets/io";
import { autoDifficulty, difficultyOf, emptyDraft, toDbRow, validateDraft, type QuestionDraft } from "@/lib/sets/question";

const draft = (p: Partial<QuestionDraft>): QuestionDraft => ({ ...emptyDraft(), ...p });

describe("問題の検証", () => {
  it("難易度の自動判定はシードと同じ", () => {
    for (const t of ["romaji", "english", "code"] as const)
      for (let n = 1; n <= 50; n++) expect(autoDifficulty(n, t)).toBe(seedDifficulty(n, t));
  });

  it("必須項目と読みの文字種", () => {
    expect(validateDraft(draft({}))).toMatch(/問題（表示）/);
    expect(validateDraft(draft({ display_text: "光合成" }))).toMatch(/読み/);
    expect(validateDraft(draft({ display_text: "光合成", reading_kana: "光" }))).toMatch(/使えない文字/);
    expect(validateDraft(draft({ display_text: "光合成", reading_kana: "こうごうせい" }))).toBeNull();
    // カタカナの読みはひらがなにして受け付ける
    expect(validateDraft(draft({ display_text: "ミトコンドリア", reading_kana: "ミトコンドリア" }))).toBeNull();
    expect(toDbRow(draft({ display_text: " ミトコンドリア ", reading_kana: "ミトコンドリア" }))).toMatchObject({
      display_text: "ミトコンドリア",
      reading_kana: "みとこんどりあ",
    });
  });

  it("英字・コードは全角文字を拒否し、読みは保存しない", () => {
    expect(validateDraft(draft({ input_type: "english", display_text: "photosynthesis" }))).toBeNull();
    expect(validateDraft(draft({ input_type: "english", display_text: "光" }))).toMatch(/打てない/);
    // 全角英数は半角にして打たせる
    expect(validateDraft(draft({ input_type: "english", display_text: "ｐｈｏｔｏ" }))).toBeNull();
    const code = draft({ input_type: "code", display_text: "for i in range(3):\n    print(i)\n\n", reading_kana: "x" });
    expect(validateDraft(code)).toBeNull();
    expect(toDbRow(code)).toMatchObject({ display_text: "for i in range(3):\n    print(i)", reading_kana: null });
  });

  it("難易度は指定があればそれを使う", () => {
    expect(difficultyOf(draft({ display_text: "a", reading_kana: "あ" }))).toBe(1);
    expect(difficultyOf(draft({ display_text: "a", reading_kana: "あ", difficulty: 4 }))).toBe(4);
  });
});

describe("CSV の読み書き", () => {
  it("RFC 4180（引用・改行・二重引用符・BOM）", () => {
    expect(parseCsv('\uFEFFa,b\r\n"x,1","he said ""hi"""\n"multi\nline",\n')).toEqual([
      ["a", "b"],
      ["x,1", 'he said "hi"'],
      ["multi\nline", ""],
    ]);
  });

  it("日本語の見出しと種別の別名", () => {
    const r = importCsv("問題,読み,入力種別,ヒント\n光合成,こうごうせい,かな,植物\nmitochondria,,英字,\n");
    expect(r.errors).toEqual([]);
    expect(r.drafts.map((d) => [d.display_text, d.input_type, d.prompt_hint])).toEqual([
      ["光合成", "romaji", "植物"],
      ["mitochondria", "english", ""],
    ]);
  });

  it("書き出したものを読み込むと元に戻る（数式よけの ' も外す）", () => {
    const qs = [
      { display_text: "x = -b", reading_kana: null, input_type: "english" as const, prompt_hint: "=式", explanation: null, difficulty: 2, unit: "情報I > テスト" },
      { display_text: "if x:\n    y = 1", reading_kana: null, input_type: "code" as const, prompt_hint: null, explanation: 'a,"b"', difficulty: 3, unit: null },
      { display_text: "光合成", reading_kana: "こうごうせい", input_type: "romaji" as const, prompt_hint: null, explanation: null, difficulty: 3, unit: null },
    ];
    const csv = exportCsv(qs);
    expect(csv).toContain("'=式");
    const back = importCsv(csv);
    expect(back.errors).toEqual([]);
    expect(back.drafts.map(toDbRow)).toEqual(
      qs.map((q) => ({ id: undefined, ...q, prompt_hint: q.prompt_hint, explanation: q.explanation })),
    );
    const json = exportJson({ title: "T", subject: "info", description: "" }, qs);
    expect(importFile("set.json", json).drafts.map(toDbRow)).toEqual(back.drafts.map(toDbRow));
  });

  it("壊れた行は理由付きで読み飛ばし、分からない値は既定にする", () => {
    const r = importCsv("display_text,reading_kana,input_type,difficulty\n,あ,romaji,\nok,,klingon,9\n");
    expect(r.drafts).toMatchObject([{ display_text: "ok", input_type: "english", difficulty: null }]);
    expect(r.errors).toHaveLength(3);
    expect(r.errors[0]).toMatch(/^2 行目/);
    expect(r.errors[1]).toMatch(/^3 行目.*klingon/);
  });
});

describe("JSON の読み込み", () => {
  it("シードと同じ形（既定の inputType を引き継ぐ）", () => {
    const r = importJson(
      JSON.stringify({ title: "英単語", subject: "english", inputType: "english", questions: [{ display: "apple", hint: "りんご" }] }),
    );
    expect(r.meta?.title).toBe("英単語");
    expect(r.drafts).toEqual([
      { display_text: "apple", reading_kana: "", input_type: "english", prompt_hint: "りんご", explanation: "", difficulty: null, unit: "" },
    ]);
  });

  it("単元（unit）も読み書きできる。見出しは「単元」でもよい", () => {
    const r = importCsv("問題,ヒント,単元\napple,りんご,英語 > 基本単語\n");
    expect(r.drafts[0].unit).toBe("英語 > 基本単語");
    expect(toDbRow({ ...r.drafts[0], unit: "  " }).unit).toBeNull();
    const j = importJson(JSON.stringify({ questions: [{ display: "x", unit: "情報I > データ" }] }));
    expect(j.drafts[0].unit).toBe("情報I > データ");
    expect(validateDraft({ ...j.drafts[0], unit: "あ".repeat(61) })).toMatch(/単元/);
  });

  it("配列だけでもよい・壊れた JSON はエラー", () => {
    expect(importJson('[{"display":"光","reading":"ひかり"}]').drafts[0].input_type).toBe("romaji");
    expect(importJson("{oops").errors[0]).toMatch(/JSON/);
    expect(importJson('{"title":"x"}').errors[0]).toMatch(/questions/);
  });
});

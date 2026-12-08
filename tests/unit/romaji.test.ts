import { describe, expect, it } from "vitest";
import { buildGraph, DEFAULT_PREFS, learnPrefs, TypingMatcher, UntypeableTextError, type TypingPrefs } from "@/lib/typing";
import { normalizeKana } from "@/lib/typing/romaji/normalize";
import { KANA_TABLE } from "@/lib/typing/romaji/table";

/** keys を順に入力し、ミス数と完了したかを返す */
function typeAll(target: string, keys: string, prefs: TypingPrefs = DEFAULT_PREFS) {
  const m = new TypingMatcher(buildGraph(target, "romaji"), prefs);
  let misses = 0;
  for (const k of keys) if (!m.input(k).correct) misses++;
  return { misses, finished: m.isFinished, matcher: m };
}

const accepts = (target: string, keys: string) => {
  const r = typeAll(target, keys);
  return r.misses === 0 && r.finished;
};

/** 表示されるおすすめキーだけを押し続けて、ミスなしで完了できるか */
function followGuide(target: string, prefs: TypingPrefs = DEFAULT_PREFS) {
  const m = new TypingMatcher(buildGraph(target, "romaji"), prefs);
  const first = m.remaining;
  let guard = 0;
  while (!m.isFinished && guard++ < 1000) {
    const key = m.nextKey!;
    const r = m.input(key);
    if (!r.correct) return { ok: false, first, typed: m.typed, key };
  }
  return { ok: m.isFinished && m.typed === first, first, typed: m.typed };
}

/** 生きている仮説からランダムに 1 キー選ぶ（どの別解の経路でも完了できることの検査用） */
function randomWalk(target: string, rand: () => number) {
  const m = new TypingMatcher(buildGraph(target, "romaji"));
  const graph = m.graph;
  // 各位置でランダムに単位と綴りを選んだ文字列を作る
  let pos = 0;
  let keys = "";
  while (pos < graph.text.length) {
    const units = graph.unitsAt(pos);
    const u = units[Math.floor(rand() * units.length)];
    keys += u.candidates[Math.floor(rand() * u.candidates.length)];
    pos += u.len;
  }
  let misses = 0;
  for (const k of keys) if (!m.input(k).correct) misses++;
  return { keys, misses, finished: m.isFinished };
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("候補表の網羅", () => {
  // ん は文末だと nn/xn/n' のみ、っ は文末だと ltu/xtu… のみ → 全候補が単独で通るはず
  for (const [kana, cands] of Object.entries(KANA_TABLE)) {
    it(`${kana}: ${cands.join(" / ")}`, () => {
      for (const c of cands) expect(accepts(kana, c), `${kana} ← ${c}`).toBe(true);
    });
  }
});

describe("揺れのある綴り", () => {
  it.each([
    ["し", ["si", "shi", "ci"]],
    ["ち", ["ti", "chi"]],
    ["つ", ["tu", "tsu"]],
    ["ふ", ["hu", "fu"]],
    ["じ", ["zi", "ji"]],
    ["しゃ", ["sya", "sha", "silya", "sixya", "shilya", "cixya"]],
    ["ちょ", ["tyo", "cho", "cyo", "tilyo", "chixyo"]],
    ["じゃ", ["ja", "zya", "jya", "zilya", "jixya"]],
    ["てぃ", ["thi", "teli", "texi", "telyi"]],
    ["ふぁ", ["fa", "fwa", "hula", "fuxa"]],
    ["くぁ", ["qa", "kwa", "qwa", "kula", "quxa"]],
  ])("%s", (kana, inputs) => {
    for (const k of inputs) expect(accepts(kana, k), `${kana} ← ${k}`).toBe(true);
  });
});

describe("ん", () => {
  it.each([
    ["ほんき", ["honki", "honnki", "hoxnki", "hon'ki"]],
    ["かんい", ["kanni", "kaxni", "kan'i"]],
    ["ほんや", ["honnya", "hoxnya"]],
    ["こんにちは", ["konnnitiha", "kon'nitiha", "konnnichiha"]],
    ["ぶんか", ["bunka", "bunnka"]],
    ["ほん", ["honn", "hoxn", "hon'"]],
    ["ほんっか", ["honkka", "honnkka", "honltuka"]],
    ["んん", ["nnnn", "nxn", "xnxn"]],
    ["きんー", ["kin-", "kinn-"]],
  ])("%s", (kana, inputs) => {
    for (const k of inputs) expect(accepts(kana, k), `${kana} ← ${k}`).toBe(true);
  });

  it.each([
    ["かんい", "kani"], // かに になってしまう
    ["ほんや", "honya"], // ほにゃ になってしまう
    ["んな", "nna"], // IME では んあ
    ["ほん", "hon"], // 文末の n だけでは確定しない
  ])("%s を %s では打ち切れない", (kana, keys) => {
    expect(accepts(kana, keys)).toBe(false);
  });

  it("n 1 打のあと母音は ミス、n なら nn として受理", () => {
    const m = new TypingMatcher(buildGraph("かんい", "romaji"));
    for (const k of "kan") expect(m.input(k).correct).toBe(true);
    expect(m.input("i").correct).toBe(false);
    expect(m.input("n").correct).toBe(true);
    expect(m.input("i").correct).toBe(true);
    expect(m.isFinished).toBe(true);
  });
});

describe("っ", () => {
  it.each([
    ["きっぷ", ["kippu", "kiltupu", "kixtupu", "kiltsupu", "kixtsuhu".replace("hu", "pu")]],
    ["まっちゃ", ["mattya", "maccha", "matcha", "mattilya", "maltucha"]],
    ["いっっか", ["ikkka", "iltukka", "ixtultuka"]],
    ["あっ", ["altu", "axtu", "altsu"]],
    ["ざっし", ["zassi", "zasshi", "zacci"]],
    ["やっぱり", ["yappari"]],
    ["ゆっくり", ["yukkuri", "yuccuri"]],
  ])("%s", (kana, inputs) => {
    for (const k of inputs) expect(accepts(kana, k), `${kana} ← ${k}`).toBe(true);
  });

  it.each([
    ["っか", "ska"], // 重ねる子音は次の文字の綴りと一致が必要
    ["っか", "kca"], // 重ねた k の後に c 始まりは不可
    ["あっ", "a"], // 文末の っ は重ね打ちできない
    ["っあ", "aa"], // 母音は重ねられない
    ["っな", "nna"], // n は重ねられない
  ])("%s を %s では打てない", (kana, keys) => {
    expect(accepts(kana, keys)).toBe(false);
  });

  it("誤打鍵（s）の後も状態は変わらず、正しいキーで続行できる", () => {
    const m = new TypingMatcher(buildGraph("っか", "romaji"));
    expect(m.input("s").correct).toBe(false);
    expect(m.typed).toBe("");
    for (const k of "kka") expect(m.input(k).correct).toBe(true);
    expect(m.isFinished).toBe(true);
  });
});

describe("古文（歴史的仮名遣い）・記号・数字", () => {
  it.each([
    ["ゐる", ["wyiru"]],
    ["こゑ", ["kowye"]],
    ["けふ", ["kehu", "kefu"]],
    ["をかし", ["wokasi", "wokashi"]],
    ["1192ねん", ["1192nenn", "1192nen'"]],
    ["こーど", ["ko-do"]],
    ["あ、い。", ["a,i."]],
  ])("%s", (kana, inputs) => {
    for (const k of inputs) expect(accepts(kana, k), `${kana} ← ${k}`).toBe(true);
  });

  it("カタカナ・全角英数字は正規化して打てる", () => {
    expect(normalizeKana("コード　ＡＢＣ１２３")).toBe("こーど abc123");
    expect(accepts("ヴァイオリン", "vaiorinn")).toBe(true);
    expect(accepts("ＤＮＡ", "dna")).toBe(true);
  });

  it("漢字など打鍵できない文字はエラー", () => {
    expect(() => buildGraph("漢字", "romaji")).toThrow(UntypeableTextError);
  });
});

describe("表示（おすすめ綴り）", () => {
  it("既定は打鍵数の少ない綴り、ん は nn、っ は重ね打ち", () => {
    expect(new TypingMatcher(buildGraph("しんぶんしゃ", "romaji")).remaining).toBe("sinnbunnsya");
    expect(new TypingMatcher(buildGraph("まっちゃ", "romaji")).remaining).toBe("mattya");
    expect(new TypingMatcher(buildGraph("あっ", "romaji")).remaining).toBe("altu");
  });

  it("途中で別の綴りに切り替えると残りの表示が追従する", () => {
    const m = new TypingMatcher(buildGraph("しゃしん", "romaji"));
    m.input("s");
    m.input("h");
    expect(m.typed + m.remaining).toBe("shasinn");
    expect(m.nextKey).toBe("a");
  });

  it("学習した綴りで表示する", () => {
    const prefs = { nDisplay: "n" as const, sokuon: "xtu" as const, choices: { し: "shi", ち: "chi" } };
    expect(new TypingMatcher(buildGraph("しんかんせん", "romaji"), prefs).remaining).toBe("shinkansenn");
    expect(new TypingMatcher(buildGraph("いっち", "romaji"), prefs).remaining).toBe("ixtuchi");
  });

  it("打ち方から好みを学習する", () => {
    let prefs = DEFAULT_PREFS;
    const m = new TypingMatcher(buildGraph("しかんっか", "romaji"), prefs);
    for (const k of "shikankka") {
      const r = m.input(k);
      expect(r.correct).toBe(true);
      if (r.correct) prefs = learnPrefs(prefs, r.completedUnits);
    }
    expect(prefs.choices["し"]).toBe("shi");
    expect(prefs.nDisplay).toBe("n");
    expect(prefs.sokuon).toBe("double");
  });

  it("表示は変化がなければ同じ prefs オブジェクトを返す", () => {
    expect(learnPrefs(DEFAULT_PREFS, [{ source: "か", romaji: "ka", compound: false }]).choices).toEqual({ か: "ka" });
    const p = learnPrefs(DEFAULT_PREFS, [{ source: "か", romaji: "ka", compound: false }]);
    expect(learnPrefs(p, [{ source: "か", romaji: "ka", compound: false }])).toBe(p);
  });

  it("進捗（かな文字数）", () => {
    const m = new TypingMatcher(buildGraph("しゃしん", "romaji"));
    for (const k of "sya") m.input(k);
    expect(m.progress).toBe(2);
  });
});

describe("性質テスト（ランダム）", () => {
  const kanaPool = [...Object.keys(KANA_TABLE), "ん", "ん", "っ", "っ", "1", "a"];
  const rand = mulberry32(20261208);
  const randomKana = () => {
    const len = 1 + Math.floor(rand() * 8);
    let s = "";
    for (let i = 0; i < len; i++) s += kanaPool[Math.floor(rand() * kanaPool.length)];
    return s;
  };
  const prefsList: TypingPrefs[] = [
    DEFAULT_PREFS,
    { nDisplay: "n", sokuon: "xtu", choices: { し: "shi", ち: "chi", つ: "tsu", ふ: "fu", ん: "xn" } },
    { nDisplay: "nn", sokuon: "ltu", choices: { じゃ: "jya", しゃ: "sha" } },
  ];

  it("どの別解の経路で打っても、ミスなしで完了する（3000 例）", () => {
    for (let i = 0; i < 3000; i++) {
      const target = randomKana();
      const r = randomWalk(target, rand);
      expect(r, `${target} ← ${r.keys}`).toMatchObject({ misses: 0, finished: true });
    }
  });

  it("表示されたおすすめキーだけを押せば、ミスなしで表示どおりに完了する（3000 例 × 好み 3 種）", () => {
    for (let i = 0; i < 3000; i++) {
      const target = randomKana();
      for (const prefs of prefsList) {
        const r = followGuide(target, prefs);
        expect(r, `${target}`).toMatchObject({ ok: true });
      }
    }
  });
});

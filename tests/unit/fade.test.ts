import { describe, expect, it } from "vitest";
import { fadeApplies, fadeLevelForStage, fadeShownChars, isFadeable, stageAt } from "@/lib/game/fade";
import { defaultSettings, type GameMode, type GameSettings } from "@/lib/game/modes";
import { buildPayload, playPayloadSchema } from "@/lib/game/payload";
import { maskFrom } from "@/lib/game/quiz";
import { summarizeTerms } from "@/lib/game/review";
import { GameSession, type GameQuestion } from "@/lib/game/session";
import { DEFAULT_PREFS } from "@/lib/typing";

const q = (id: number, reading: string, extra: Partial<GameQuestion> = {}): GameQuestion => ({
  id: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
  displayText: reading,
  readingKana: reading,
  promptHint: `ヒント${id}`,
  explanation: `解説${id}`,
  inputType: "romaji",
  difficulty: 1,
  ...extra,
});

function makeSession(mode: GameMode, questions: GameQuestion[], patch: Partial<GameSettings> = {}) {
  const session = new GameSession(questions, {
    settings: { ...defaultSettings(mode, questions.length), ...patch },
    subject: "info",
    prefs: DEFAULT_PREFS,
    autoIndent: false,
  });
  session.start(0);
  return session;
}

function typeRest(session: GameSession, clock: { t: number }) {
  const start = session.store.getState().completedTick;
  for (let i = 0; i < 50 && session.store.getState().completedTick === start; i++) {
    const s = session.store.getState();
    if (s.status !== "playing") return;
    clock.t += 100;
    session.handleKey(s.remaining[0], clock.t);
  }
}

describe("段階的フェードアウト（8-B-2）", () => {
  it("段階 0 = 全部・1〜2 = 頭文字・3 以上 = お題だけ", () => {
    expect([0, 1, 2, 3, 4, 5].map(fadeLevelForStage)).toEqual([0, 1, 1, 2, 2, 2]);
    expect(fadeShownChars(1, 0)).toBe(1);
    expect(fadeShownChars(2, 2)).toBe(2);
    expect(maskFrom("こうごうせい", 1)).toBe("こ○○○○○");
    expect(maskFrom("photo synthesis", 1)).toBe("p○○○○ ○○○○○○○○○");
  });

  it("学習形式の丁寧・エンドレス・苦手克服・復習だけ。計測モード・RPG・評価テスト・クイズ形式は対象外", () => {
    expect(fadeApplies("precision", "learning")).toBe(true);
    expect(fadeApplies("endless", "learning")).toBe(true);
    expect(fadeApplies("weakness", "learning")).toBe(true);
    expect(fadeApplies("score_attack", "learning")).toBe(false);
    expect(fadeApplies("rpg_battle", "learning")).toBe(false);
    expect(fadeApplies("evaluation", "learning")).toBe(false);
    expect(fadeApplies("precision", "quiz")).toBe(false);
  });

  it("説明文・コード・ヒントのない問題・年代は隠さない", () => {
    expect(isFadeable(q(1, "かき"))).toBe(true);
    expect(isFadeable(q(1, "かき", { kind: "explain" }))).toBe(false);
    expect(isFadeable(q(1, "x = 1", { inputType: "code" }))).toBe(false);
    expect(isFadeable(q(1, "かき", { promptHint: null }))).toBe(false);
    expect(isFadeable({ ...q(1, "かき"), layout: { type: "year" } } as GameQuestion)).toBe(false);
  });

  it("段階の列（1 問 1 文字）を読む。足りない・不正な文字は 0", () => {
    expect([0, 1, 2, 3].map((i) => stageAt("035x", i))).toEqual([0, 3, 5, 0]);
    expect(stageAt(undefined, 0)).toBe(0);
  });

  it("頭文字の問題: ガイドは出さず、Enter で 1 文字ずつめくる。全部めくるとガイドが出る", () => {
    const s = makeSession("endless", [q(1, "かき", { srsStage: 1 })]);
    let v = s.store.getState();
    expect(v.fade).toBe(1);
    expect(s.hidesAnswer).toBe(true);
    expect(v.nextKey).toBeNull();
    s.requestHint();
    v = s.store.getState();
    expect(v.revealed).toBe(1);
    expect(v.nextKey).not.toBeNull(); // 「か」+ めくった 1 文字 = 2 文字で全部
    s.requestHint();
    expect(s.store.getState().revealed).toBe(1); // それ以上はめくれない
  });

  it("お題だけの問題をめくらず打つ → ヒントなしで記録。めくると hint_level > 0、fade も記録する", () => {
    const clock = { t: 0 };
    const s = makeSession("precision", [q(1, "かき", { srsStage: 3 }), q(2, "すし", { srsStage: 4 })], { lives: 5 });
    const first = s.store.getState().question!.id;
    typeRest(s, clock);
    s.requestHint();
    typeRest(s, clock);
    // 最後の問題を打ち終えて終了しても、途中の問題として二重に記録しない
    expect(s.store.getState().status).toBe("finished");
    const r = s.result()!;
    expect(r.questionAttempts).toHaveLength(2);
    const byId = new Map(r.questionAttempts.map((a) => [a.question_id, a]));
    const other = r.questionAttempts.find((a) => a.question_id !== first)!;
    expect(byId.get(first)).toMatchObject({ fade: 2, hint_level: 0, misses: 0 });
    expect(other).toMatchObject({ fade: 2, hint_level: 1 });
    const payload = buildPayload(r, { mode: "precision", format: "learning", subject: "info", questionSetId: null, playToken: crypto.randomUUID() });
    expect(playPayloadSchema.parse(payload).question_stats.map((x) => x.fade)).toEqual([2, 2]);
    // 結果画面の振り返りは、思い出せたかで分ける
    const terms = summarizeTerms(r.questionAttempts, s.questions, "learning");
    expect(terms.map((t) => t.status).sort()).toEqual(["first_try", "with_help"]);
  });

  it("3 回ミスするごとに 1 文字めくる", () => {
    const s = makeSession("endless", [q(1, "かきくけ", { srsStage: 3 })]);
    for (let i = 0; i < 3; i++) s.handleKey("q", 10 + i);
    expect(s.store.getState().revealed).toBe(1);
  });

  it("未学習・計測モード・段階の不明な問題は全部見せる", () => {
    expect(makeSession("endless", [q(1, "かき", { srsStage: 0 })]).store.getState().fade).toBe(0);
    expect(makeSession("endless", [q(1, "かき")]).store.getState().fade).toBe(0);
    expect(makeSession("score_attack", [q(1, "かき", { srsStage: 4 })]).store.getState().fade).toBe(0);
    const learning = makeSession("endless", [q(1, "かき", { srsStage: 0 })]);
    expect(learning.store.getState().nextKey).not.toBeNull();
  });

  it("クイズでも、最後の問題をヒントありで打ち終えたら 1 回だけ「打ち終えた」で記録する（途中終了にしない）", () => {
    const clock = { t: 0 };
    const s = makeSession("precision", [q(1, "かき")], { format: "quiz", lives: 5 });
    s.requestHint();
    typeRest(s, clock);
    expect(s.result()!.questionAttempts).toEqual([expect.objectContaining({ hint_level: 1, completed: true })]);
  });
});

import { describe, expect, it } from "vitest";
import { effectiveWpm } from "@/lib/game/effective";
import { defaultSettings, type GameMode, type GameSettings } from "@/lib/game/modes";
import { buildPayload, isSavable, playPayloadSchema } from "@/lib/game/payload";
import { hintLevelForMisses, isFirstTryCorrect, maskAnswer } from "@/lib/game/quiz";
import { attackPower, attacksDue, keyDamage, monsterFor, questionDamage, recentKpm } from "@/lib/game/rpg";
import { comboMultiplier, scoreDelta } from "@/lib/game/scoring";
import { GameSession, type GameQuestion } from "@/lib/game/session";
import { DEFAULT_PREFS } from "@/lib/typing";

const q = (id: number, reading: string, extra: Partial<GameQuestion> = {}): GameQuestion => ({
  id: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
  displayText: reading,
  readingKana: reading,
  promptHint: `ヒント${id}`,
  explanation: null,
  inputType: "romaji",
  difficulty: 1,
  ...extra,
});

const QUESTIONS = [q(1, "かき"), q(2, "すし"), q(3, "てら")];

function makeSession(mode: GameMode, patch: Partial<GameSettings> = {}, questions = QUESTIONS) {
  const sounds: string[] = [];
  const session = new GameSession(questions, {
    settings: { ...defaultSettings(mode, questions.length), ...patch },
    subject: "info",
    prefs: DEFAULT_PREFS,
    autoIndent: false,
    playSound: (name) => sounds.push(name),
    shuffle: (items) => [...items].reverse(),
  });
  return { session, sounds };
}

/** ガイド（残りの綴り）どおりに 1 問打つ。t は打鍵時刻（ミリ秒）を進める関数 */
function typeQuestion(session: GameSession, clock: { t: number }, stepMs = 100) {
  const startIndex = session.store.getState().completedTick;
  for (let i = 0; i < 50 && session.store.getState().completedTick === startIndex; i++) {
    const s = session.store.getState();
    if (s.status !== "playing") return;
    clock.t += stepMs;
    session.handleKey(s.remaining[0], clock.t);
  }
}

describe("得点規則", () => {
  it("コンボ倍率は 10 コンボごとに +0.1、上限 2.0", () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(9)).toBe(1);
    expect(comboMultiplier(10)).toBeCloseTo(1.1);
    expect(comboMultiplier(55)).toBeCloseTo(1.5);
    expect(comboMultiplier(500)).toBe(2);
  });

  it("モードごとの増減", () => {
    expect(scoreDelta("score_attack", { type: "key", combo: 20 })).toBe(12);
    expect(scoreDelta("standard", { type: "key", combo: 20 })).toBe(10);
    expect(scoreDelta("precision", { type: "miss" })).toBe(-100);
    expect(scoreDelta("score_attack", { type: "miss" })).toBe(0);
    expect(scoreDelta("precision", { type: "question", misses: 0 })).toBe(150);
    expect(scoreDelta("score_attack", { type: "question", misses: 0 })).toBe(100);
    expect(scoreDelta("score_attack", { type: "question", misses: 2 })).toBe(50);
  });

  it("実効 WPM は DB と同じ式", () => {
    expect(effectiveWpm(50, 98.04)).toBe(48.06); // submit_play_session の実測値と一致
    expect(effectiveWpm(40, 100)).toBe(40);
  });
});

describe("RPG の規則", () => {
  it("攻撃力は KPM 100 で 1.0、上限 3.0", () => {
    expect(attackPower(0)).toBe(1);
    expect(attackPower(150)).toBe(1.5);
    expect(attackPower(1000)).toBe(3);
  });
  it("直近 3 秒の打鍵から KPM を求める", () => {
    expect(recentKpm([0, 1000, 2000, 2500, 3500], 3500)).toBe(80); // 500 ms 以前は範囲外 → 4 打鍵 / 3 秒
  });
  it("10 コンボごとにクリティカル（3 倍）", () => {
    expect(keyDamage(2, 9)).toEqual({ damage: 2, critical: false });
    expect(keyDamage(2, 10)).toEqual({ damage: 6, critical: true });
    expect(questionDamage(1.5)).toBe(8);
  });
  it("モンスターの攻撃回数", () => {
    expect(attacksDue(7_999, 8_000)).toBe(0);
    expect(attacksDue(16_000, 8_000)).toBe(2);
  });
  it("教科ごとのモンスター", () => {
    expect(monsterFor("info", "easy")).toMatchObject({ name: "バグワーム", maxHp: 120 });
    expect(monsterFor(null, "hard")).toMatchObject({ name: "カオスキューブ", maxHp: 350 });
  });
});

describe("クイズのヒント", () => {
  it("段階に応じて伏せ字を外す（記号・空白は常に見せる）", () => {
    expect(maskAnswer("びっと", 0)).toBe("○○○");
    expect(maskAnswer("びっと", 1)).toBe("び○○");
    expect(maskAnswer("びっと", 2)).toBe("びっ○");
    expect(maskAnswer("びっと", 3)).toBe("びっと");
    expect(maskAnswer("look at", 0)).toBe("○○○○ ○○");
    expect(maskAnswer("びっと", 0, 2)).toBe("びっ○"); // 打ち終えた部分は見せる
  });
  it("ミス 3 回ごとに 1 段階", () => {
    expect(hintLevelForMisses(2)).toBe(0);
    expect(hintLevelForMisses(3)).toBe(1);
    expect(hintLevelForMisses(100)).toBe(3);
  });
  it("初回正答はヒントなし・ミスなし", () => {
    expect(isFirstTryCorrect(0, 0)).toBe(true);
    expect(isFirstTryCorrect(1, 0)).toBe(false);
    expect(isFirstTryCorrect(0, 1)).toBe(false);
  });
});

describe("GameSession: 計測モード", () => {
  it("制限時間で終了し、経過時間は制限時間ちょうど", () => {
    const { session } = makeSession("score_attack", { timeLimitSec: 60 });
    const clock = { t: 1000 };
    session.start(clock.t);
    typeQuestion(session, clock);
    expect(session.tick(1000 + 59_999)).toBe(false);
    expect(session.tick(1000 + 60_500)).toBe(true);
    const r = session.result()!;
    expect(r.endReason).toBe("time_up");
    expect(r.metrics.elapsedMs).toBe(60_000);
    expect(r.questionsAnswered).toBe(1);
    expect(r.score).toBeGreaterThan(0);
  });

  it("制限時間後の打鍵は受け付けない", () => {
    const { session } = makeSession("score_attack", { timeLimitSec: 60 });
    session.start(0);
    session.handleKey("k", 61_000);
    expect(session.store.getState().status).toBe("finished");
    expect(session.result()!.metrics.correct).toBe(0);
  });

  it("問題を巡回し、周の境目で同じ問題が続かない", () => {
    const { session } = makeSession("score_attack", { timeLimitSec: 120 });
    const clock = { t: 0 };
    session.start(0);
    const seen: string[] = [];
    for (let i = 0; i < 7; i++) {
      seen.push(session.store.getState().question!.id);
      typeQuestion(session, clock);
    }
    expect(session.questionsAnswered).toBe(7);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
  });
});

describe("GameSession: 丁寧モード", () => {
  it("ミスでライフが減り、なくなると終了（クリアなし）", () => {
    const { session, sounds } = makeSession("precision", { lives: 3 });
    session.start(0);
    session.handleKey("q", 100);
    session.handleKey("q", 200);
    expect(session.store.getState().lives).toBe(1);
    expect(session.store.getState().score).toBe(0); // 0 未満にならない
    session.handleKey("q", 300);
    const r = session.result()!;
    expect(r.endReason).toBe("lives_out");
    expect(r.cleared).toBe(false);
    expect(sounds).toContain("defeat");
  });

  it("ライフを残して全問打てばクリア", () => {
    const { session } = makeSession("precision", { lives: 3, questionLimit: 3 });
    const clock = { t: 0 };
    session.start(0);
    for (let i = 0; i < 3; i++) typeQuestion(session, clock);
    const r = session.result()!;
    expect(r.endReason).toBe("completed");
    expect(r.cleared).toBe(true);
    expect(r.noMissQuestions).toBe(3);
    expect(r.score).toBe(3 * 150 + r.metrics.correct * 10);
  });
});

describe("GameSession: RPG バトル", () => {
  it("HP を削り切ると討伐（クリア）", () => {
    const { session, sounds } = makeSession("rpg_battle", { rpgDifficulty: "easy" });
    const clock = { t: 0 };
    session.start(0);
    // 30ms 間隔（= 2000 KPM）で打つと攻撃力 3.0
    for (let i = 0; i < 40 && session.store.getState().status === "playing"; i++) typeQuestion(session, clock, 30);
    const r = session.result()!;
    expect(r.endReason).toBe("victory");
    expect(r.cleared).toBe(true);
    expect(r.rpg!.monsterHp).toBe(0);
    expect(r.rpg!.damageDealt).toBe(120);
    expect(sounds).toContain("victory");
    expect(sounds).toContain("critical");
  });

  it("モンスターの攻撃で HP が尽きると敗北", () => {
    const { session } = makeSession("rpg_battle", { rpgDifficulty: "normal" });
    session.start(0);
    expect(session.tick(8_000)).toBe(false);
    expect(session.store.getState().rpg!.playerHp).toBe(90);
    // 一度に 10 回分の攻撃
    expect(session.tick(80_000)).toBe(true);
    const r = session.result()!;
    expect(r.endReason).toBe("defeat");
    expect(r.cleared).toBe(false);
    expect(r.metrics.elapsedMs).toBe(80_000);
  });

  it("ミスでもダメージを受ける", () => {
    const { session } = makeSession("rpg_battle");
    session.start(0);
    session.handleKey("q", 100);
    expect(session.store.getState().rpg!.playerHp).toBe(97);
  });
});

describe("GameSession: クイズ形式", () => {
  it("答えを見せるまでキーのガイドを出さず、ミスはキー別に数えない", () => {
    const { session } = makeSession("endless", { format: "quiz" });
    session.start(0);
    expect(session.store.getState().nextKey).toBeNull();
    session.handleKey("q", 100);
    const keys = session.result() ?? null;
    expect(keys).toBeNull(); // まだ終わっていない
    session.finish(200, "quit");
    const r = session.result()!;
    expect(r.metrics.misses).toBe(1);
    expect(r.keyStats.every((k) => k.misses === 0)).toBe(true);
    // 途中でミスした問題は「定着していない」として残る
    expect(r.questionAttempts).toEqual([
      expect.objectContaining({ misses: 1, completed: false, first_try: false }),
    ]);
  });

  it("3 回ミスでヒントが進み、Enter（requestHint）で答えを表示", () => {
    const { session } = makeSession("endless", { format: "quiz" });
    session.start(0);
    for (let i = 0; i < 3; i++) session.handleKey("q", 100 + i);
    expect(session.store.getState().hintLevel).toBe(1);
    session.requestHint();
    session.requestHint();
    session.requestHint(); // 上限 3
    expect(session.store.getState().hintLevel).toBe(3);
    expect(session.store.getState().nextKey).not.toBeNull();
  });

  it("ヒントなし・ミスなしは初回正答、ヒントを使うと初回正答にならない", () => {
    const { session } = makeSession("endless", { format: "quiz" });
    const clock = { t: 0 };
    session.start(0);
    typeQuestion(session, clock);
    session.requestHint();
    typeQuestion(session, clock);
    session.finish(clock.t + 10, "quit");
    const r = session.result()!;
    expect(r.questionsAnswered).toBe(2);
    expect(r.firstTryCorrect).toBe(1);
    expect(r.questionAttempts.map((a) => [a.first_try, a.hint_level])).toEqual([
      [true, 0],
      [false, 1],
    ]);
    expect(session.store.getState().lastAnswered?.firstTry).toBe(false);
  });
});

describe("GameSession: クイズ形式で出題できない問題", () => {
  it("コード・ヒントなしの問題は表示打ち（ガイドあり・初回正答に数えない）", () => {
    const code = q(9, "x = 1", { inputType: "code", readingKana: null, displayText: "x = 1" });
    const noHint = q(8, "かき", { promptHint: null });
    const { session } = makeSession("endless", { format: "quiz" }, [code, noHint]);
    const clock = { t: 0 };
    session.start(0);
    for (let i = 0; i < 2; i++) {
      expect(session.isQuizQuestion).toBe(false);
      expect(session.store.getState().nextKey).not.toBeNull();
      session.requestHint(); // 無視される
      expect(session.store.getState().hintLevel).toBe(0);
      typeQuestion(session, clock);
    }
    session.finish(clock.t + 10, "quit");
    expect(session.result()!.firstTryCorrect).toBe(0);
  });
});

describe("保存データ", () => {
  const TOKEN = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
  it("組み立てた値はスキーマを満たす", () => {
    const { session } = makeSession("precision", { questionLimit: 3 });
    const clock = { t: 0 };
    session.start(0);
    for (let i = 0; i < 3; i++) typeQuestion(session, clock);
    const r = session.result()!;
    expect(isSavable(r)).toBe(true);
    const payload = buildPayload(r, { mode: "precision", format: "learning", subject: "info", questionSetId: null, playToken: TOKEN });
    expect(playPayloadSchema.safeParse(payload).success).toBe(true);
    expect(payload).toMatchObject({ cleared: true, questions_answered: 3, no_miss_questions: 3 });
    expect(payload.question_stats).toHaveLength(3);
  });

  it("1 打鍵もしていないプレイは保存しない", () => {
    const { session } = makeSession("endless");
    session.start(0);
    session.finish(5_000, "quit");
    expect(isSavable(session.result()!)).toBe(false);
  });

  it("矛盾した値はスキーマで拒否", () => {
    const { session } = makeSession("endless");
    const clock = { t: 0 };
    session.start(0);
    typeQuestion(session, clock);
    session.finish(clock.t + 5_000, "quit");
    const payload = buildPayload(session.result()!, { mode: "endless", format: "learning", subject: null, questionSetId: null, playToken: TOKEN });
    expect(playPayloadSchema.safeParse({ ...payload, max_combo: payload.correct_keys + 1 }).success).toBe(false);
    expect(playPayloadSchema.safeParse({ ...payload, mode: "evaluation" }).success).toBe(false);
    // サーバーが発行したプレイ ID がないと保存できない
    expect(playPayloadSchema.safeParse({ ...payload, play_token: "x" }).success).toBe(false);
  });
});

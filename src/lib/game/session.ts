import { createStore, type StoreApi } from "zustand/vanilla";
import type { SfxName } from "@/lib/audio/sfx";
import type { SubjectCode } from "@/lib/subjects";
import { buildGraph, learnPrefs, TypingMatcher, type InputKind, type TypingPrefs } from "@/lib/typing";
import { MetricsRecorder, type KeyStat, type MetricsSnapshot } from "@/lib/typing/metrics";
import type { QuestionKind } from "@/lib/questions/kinds";
import type { GameMode, GameSettings, SessionMode } from "./modes";
import type { QuestionLayout } from "./question-kinds";
import { fadeApplies, fadeLevelForStage, fadeShownChars, isFadeable, type FadeLevel } from "./fade";
import { hintLevelForMisses, isFirstTryCorrect, isQuizQuestion, MAX_HINT_LEVEL, MISSES_PER_HINT } from "./quiz";
import {
  attackPower,
  attacksDue,
  keyDamage,
  MISS_DAMAGE,
  monsterFor,
  PLAYER_MAX_HP,
  questionDamage,
  recentKpm,
  type MonsterSpec,
} from "./rpg";
import { applyScore, scoreDelta, type ScoringMode } from "./scoring";

export type GameQuestion = {
  id: string;
  displayText: string;
  readingKana: string | null;
  promptHint: string | null;
  explanation: string | null;
  inputType: InputKind;
  difficulty: number;
  /** 単元（「科目 > 単元」）。結果画面の振り返りに表示する */
  unit?: string | null;
  /** 出題の形式（7-D）。省略すると用語 */
  kind?: QuestionKind;
  /** 形式ごとの追加情報（並べ替えの語群・説明の型など） */
  extra?: unknown;
  /** 形式に合わせた出題の見せ方（prepareQuestions が付ける） */
  layout?: QuestionLayout;
  /** 自分の記憶の段階（0〜5）。学習形式で答えを隠す度合いに使う（8-B-2）。不明なら 0 */
  srsStage?: number;
};

export type EndReason = "completed" | "time_up" | "lives_out" | "victory" | "defeat" | "quit";

/** DB の上限（play_sessions.duration_sec <= 7200） */
export const MAX_SESSION_MS = 7_200_000;

export type RpgView = {
  monster: MonsterSpec;
  monsterHp: number;
  playerHp: number;
  power: number;
  /** 直近の攻撃（演出用。tick が変わるたびに再生） */
  lastHit: { damage: number; critical: boolean; tick: number } | null;
  lastHurt: { damage: number; tick: number } | null;
};

/** 1 打鍵ごとに変わる表示状態（購読側はセレクタで必要な部分だけ読む） */
export type GameView = {
  status: "ready" | "playing" | "finished";
  endReason: EndReason | null;
  /** 何問目か（0 始まり） */
  index: number;
  /** 出題数（null = 巡回） */
  total: number | null;
  question: GameQuestion | null;
  /** 正規化済みの打鍵対象（ローマ字はひらがな） */
  targetText: string;
  progress: number;
  typed: string;
  remaining: string;
  /** 次に押すキー（クイズで答えを見せていないときは null） */
  nextKey: string | null;
  missTick: number;
  questionMisses: number;
  completedTick: number;
  score: number;
  lives: number | null;
  hintLevel: number;
  /** 学習形式で答えを隠している度合い（0 = 全部見せる）と、ヒントでめくった文字数 */
  fade: FadeLevel;
  revealed: number;
  rpg: RpgView | null;
  /** 直前に打ち終えた問題（クイズの答え合わせ表示用） */
  lastAnswered: { question: GameQuestion; firstTry: boolean } | null;
};

export type QuestionAttempt = {
  question_id: string;
  misses: number;
  hint_level: number;
  /** 学習形式で隠して出した度合い（0〜2。省略 = 0）。サーバーは段階から計算した値より有利には扱わない */
  fade?: FadeLevel;
  first_try: boolean;
  completed: boolean;
  /** その問題での正打鍵数 */
  correct_keys: number;
  /** 出題から打ち終える（または終了する）までの時間 */
  elapsed_ms: number;
};

export type GameResult = {
  metrics: MetricsSnapshot;
  endReason: EndReason;
  score: number;
  cleared: boolean;
  questionsAnswered: number;
  noMissQuestions: number;
  firstTryCorrect: number;
  livesLeft: number | null;
  rpg: { monster: MonsterSpec; monsterHp: number; playerHp: number; damageDealt: number } | null;
  timeSeriesWpm: number[];
  keyStats: KeyStat[];
  questionAttempts: QuestionAttempt[];
  averageFirstKeyLatency: number | null;
};

export type GameSessionOptions<M extends SessionMode = GameMode> = {
  settings: GameSettings<M>;
  subject: SubjectCode | null;
  prefs: TypingPrefs;
  autoIndent: boolean;
  onPrefsChange?: (prefs: TypingPrefs) => void;
  playSound?: (name: SfxName) => void;
  /** 巡回時の並べ替え（テストで固定するため差し替え可能） */
  shuffle?: <T>(items: readonly T[]) => T[];
};

export const EMPTY_GAME_VIEW: GameView = {
  status: "ready",
  endReason: null,
  index: 0,
  total: null,
  question: null,
  targetText: "",
  progress: 0,
  typed: "",
  remaining: "",
  nextKey: null,
  missTick: 0,
  questionMisses: 0,
  completedTick: 0,
  score: 0,
  lives: null,
  hintLevel: 0,
  fade: 0,
  revealed: 0,
  rpg: null,
  lastAnswered: null,
};

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const END_SOUNDS: Partial<Record<EndReason, SfxName>> = {
  victory: "victory",
  defeat: "defeat",
  lives_out: "defeat",
  time_up: "complete",
  completed: "complete",
};

type Prepared = { question: GameQuestion; matcher: TypingMatcher };

type RpgState = {
  monster: MonsterSpec;
  monsterHp: number;
  playerHp: number;
  attacksTaken: number;
  damageDealt: number;
  keyTimes: number[];
  hitTick: number;
  lastHit: RpgView["lastHit"];
  lastHurt: RpgView["lastHurt"];
};

/**
 * ゲームセッション（出題の進行・判定・計測・モード固有の規則）。React に依存しない。
 * 時間で進む規則（制限時間・モンスターの攻撃）は tick(now) で進める。打鍵時にも内部で呼ぶ。
 */
export class GameSession<M extends SessionMode = GameMode> {
  readonly store: StoreApi<GameView>;
  readonly settings: GameSettings<M>;
  private queue: GameQuestion[];
  private current: Prepared | null = null;
  private recorder: MetricsRecorder | null = null;
  private prefs: TypingPrefs;
  private startAt = 0;
  private index = 0;
  private questionMisses = 0;
  private questionCorrect = 0;
  private questionStartAt = 0;
  private hintLevel = 0;
  private fade: FadeLevel = 0;
  private revealed = 0;
  /** いまの問題を記録済みか（最後の問題を打ち終えて終了したとき、途中の問題として二重に記録しない） */
  private currentRecorded = false;
  private missTick = 0;
  private completedTick = 0;
  private score = 0;
  private lives: number | null;
  private rpg: RpgState | null = null;
  private attempts: QuestionAttempt[] = [];
  private lastAnswered: GameView["lastAnswered"] = null;
  private endReason: EndReason | null = null;
  finishedAt: number | null = null;
  questionsAnswered = 0;
  noMissQuestions = 0;
  firstTryCorrect = 0;

  constructor(
    questions: readonly GameQuestion[],
    private readonly options: GameSessionOptions<M>,
  ) {
    this.settings = options.settings;
    this.prefs = options.prefs;
    this.lives = options.settings.mode === "precision" ? options.settings.lives : null;
    // 打鍵できない文字を含む問題は除外する
    this.queue = questions.filter((q) => {
      try {
        this.prepare(q);
        return true;
      } catch {
        return false;
      }
    });
    this.store = createStore<GameView>(() => this.makeView("ready"));
  }

  /** 出題できる問題（結果画面の振り返りで、ID から問題を引くのに使う） */
  get questions(): readonly GameQuestion[] {
    return this.queue;
  }

  get playableCount(): number {
    return this.queue.length;
  }

  get kind(): InputKind | null {
    return this.current?.question.inputType ?? null;
  }

  get isQuiz(): boolean {
    return this.settings.format === "quiz";
  }

  /** いま出題中の問題をクイズとして出しているか（コード・ヒントなしの問題は表示打ち） */
  get isQuizQuestion(): boolean {
    return this.isQuiz && !!this.current && isQuizQuestion(this.current.question);
  }

  /** いま出題中の問題で答えを隠しているか（クイズ、または学習形式のフェードアウト） */
  get hidesAnswer(): boolean {
    return this.isQuizQuestion || this.fade > 0;
  }

  /** 答え（とキーのガイド）を見せているか */
  private get answerShown(): boolean {
    if (this.isQuizQuestion) return this.hintLevel >= MAX_HINT_LEVEL;
    if (this.fade > 0) return fadeShownChars(this.fade, this.revealed) >= [...(this.current?.matcher.graph.text ?? "")].length;
    return true;
  }

  /** 記録するヒントの段階（フェードアウトはめくった文字数。0 = ヒントなし） */
  private get attemptHint(): number {
    return this.fade > 0 ? Math.min(MAX_HINT_LEVEL, this.revealed) : this.hintLevel;
  }

  /** 出題数（巡回するモードは null） */
  get total(): number | null {
    const { questionLimit } = this.settings;
    return questionLimit === null ? null : Math.min(questionLimit, this.queue.length);
  }

  start(at: number): void {
    if (this.queue.length === 0) return;
    this.startAt = at;
    this.recorder = new MetricsRecorder(at);
    this.index = 0;
    if (this.settings.mode === "rpg_battle") {
      const monster = monsterFor(this.options.subject, this.settings.rpgDifficulty);
      this.rpg = {
        monster,
        monsterHp: monster.maxHp,
        playerHp: PLAYER_MAX_HP,
        attacksTaken: 0,
        damageDealt: 0,
        keyTimes: [],
        hitTick: 0,
        lastHit: null,
        lastHurt: null,
      };
    }
    this.load(at);
    this.store.setState(this.makeView("playing"));
  }

  /** 制限時間・モンスターの攻撃を進める。終了したら true */
  tick(now: number): boolean {
    if (this.store.getState().status !== "playing") return true;
    const elapsed = now - this.startAt;

    const limitMs = this.settings.timeLimitSec === null ? MAX_SESSION_MS : this.settings.timeLimitSec * 1000;
    if (elapsed >= limitMs) {
      this.finish(this.startAt + limitMs, "time_up");
      return true;
    }

    const rpg = this.rpg;
    if (rpg) {
      const due = attacksDue(elapsed, rpg.monster.attackIntervalMs);
      if (due > rpg.attacksTaken) {
        const hits = due - rpg.attacksTaken;
        rpg.attacksTaken = due;
        this.hurtPlayer(hits * rpg.monster.attackDamage);
        if (rpg.playerHp <= 0) {
          this.finish(this.startAt + due * rpg.monster.attackIntervalMs, "defeat");
          return true;
        }
        this.emit();
      }
    }
    return false;
  }

  /** 1 打鍵を処理する（at = KeyboardEvent.timeStamp） */
  handleKey(char: string, at: number): void {
    if (this.tick(at)) return;
    const { current, recorder } = this;
    if (!current || !recorder) return;

    const result = current.matcher.input(char);
    if (!result.correct) {
      this.onMiss(result.expected, at);
      return;
    }

    recorder.recordCorrect(result.expected, at);
    this.questionCorrect++;
    const combo = recorder.snapshot(at).combo;
    this.score = applyScore(this.score, scoreDelta(this.scoringMode, { type: "key", combo }));

    if (current.question.inputType === "romaji") {
      const learned = learnPrefs(this.prefs, result.completedUnits);
      if (learned !== this.prefs) {
        this.prefs = learned;
        current.matcher.setPrefs(learned);
        this.options.onPrefsChange?.(learned);
      }
    }

    let sound: SfxName = combo > 0 && combo % 10 === 0 ? "combo" : "type";
    const rpg = this.rpg;
    if (rpg) {
      rpg.keyTimes.push(at);
      if (rpg.keyTimes.length > 64) rpg.keyTimes.splice(0, rpg.keyTimes.length - 64);
      const { damage, critical } = keyDamage(this.power(at), combo);
      this.damageMonster(damage, critical);
      if (critical) sound = "critical";
      if (rpg.monsterHp <= 0) {
        // 問題の途中で倒したときは、その問題は解答数に数えない
        if (result.finished) this.completeQuestion(at, false);
        this.finish(at, "victory");
        return;
      }
    }

    if (result.finished) {
      this.completeQuestion(at, true);
      if (this.store.getState().status !== "playing") return;
    } else {
      this.options.playSound?.(sound);
    }
    this.emit();
  }

  /** ヒント: クイズは 1 段階進める。学習形式のフェードアウトは 1 文字めくる */
  requestHint(): void {
    if (this.store.getState().status !== "playing") return;
    if (this.isQuizQuestion) {
      if (this.hintLevel >= MAX_HINT_LEVEL) return;
      this.hintLevel++;
    } else if (this.fade > 0) {
      if (this.answerShown) return;
      this.revealed++;
    } else {
      return;
    }
    this.emit();
  }

  /** 表示の好みが設定画面などから変わったとき */
  setPrefs(prefs: TypingPrefs): void {
    this.prefs = prefs;
    this.current?.matcher.setPrefs(prefs);
    this.emit();
  }

  finish(at: number, reason: EndReason = "quit"): void {
    if (this.store.getState().status === "finished") return;
    const end = Math.min(at, this.startAt + MAX_SESSION_MS);
    this.finishedAt = end;
    this.endReason = reason;
    this.recorder?.finish(end);
    const sound = END_SOUNDS[reason];
    if (sound) this.options.playSound?.(sound);
    // 途中の問題: ミスやヒントがあれば「定着していない」記録として残す。
    // 評価テストは問題別の結果表に載せるので、打ちかけの問題も残す
    const partial =
      this.questionMisses > 0 || this.attemptHint > 0 || (this.settings.mode === "evaluation" && this.questionCorrect > 0);
    if (this.current && partial && !this.currentRecorded) {
      this.attempts.push({
        question_id: this.current.question.id,
        misses: this.questionMisses,
        hint_level: this.attemptHint,
        fade: this.fade,
        first_try: false,
        completed: false,
        correct_keys: this.questionCorrect,
        elapsed_ms: Math.max(0, Math.round(end - this.questionStartAt)),
      });
    }
    this.store.setState(this.makeView("finished"));
  }

  metrics(now: number): MetricsSnapshot | null {
    return this.recorder?.snapshot(now) ?? null;
  }

  /** 制限時間の残り（ミリ秒。制限なしは null） */
  timeLeft(now: number): number | null {
    if (this.settings.timeLimitSec === null) return null;
    const end = this.finishedAt ?? now;
    return Math.max(0, this.settings.timeLimitSec * 1000 - (end - this.startAt));
  }

  /** 次のモンスターの攻撃までの残り（0〜1） */
  monsterCharge(now: number): number {
    if (!this.rpg) return 0;
    const interval = this.rpg.monster.attackIntervalMs;
    return ((now - this.startAt) % interval) / interval;
  }

  result(): GameResult | null {
    const { recorder, finishedAt, endReason } = this;
    if (!recorder || finishedAt === null || !endReason) return null;
    const rpg = this.rpg;
    const cleared =
      this.settings.mode === "rpg_battle"
        ? endReason === "victory"
        : this.settings.mode === "precision"
          ? endReason === "completed"
          : false;
    return {
      metrics: recorder.snapshot(finishedAt),
      endReason,
      score: Math.round(this.score),
      cleared,
      questionsAnswered: this.questionsAnswered,
      noMissQuestions: this.noMissQuestions,
      firstTryCorrect: this.firstTryCorrect,
      livesLeft: this.lives,
      rpg: rpg
        ? { monster: rpg.monster, monsterHp: rpg.monsterHp, playerHp: rpg.playerHp, damageDealt: rpg.damageDealt }
        : null,
      timeSeriesWpm: recorder.timeSeriesWpm(finishedAt),
      keyStats: recorder.keyStats(),
      questionAttempts: [...this.attempts],
      averageFirstKeyLatency: recorder.averageFirstKeyLatency(),
    };
  }

  // ---- 内部処理 ----

  private get scoringMode(): ScoringMode {
    const { mode } = this.settings;
    return mode === "score_attack" || mode === "precision" ? mode : "standard";
  }

  private power(at: number): number {
    return this.rpg ? attackPower(recentKpm(this.rpg.keyTimes, at)) : 1;
  }

  private onMiss(expected: string | null, at: number): void {
    const recorder = this.recorder;
    if (!recorder) return;
    // クイズ・フェードアウトで答えを見せる前のミスは「思い出せなかった」のであって指の誤りではないので、キー別には数えない
    recorder.recordMiss(this.answerShown ? expected : null);
    this.questionMisses++;
    this.missTick++;
    this.score = applyScore(this.score, scoreDelta(this.scoringMode, { type: "miss" }));
    this.options.playSound?.("miss");

    if (this.isQuizQuestion) this.hintLevel = Math.max(this.hintLevel, hintLevelForMisses(this.questionMisses));
    // フェードアウト: 3 回ミスするごとに 1 文字めくる（行き詰まらないように）
    if (this.fade > 0) this.revealed = Math.max(this.revealed, Math.floor(this.questionMisses / MISSES_PER_HINT));

    if (this.lives !== null) {
      this.lives = Math.max(0, this.lives - 1);
      if (this.lives === 0) {
        this.finish(at, "lives_out");
        return;
      }
    }
    if (this.rpg) {
      this.hurtPlayer(MISS_DAMAGE);
      if (this.rpg.playerHp <= 0) {
        this.finish(at, "defeat");
        return;
      }
    }
    this.emit();
  }

  private completeQuestion(at: number, advance: boolean): void {
    const current = this.current;
    if (!current) return;
    const firstTry = isFirstTryCorrect(this.attemptHint, this.questionMisses);
    this.currentRecorded = true;
    this.questionsAnswered++;
    if (this.questionMisses === 0) this.noMissQuestions++;
    if (this.isQuizQuestion && firstTry) this.firstTryCorrect++;
    this.attempts.push({
      question_id: current.question.id,
      misses: this.questionMisses,
      hint_level: this.attemptHint,
      fade: this.fade,
      first_try: this.isQuizQuestion && firstTry,
      completed: true,
      correct_keys: this.questionCorrect,
      elapsed_ms: Math.max(0, Math.round(at - this.questionStartAt)),
    });
    this.lastAnswered = { question: current.question, firstTry };
    this.score = applyScore(this.score, scoreDelta(this.scoringMode, { type: "question", misses: this.questionMisses }));
    this.completedTick++;
    if (!advance) return;

    const rpg = this.rpg;
    if (rpg) {
      this.damageMonster(questionDamage(this.power(at)), false);
      if (rpg.monsterHp <= 0) {
        this.finish(at, "victory");
        return;
      }
    }

    this.index++;
    const total = this.total;
    if (total !== null && this.index >= total) {
      this.finish(at, "completed");
      return;
    }
    this.options.playSound?.("complete");
    this.load(at);
  }

  private damageMonster(damage: number, critical: boolean): void {
    const rpg = this.rpg;
    if (!rpg || damage <= 0) return;
    const dealt = Math.min(damage, rpg.monsterHp);
    rpg.monsterHp -= dealt;
    rpg.damageDealt += dealt;
    this.score = applyScore(this.score, dealt * 10);
    rpg.lastHit = { damage, critical, tick: ++rpg.hitTick };
  }

  private hurtPlayer(damage: number): void {
    const rpg = this.rpg;
    if (!rpg) return;
    rpg.playerHp = Math.max(0, rpg.playerHp - damage);
    rpg.lastHurt = { damage, tick: ++rpg.hitTick };
    this.options.playSound?.("hurt");
  }

  private load(at: number): void {
    const n = this.queue.length;
    // 巡回するモードは 1 周ごとに並べ替える（同じ順番の丸暗記を防ぐ）
    if (this.index > 0 && this.index % n === 0 && this.total === null) {
      const reshuffle = this.options.shuffle ?? shuffle;
      const last = this.queue[n - 1];
      this.queue = reshuffle(this.queue);
      // 周の境目で同じ問題が続かないようにする
      if (n > 1 && this.queue[0] === last) [this.queue[0], this.queue[n - 1]] = [this.queue[n - 1], this.queue[0]];
    }
    this.current = this.prepare(this.queue[this.index % n]);
    this.questionMisses = 0;
    this.questionCorrect = 0;
    this.questionStartAt = at;
    this.hintLevel = 0;
    const q = this.current.question;
    this.currentRecorded = false;
    this.fade = fadeApplies(this.settings.mode, this.settings.format) && isFadeable(q) ? fadeLevelForStage(q.srsStage ?? 0) : 0;
    this.revealed = 0;
    this.recorder?.startQuestion(at);
  }

  private prepare(question: GameQuestion): Prepared {
    const target = question.inputType === "romaji" ? (question.readingKana ?? "") : question.displayText;
    const graph = buildGraph(target, question.inputType, { autoIndent: this.options.autoIndent });
    return { question, matcher: new TypingMatcher(graph, this.prefs) };
  }

  private emit(): void {
    this.store.setState(this.makeView(this.store.getState().status));
  }

  private makeView(status: GameView["status"]): GameView {
    const m = this.current?.matcher;
    const answerShown = this.answerShown;
    const rpg = this.rpg;
    return {
      status,
      endReason: this.endReason,
      index: this.index,
      total: this.total,
      question: this.current?.question ?? null,
      targetText: m?.graph.text ?? "",
      progress: m?.progress ?? 0,
      typed: m?.typed ?? "",
      remaining: m?.remaining ?? "",
      nextKey: status === "playing" && answerShown ? (m?.nextKey ?? null) : null,
      missTick: this.missTick,
      questionMisses: this.questionMisses,
      completedTick: this.completedTick,
      score: Math.round(this.score),
      lives: this.lives,
      hintLevel: this.hintLevel,
      fade: this.fade,
      revealed: this.revealed,
      rpg: rpg
        ? {
            monster: rpg.monster,
            monsterHp: rpg.monsterHp,
            playerHp: rpg.playerHp,
            power: rpg.keyTimes.length ? attackPower(recentKpm(rpg.keyTimes, rpg.keyTimes[rpg.keyTimes.length - 1])) : 1,
            lastHit: rpg.lastHit,
            lastHurt: rpg.lastHurt,
          }
        : null,
      lastAnswered: this.lastAnswered,
    };
  }
}

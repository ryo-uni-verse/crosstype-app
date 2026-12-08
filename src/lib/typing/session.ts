import { createStore, type StoreApi } from "zustand/vanilla";
import type { SfxName } from "@/lib/audio/sfx";
import { buildGraph, learnPrefs, TypingMatcher, type InputKind, type TypingPrefs } from "./index";
import { MetricsRecorder, type MetricsSnapshot } from "./metrics";

export type PracticeQuestion = {
  id: string;
  displayText: string;
  readingKana: string | null;
  promptHint: string | null;
  explanation: string | null;
  inputType: InputKind;
  difficulty: number;
};

/** 1 打鍵ごとに変わる表示状態（小さく保ち、購読側はセレクタで必要な部分だけ読む） */
export type SessionView = {
  status: "ready" | "playing" | "finished";
  index: number;
  total: number;
  question: PracticeQuestion | null;
  /** 正規化済みの打鍵対象（ローマ字はひらがな） */
  targetText: string;
  progress: number;
  typed: string;
  remaining: string;
  nextKey: string | null;
  /** ミス演出用（ミスのたびに増える） */
  missTick: number;
  /** この問題でのミス数 */
  questionMisses: number;
  /** 問題完了演出用 */
  completedTick: number;
};

export type SessionOptions = {
  prefs: TypingPrefs;
  autoIndent: boolean;
  /** 問題数（0 = 無制限で巡回） */
  limit: number;
  onPrefsChange?: (prefs: TypingPrefs) => void;
  playSound?: (name: SfxName) => void;
};

/** セッション開始前の表示状態 */
export const EMPTY_VIEW: SessionView = {
  status: "ready",
  index: 0,
  total: 0,
  question: null,
  targetText: "",
  progress: 0,
  typed: "",
  remaining: "",
  nextKey: null,
  missTick: 0,
  questionMisses: 0,
  completedTick: 0,
};

type Prepared = { question: PracticeQuestion; matcher: TypingMatcher };

/**
 * 練習セッション（問題の進行・判定・計測）。React に依存しない。
 * 判定結果は zustand のストアに流し、表示コンポーネントは必要な値だけを購読する。
 */
export class PracticeSession {
  readonly store: StoreApi<SessionView>;
  private readonly queue: PracticeQuestion[];
  private current: Prepared | null = null;
  private recorder: MetricsRecorder | null = null;
  private prefs: TypingPrefs;
  private index = 0;
  private questionMisses = 0;
  private missTick = 0;
  private completedTick = 0;
  /** 終了時刻（結果表示で使う。描画中に時計を読まないため） */
  finishedAt: number | null = null;
  /** ミスなしで完了した問題数 */
  noMissQuestions = 0;
  questionsAnswered = 0;

  constructor(
    questions: readonly PracticeQuestion[],
    private readonly options: SessionOptions,
  ) {
    this.prefs = options.prefs;
    // 打鍵できない文字を含む問題は除外する
    this.queue = questions.filter((q) => {
      try {
        this.prepare(q);
        return true;
      } catch {
        return false;
      }
    });
    this.store = createStore<SessionView>(() => this.makeView("ready"));
  }

  get playableCount(): number {
    return this.queue.length;
  }

  get kind(): InputKind | null {
    return this.current?.question.inputType ?? null;
  }

  start(at: number): void {
    if (this.queue.length === 0) return;
    this.recorder = new MetricsRecorder(at);
    this.index = 0;
    this.load(at);
    this.store.setState(this.makeView("playing"));
  }

  /** 1 打鍵を処理する（at = KeyboardEvent.timeStamp） */
  handleKey(char: string, at: number): void {
    const { current, recorder } = this;
    if (!current || !recorder || this.store.getState().status !== "playing") return;

    const result = current.matcher.input(char);
    if (!result.correct) {
      recorder.recordMiss(result.expected);
      this.questionMisses++;
      this.missTick++;
      this.options.playSound?.("miss");
      this.emit();
      return;
    }

    recorder.recordCorrect(result.expected, at);
    if (current.question.inputType === "romaji") {
      const learned = learnPrefs(this.prefs, result.completedUnits);
      if (learned !== this.prefs) {
        this.prefs = learned;
        current.matcher.setPrefs(learned);
        this.options.onPrefsChange?.(learned);
      }
    }

    if (result.finished) {
      this.questionsAnswered++;
      if (this.questionMisses === 0) this.noMissQuestions++;
      this.completedTick++;
      this.options.playSound?.("complete");
      this.index++;
      const { limit } = this.options;
      if (limit > 0 && this.index >= limit) {
        this.finish(at);
        return;
      }
      this.load(at);
    } else {
      const combo = recorder.snapshot(at).combo;
      this.options.playSound?.(combo > 0 && combo % 10 === 0 ? "combo" : "type");
    }
    this.emit();
  }

  /** 表示の好みが設定画面などから変わったとき */
  setPrefs(prefs: TypingPrefs): void {
    this.prefs = prefs;
    this.current?.matcher.setPrefs(prefs);
    this.emit();
  }

  finish(at: number): void {
    this.finishedAt = at;
    this.recorder?.finish(at);
    this.store.setState(this.makeView("finished"));
  }

  metrics(now: number): MetricsSnapshot | null {
    return this.recorder?.snapshot(now) ?? null;
  }

  get recorderInstance(): MetricsRecorder | null {
    return this.recorder;
  }

  private load(at: number): void {
    const question = this.queue[this.index % this.queue.length];
    this.current = this.prepare(question);
    this.questionMisses = 0;
    this.recorder?.startQuestion(at);
  }

  private prepare(question: PracticeQuestion): Prepared {
    const target = question.inputType === "romaji" ? (question.readingKana ?? "") : question.displayText;
    const graph = buildGraph(target, question.inputType, { autoIndent: this.options.autoIndent });
    return { question, matcher: new TypingMatcher(graph, this.prefs) };
  }

  private emit(): void {
    this.store.setState(this.makeView(this.store.getState().status));
  }

  private makeView(status: SessionView["status"]): SessionView {
    const m = this.current?.matcher;
    const { limit } = this.options;
    return {
      status,
      index: this.index,
      total: limit,
      question: this.current?.question ?? null,
      targetText: m?.graph.text ?? "",
      progress: m?.progress ?? 0,
      typed: m?.typed ?? "",
      remaining: m?.remaining ?? "",
      nextKey: status === "playing" ? (m?.nextKey ?? null) : null,
      missTick: this.missTick,
      questionMisses: this.questionMisses,
      completedTick: this.completedTick,
    };
  }
}

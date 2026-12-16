"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { VirtualKeyboard } from "@/components/keyboard/virtual-keyboard";
import { SettingsBar } from "@/components/typing/settings-bar";
import { TouchKeyboardNotice } from "@/components/typing/touch-keyboard-notice";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useKeyCapture } from "@/hooks/use-key-capture";
import { useSettingsHydration } from "@/hooks/use-settings-hydration";
import { getSoundEffects } from "@/lib/audio/sfx";
import { defaultSettings, type GameMode, type GameSettings } from "@/lib/game/modes";
import { prepareQuestions } from "@/lib/game/question-kinds";
import { stageAt } from "@/lib/game/fade";
import { isQuizQuestion } from "@/lib/game/quiz";
import { EMPTY_GAME_VIEW, GameSession, shuffle, type GameQuestion, type GameView } from "@/lib/game/session";
import type { SubjectCode } from "@/lib/subjects";
import { interpretKey, isFullWidthChar } from "@/lib/typing/key-event";
import { useSettings } from "@/stores/settings-store";
import { GameHud } from "./game-hud";
import { startPlay } from "@/app/(app)/play/actions";
import { GameResultView } from "./game-result";
import { GameSetup } from "./game-setup";
import { LastAnswer, PromptView } from "./prompt-view";
import { RpgArena } from "./rpg-arena";
import { TypingAnnouncer } from "./typing-announcer";

const EMPTY_STORE = createStore<GameView>(() => EMPTY_GAME_VIEW);

/**
 * クイズ形式が使えない理由。コード（定義から正確に思い出すのが難しい）とヒントのない問題は、
 * クイズ形式でも表示打ちで出題する。クイズにできる問題が 1 つもなければ選べない
 */
function quizUnavailableReason(questions: readonly GameQuestion[]): string | null {
  if (questions.some(isQuizQuestion)) return null;
  if (questions.some((q) => q.kind === "explain")) return "説明文は模範解答を見て打つ形式です";
  return questions.some((q) => q.inputType === "code") ? "コードの問題集では使えません" : "ヒントのある問題がありません";
}

/**
 * プレイ画面（設定 → プレイ → 結果）。
 * キー入力はウィンドウ全体で受け取り、判定は React の外の GameSession が行う。
 */
export function PlayClient({
  questions,
  subject,
  questionSetId,
  initialMode,
  lockedMode,
  header,
  stages,
  poolTotal,
}: {
  /** 見出し（教科・単元など）。プレイ中は出題に集中できるよう隠す */
  header?: ReactNode;
  questions: GameQuestion[];
  subject: SubjectCode | null;
  questionSetId: string | null;
  initialMode?: GameMode;
  lockedMode?: GameMode;
  /** 自分の記憶の段階（questions と同じ並びで 1 問 1 文字）。学習形式で答えを隠す度合いに使う（8-B-2） */
  stages?: string;
  /** 範囲の問題の総数（questions はそこから 1 回分を選んだもの。Step 3-0） */
  poolTotal?: number;
}) {
  useSettingsHydration();
  const soundOn = useSettings((s) => s.soundOn);
  const volume = useSettings((s) => s.volume);
  const romajiPrefs = useSettings((s) => s.romajiPrefs);
  const quizBlocked = useMemo(() => quizUnavailableReason(questions), [questions]);
  const staged = useMemo(
    () => (stages ? questions.map((q, i) => ({ ...q, srsStage: stageAt(stages, i) })) : questions),
    [questions, stages],
  );

  const [settings, setSettings] = useState<GameSettings>(() =>
    defaultSettings(lockedMode ?? initialMode ?? "score_attack", questions.length),
  );
  const [session, setSession] = useState<GameSession | null>(null);
  // プレイごとにサーバーが発行する保存用の ID（開始と同時に取りに行き、保存時に使う）
  const [playTokens] = useState(() => new WeakMap<GameSession, Promise<string | null>>());
  const [warning, setWarning] = useState<"ime" | "caps" | null>(null);

  const sfx = useMemo(() => getSoundEffects(), []);
  useEffect(() => {
    sfx.setMuted(!soundOn);
    sfx.setVolume(volume);
  }, [sfx, soundOn, volume]);

  // 設定画面で ん/っ の表示を変えたら、進行中の問題にも反映する
  useEffect(() => {
    session?.setPrefs(romajiPrefs);
  }, [session, romajiPrefs]);

  const start = () => {
    const effective: GameSettings = quizBlocked && settings.format === "quiz" ? { ...settings, format: "learning" } : settings;
    // 形式（年代・並べ替えなど）に合わせて出題の形を整える。年代の向き・語群の並びはプレイごとに変わる
    const s = new GameSession(shuffle(prepareQuestions(staged, effective.format)), {
      settings: effective,
      subject,
      prefs: useSettings.getState().romajiPrefs,
      autoIndent: useSettings.getState().autoIndent,
      onPrefsChange: (p) => useSettings.getState().setRomajiPrefs(p),
      playSound: (name) => sfx.play(name),
    });
    // ボタンにフォーカスが残っているとスペースキーで押されてしまうので外す
    (document.activeElement as HTMLElement | null)?.blur();
    // 設定画面をスクロールしていても、出題が見える位置から始める
    window.scrollTo({ top: 0 });
    sfx.unlock();
    setWarning(null);
    s.start(performance.now());
    playTokens.set(s, startPlay().catch(() => null));
    setSession(s);
  };

  const status = useStore(session?.store ?? EMPTY_STORE, (v) => v.status);
  const playing = !!session && status === "playing";

  // プレイ中はメニューを隠して出題を画面の上に出す（<html data-playing> を見て CSS が隠す）
  useEffect(() => {
    if (!playing) return;
    document.documentElement.dataset.playing = "true";
    return () => {
      delete document.documentElement.dataset.playing;
    };
  }, [playing]);

  // マウス・タッチで最後に押したボタン類（Tab で移動したら忘れる）。
  // :focus-visible はキーを押した瞬間にブラウザが付け直すため、判定に使えない
  const pointerPressed = useRef<Element | null>(null);
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      pointerPressed.current = e.target instanceof Element ? e.target.closest(PRESSABLE) : null;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") pointerPressed.current = null;
    };
    window.addEventListener("pointerdown", onPointer, { capture: true });
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", onPointer, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);

  useKeyCapture((e) => {
    if (!session || status !== "playing") {
      if (e.key !== " " || e.repeat || document.querySelector("[role=dialog]")) return;
      // 今日の復習は、結果画面から同じ問題をやり直さない（続きはサーバーが出す次の問題で）
      if (lockedMode === "review" && status === "finished") return;
      // 文字を入力する欄と、キーボードで選んでいるボタン（Tab で移動したもの）はスペースで押せるように残す。
      // マウスで押したボタンにフォーカスが残っているだけなら、スペースで開始する
      if (!spaceStarts(e.target, pointerPressed.current)) return;
      e.preventDefault();
      start();
      return;
    }
    if (e.key === "Escape") {
      session.finish(performance.now(), "quit");
      return;
    }

    const kind = session.kind ?? "romaji";
    if (e.key === "Enter" && session.hidesAnswer && !e.isComposing) {
      e.preventDefault();
      session.requestHint();
      return;
    }
    const key = interpretKey(e, kind);
    if (key.kind === "ime" || (key.kind === "char" && isFullWidthChar(key.char))) {
      setWarning("ime");
      return;
    }
    if (key.kind === "ignore") return;

    e.preventDefault();
    const caps = e.getModifierState?.("CapsLock") ?? false;
    const nextWarning = caps && kind !== "romaji" ? "caps" : null;
    if (nextWarning !== warning) setWarning(nextWarning);
    session.handleKey(key.char, e.timeStamp);
  });

  if (!session || status === "ready") {
    return (
      <div className="space-y-4">
        {header}
        <TouchKeyboardNotice />
        <SettingsBar />
        <GameSetup
          settings={settings}
          onChange={setSettings}
          onStart={start}
          totalQuestions={questions.length}
          poolTotal={poolTotal}
          quizUnavailableReason={quizBlocked}
          lockedMode={lockedMode}
        />
      </div>
    );
  }

  if (status === "finished") {
    return (
      <div className="space-y-4">
        {header}
        <GameResultView
        key={session.finishedAt}
        session={session}
        subject={subject}
        questionSetId={questionSetId}
        playToken={playTokens.get(session) ?? Promise.resolve(null)}
        onRetry={start}
        onChangeMode={lockedMode === "review" ? undefined : () => setSession(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <TypingAnnouncer session={session} />
      <GameHud session={session} />
      {warning === "ime" && (
        <Alert tone="error" title="日本語入力（IME）がオンになっています">
          半角英数モードに切り替えてください（「半角/全角」キーや「英数」キー）。
        </Alert>
      )}
      {warning === "caps" && <Alert tone="info">CapsLock がオンになっています。大文字・小文字に注意してください。</Alert>}
      <PromptView session={session} />
      <KeyboardGuide session={session} />
      <LastAnswer session={session} />
      {session.settings.mode === "rpg_battle" && <RpgArena session={session} subject={subject} />}
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={() => session.finish(performance.now(), "quit")}>
          終了して結果を見る（Esc）
        </Button>
      </div>
    </div>
  );
}

const PRESSABLE = "button, a, summary, input, [role=button], [role=radio], [role=switch], [role=checkbox]";

/** 設定画面・結果画面でスペースキーを「開始」に使ってよいか */
function spaceStarts(target: EventTarget | null, pointerPressed: Element | null): boolean {
  if (!(target instanceof HTMLElement)) return true;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return false;
  if (target instanceof HTMLInputElement && !["radio", "checkbox", "range", "button", "submit"].includes(target.type)) return false;
  const pressable = target.closest(PRESSABLE);
  if (!pressable) return true;
  // マウスで押してフォーカスが残っているだけなら開始。Tab で選んだボタンはスペースで押せるように残す
  return pressable === pointerPressed;
}

function KeyboardGuide({ session }: { session: GameSession }) {
  const nextKey = useStore(session.store, (s) => s.nextKey);
  const show = useSettings((s) => s.showKeyboard);
  const layout = useSettings((s) => s.layout);
  const showFingers = useSettings((s) => s.showFingers);
  if (!show) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-5">
      <VirtualKeyboard layout={layout} nextKey={nextKey} showFingers={showFingers} />
      {session.hidesAnswer && nextKey === null && (
        <p className="mt-2 text-center text-xs text-slate-500">答えを隠している問題では、答えを表示するまでキーのガイドは出ません。</p>
      )}
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { VirtualKeyboard } from "@/components/keyboard/virtual-keyboard";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useKeyCapture } from "@/hooks/use-key-capture";
import { useSettingsHydration } from "@/hooks/use-settings-hydration";
import { getSoundEffects } from "@/lib/audio/sfx";
import { interpretKey, isFullWidthChar } from "@/lib/typing/key-event";
import { EMPTY_VIEW, PracticeSession, type PracticeQuestion, type SessionView } from "@/lib/typing/session";
import { useSettings } from "@/stores/settings-store";
import { LiveStats } from "./live-stats";
import { PromptView } from "./prompt-view";
import { SettingsBar } from "./settings-bar";
import { Summary } from "./summary";

/** 問題数の選択肢（5・10・20 のうち出題数以下のもの＋全問） */
function limitOptions(total: number): Array<{ value: number; label: string }> {
  const options = [5, 10, 20].filter((n) => n < total).map((n) => ({ value: n, label: `${n}問` }));
  return [...options, { value: total, label: `全問（${total}問）` }];
}

function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 練習画面（学習モード＝表示打ち）。Phase 3 で各ゲームモードに拡張する */
export function PracticeClient({ questions }: { questions: PracticeQuestion[] }) {
  useSettingsHydration();
  const soundOn = useSettings((s) => s.soundOn);
  const volume = useSettings((s) => s.volume);
  const romajiPrefs = useSettings((s) => s.romajiPrefs);

  const [limit, setLimit] = useState<number>(10);
  const [session, setSession] = useState<PracticeSession | null>(null);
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
    const s = new PracticeSession(shuffle(questions), {
      prefs: useSettings.getState().romajiPrefs,
      autoIndent: useSettings.getState().autoIndent,
      limit: Math.min(limit, questions.length),
      onPrefsChange: (p) => useSettings.getState().setRomajiPrefs(p),
      playSound: (name) => sfx.play(name),
    });
    // ボタンにフォーカスが残っているとスペースキーで押されてしまうので外す
    (document.activeElement as HTMLElement | null)?.blur();
    sfx.unlock();
    s.start(performance.now());
    setSession(s);
  };

  const status = useStore(session?.store ?? EMPTY_STORE, (v) => v.status);

  useKeyCapture((e) => {
    if (!session || status !== "playing") {
      if (e.key === " " && status !== "finished" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        start();
      }
      return;
    }
    if (e.key === "Escape") {
      session.finish(performance.now());
      return;
    }

    const kind = session.kind ?? "romaji";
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
        <SettingsBar />
        <Card className="text-center">
          <p className="text-lg font-bold text-slate-900">学習モード（表示打ち）</p>
          <p className="mt-2 text-sm text-slate-600">
            用語・読み・解説を見ながら入力して、知識と指の動きを定着させます。全 {questions.length} 問からランダムに出題します。
          </p>
          <div className="mt-5 flex items-center justify-center gap-2 text-sm">
            <span className="text-slate-600">問題数</span>
            {limitOptions(questions.length).map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setLimit(value)}
                  className={
                    Math.min(limit, questions.length) === value
                      ? "rounded-md bg-brand px-3 py-1 font-semibold text-white"
                      : "rounded-md border border-slate-300 bg-white px-3 py-1 text-slate-700 hover:bg-slate-100"
                  }
                >
                  {label}
                </button>
              ))}
          </div>
          <Button size="lg" className="mt-6" onClick={start}>
            スタート（スペースキー）
          </Button>
          <p className="mt-4 text-xs text-slate-500">
            日本語入力（IME）をオフにしてから始めてください。Esc キーでいつでも終了できます。
          </p>
        </Card>
      </div>
    );
  }

  if (status === "finished") {
    return <Summary session={session} onRetry={start} />;
  }

  return (
    <div className="space-y-4">
      <ProgressHeader session={session} />
      {warning === "ime" && (
        <Alert tone="error" title="日本語入力（IME）がオンになっています">
          半角英数モードに切り替えてください（「半角/全角」キーや「英数」キー）。
        </Alert>
      )}
      {warning === "caps" && <Alert tone="info">CapsLock がオンになっています。大文字・小文字に注意してください。</Alert>}
      <LiveStats session={session} />
      <PromptView session={session} />
      <KeyboardGuide session={session} />
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={() => session.finish(performance.now())}>
          終了して結果を見る（Esc）
        </Button>
      </div>
    </div>
  );
}

const EMPTY_STORE = createStore<SessionView>(() => EMPTY_VIEW);

function ProgressHeader({ session }: { session: PracticeSession }) {
  const index = useStore(session.store, (s) => s.index);
  const total = useStore(session.store, (s) => s.total);
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-semibold text-slate-600 tabular-nums">
        {Math.min(index + 1, total)} / {total} 問
      </span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(index / total) * 100}%` }} />
      </div>
    </div>
  );
}

function KeyboardGuide({ session }: { session: PracticeSession }) {
  const nextKey = useStore(session.store, (s) => s.nextKey);
  const show = useSettings((s) => s.showKeyboard);
  const layout = useSettings((s) => s.layout);
  const showFingers = useSettings((s) => s.showFingers);
  if (!show) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-5">
      <VirtualKeyboard layout={layout} nextKey={nextKey} showFingers={showFingers} />
    </div>
  );
}

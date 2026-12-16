"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { useShallow } from "zustand/react/shallow";
import { logEvaluationEvent, startEvaluation, startExam, submitEvaluation } from "@/app/(app)/test/actions";
import { useGameClock } from "@/components/game/game-hud";
import { PromptView } from "@/components/game/prompt-view";
import { TypingAnnouncer } from "@/components/game/typing-announcer";
import { TouchKeyboardNotice } from "@/components/typing/touch-keyboard-notice";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { useKeyCapture } from "@/hooks/use-key-capture";
import { useSettingsHydration } from "@/hooks/use-settings-hydration";
import { getSoundEffects } from "@/lib/audio/sfx";
import { buildEvaluationPayload, TEST_TIME_OPTIONS, type TestTimeLimit } from "@/lib/evaluation/payload";
import { EMPTY_GAME_VIEW, GameSession, type GameQuestion, type GameView } from "@/lib/game/session";
import { EVALUATION_SUBJECTS, SUBJECTS, type SubjectCode } from "@/lib/subjects";
import { interpretKey, isFullWidthChar } from "@/lib/typing/key-event";
import { useSettings } from "@/stores/settings-store";
import { RankTable } from "./rank-table";

type Phase =
  | { name: "setup"; error?: string }
  | { name: "starting" }
  | { name: "countdown"; count: number }
  | { name: "playing" }
  | { name: "submitting" }
  | { name: "submit_error"; message: string; retryable: boolean };

type Attempt = { id: string; session: GameSession<"evaluation"> };

const COUNTDOWN_FROM = 3;

/** 受験できる実施回（評定用） */
export type ExamOption = {
  exam_id: string;
  title: string;
  class_name: string;
  subject: SubjectCode | null;
  time_limit_sec: number;
  opens_at: string;
  closes_at: string;
  max_attempts: number;
  attempts_used: number;
  is_open: boolean;
  /** まだ受験期間が始まっていない */
  is_upcoming: boolean;
};

/**
 * 評価テスト（厳格モード）。
 * - 出題はサーバーが抽出・固定し、ここでは並べ替えない
 * - 実施回は全員同じ出題。最後まで打ったら同じ順で先頭からくり返し、制限時間いっぱい測る（8-C）
 * - キーボードガイド・設定変更・一時停止はなし。Esc は「提出の確認」
 * - タブ切り替え・ウィンドウ離脱は離れた瞬間にサーバーへ記録する
 */
export function TestClient({ exams = [] }: { exams?: ExamOption[] }) {
  useSettingsHydration();
  const router = useRouter();
  const [subject, setSubject] = useState<SubjectCode | null>(null);
  const [timeLimit, setTimeLimit] = useState<TestTimeLimit>(180);
  const [agreed, setAgreed] = useState(false);
  // 実施回（評定用）を選ぶと教科・制限時間は先生の設定に固定される。null = 練習
  const [examId, setExamId] = useState<string | null>(() => exams.find((e) => e.is_open && e.attempts_used < e.max_attempts)?.exam_id ?? null);
  const exam = exams.find((e) => e.exam_id === examId) ?? null;
  // 不審な受験の検出用（打鍵間隔・スクリプトによる入力）
  const intervalsRef = useRef<number[]>([]);
  const lastKeyRef = useRef<number | null>(null);
  const syntheticRef = useRef(0);
  const [phase, setPhase] = useState<Phase>({ name: "setup" });
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [leaveCount, setLeaveCount] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [warning, setWarning] = useState<"ime" | "caps" | null>(null);
  const submittedRef = useRef(false);

  const soundOn = useSettings((s) => s.soundOn);
  const volume = useSettings((s) => s.volume);
  const sfx = useMemo(() => getSoundEffects(), []);
  useEffect(() => {
    sfx.setMuted(!soundOn);
    sfx.setVolume(volume);
  }, [sfx, soundOn, volume]);

  const begin = async () => {
    if (!agreed) return;
    setPhase({ name: "starting" });
    sfx.unlock();
    const res = exam ? await startExam(exam.exam_id) : await startEvaluation({ subject, timeLimitSec: timeLimit });
    if (!res.ok) {
      setPhase({ name: "setup", error: res.message });
      return;
    }
    const session = new GameSession<"evaluation">(res.questions satisfies GameQuestion[], {
      settings: {
        mode: "evaluation",
        format: "learning",
        // くり返す出題は「巡回するモード」として動かし、1 周ごとの並べ替えはしない（全員同じ順）
        questionLimit: res.repeat ? null : res.questions.length,
        timeLimitSec: res.timeLimitSec,
        lives: null,
        rpgDifficulty: "normal",
      },
      subject: exam ? exam.subject : subject,
      prefs: useSettings.getState().romajiPrefs,
      autoIndent: true,
      onPrefsChange: (p) => useSettings.getState().setRomajiPrefs(p),
      playSound: (name) => sfx.play(name),
      shuffle: keepOrder,
    });
    submittedRef.current = false;
    intervalsRef.current = [];
    lastKeyRef.current = null;
    syntheticRef.current = 0;
    setLeaveCount(0);
    setAttempt({ id: res.attemptId, session });
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo({ top: 0 });
    setPhase({ name: "countdown", count: COUNTDOWN_FROM });
  };

  // カウントダウン → 開始
  useEffect(() => {
    if (phase.name !== "countdown" || !attempt) return;
    const id = window.setTimeout(() => {
      if (phase.count > 1) {
        setPhase({ name: "countdown", count: phase.count - 1 });
      } else {
        attempt.session.start(performance.now());
        setPhase({ name: "playing" });
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [phase, attempt]);

  const status = useStore(attempt?.session.store ?? EMPTY, (v) => v.status);

  // 終了したら自動で提出する
  const submit = async () => {
    if (!attempt) return;
    const result = attempt.session.result();
    if (!result) return;
    submittedRef.current = true;
    setConfirmOpen(false);
    setPhase({ name: "submitting" });
    const res = await submitEvaluation(
      buildEvaluationPayload(result, attempt.id, leaveCount, {
        keyIntervals: intervalsRef.current,
        syntheticKeys: syntheticRef.current,
      }),
    );
    if (res.ok) {
      router.replace(`/test/result/${res.attemptId}`);
    } else {
      submittedRef.current = !res.retryable;
      setPhase({ name: "submit_error", message: res.message, retryable: res.retryable });
    }
  };
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  });
  useEffect(() => {
    if (status === "finished" && phase.name === "playing" && !submittedRef.current) void submitRef.current();
  }, [status, phase.name]);

  // 画面離脱の記録（タブの切り替え・別ウィンドウへの移動）。1 回の離脱は 1 回と数える
  const active = attempt !== null && (phase.name === "countdown" || phase.name === "playing");
  useEffect(() => {
    if (!active || !attempt) return;
    let away: number | null = null;
    const leave = (kind: "hidden" | "blur") => {
      if (away !== null) return;
      away = Date.now();
      setLeaveCount((c) => c + 1);
      void logEvaluationEvent({ attemptId: attempt.id, kind }).then((r) => {
        if (r.ok && typeof r.leaveCount === "number") setLeaveCount((c) => Math.max(c, r.leaveCount!));
      });
    };
    const back = () => {
      if (away === null || document.hidden || !document.hasFocus()) return;
      const awayMs = Math.min(3_600_000, Math.max(0, Date.now() - away));
      away = null;
      void logEvaluationEvent({ attemptId: attempt.id, kind: "return", awayMs });
    };
    const onVisibility = () => (document.hidden ? leave("hidden") : back());
    const onBlur = () => leave("blur");
    const onFocus = () => back();
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    // 貼り付けは入力に使えない。試みた回数をサーバーに記録する（キー操作と paste イベントの二重計上は防ぐ）
    let lastPaste = 0;
    const recordPaste = () => {
      const now = Date.now();
      if (now - lastPaste < 800) return;
      lastPaste = now;
      void logEvaluationEvent({ attemptId: attempt.id, kind: "paste" });
    };
    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      recordPaste();
    };
    const onPasteKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") recordPaste();
    };
    document.addEventListener("paste", onPaste, { capture: true });
    window.addEventListener("keydown", onPasteKey, { capture: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("paste", onPaste, { capture: true });
      window.removeEventListener("keydown", onPasteKey, { capture: true });
    };
  }, [active, attempt]);

  useKeyCapture((e) => {
    if (!attempt || phase.name !== "playing" || status !== "playing") return;
    // スクリプトが作ったキー入力は使わず、数だけ記録する
    if (!e.isTrusted) {
      e.preventDefault();
      syntheticRef.current += 1;
      return;
    }
    const session = attempt.session;
    if (confirmOpen) {
      if (e.key === "Escape") {
        e.preventDefault();
        setConfirmOpen(false);
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setConfirmOpen(true);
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
    const next = caps && kind !== "romaji" ? "caps" : null;
    if (next !== warning) setWarning(next);
    if (lastKeyRef.current !== null && intervalsRef.current.length < 5000) {
      intervalsRef.current.push(e.timeStamp - lastKeyRef.current);
    }
    lastKeyRef.current = e.timeStamp;
    session.handleKey(key.char, e.timeStamp);
  });

  if (phase.name === "setup" || phase.name === "starting") {
    return (
      <div className="space-y-5">
        <TouchKeyboardNotice />
        {phase.name === "setup" && phase.error && <Alert tone="error">{phase.error}</Alert>}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          {exams.length > 0 && (
            <div className="mb-6">
              <h2 className="font-bold text-slate-900">受験するテスト</h2>
              <div className="mt-3 space-y-2" role="radiogroup" aria-label="受験するテスト">
                {exams.map((e) => {
                  const left = e.max_attempts - e.attempts_used;
                  const disabled = !e.is_open || left <= 0;
                  return (
                    <button
                      key={e.exam_id}
                      type="button"
                      role="radio"
                      aria-checked={examId === e.exam_id}
                      disabled={disabled}
                      onClick={() => setExamId(e.exam_id)}
                      data-testid="exam-option"
                      className={cn(
                        "block w-full rounded-lg border px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-60",
                        examId === e.exam_id ? "border-brand bg-brand-soft" : "border-slate-300 bg-white hover:bg-slate-50",
                      )}
                    >
                      <span className="font-bold text-slate-900">{e.title}</span>
                      <span className="ml-2 rounded bg-amber-100 px-1.5 text-[11px] font-bold text-amber-800">評定に使います</span>
                      <span className="block text-xs text-slate-600">
                        {e.class_name}・{e.subject ? SUBJECTS.find((x) => x.code === e.subject)?.name : "全教科"}・{e.time_limit_sec / 60} 分・
                        {formatRange(e.opens_at, e.closes_at)}・
                        {!e.is_open ? (e.is_upcoming ? "まだ受験できません" : "受験期間は終わりました") : left > 0 ? `あと ${left} 回受験できます` : "受験回数を使い切りました"}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  role="radio"
                  aria-checked={examId === null}
                  onClick={() => setExamId(null)}
                  className={cn(
                    "block w-full rounded-lg border px-3 py-2 text-left text-sm",
                    examId === null ? "border-brand bg-brand-soft" : "border-slate-300 bg-white hover:bg-slate-50",
                  )}
                >
                  <span className="font-bold text-slate-900">練習</span>
                  <span className="block text-xs text-slate-600">教科と時間を自由に選べます。評定には使いません。</span>
                </button>
              </div>
            </div>
          )}

          {exam ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700" data-testid="exam-locked">
              教科・制限時間は先生が決めています（{exam.subject ? SUBJECTS.find((x) => x.code === exam.subject)?.name : "全教科"}・{exam.time_limit_sec / 60} 分）。
              始めると受験回数を 1 回使います。途中でやめても回数は戻りません。
            </p>
          ) : (
          <>
          <h2 className="font-bold text-slate-900">1. 教科を選ぶ</h2>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="教科">
            {[{ code: null, name: "全教科" }, ...EVALUATION_SUBJECTS].map((s) => (
              <button
                key={s.code ?? "all"}
                type="button"
                role="radio"
                aria-checked={subject === s.code}
                onClick={() => setSubject(s.code)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-sm font-semibold",
                  subject === s.code
                    ? "border-brand bg-brand-soft text-brand-strong"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                )}
              >
                {s.name}
              </button>
            ))}
          </div>

          <h2 className="mt-6 font-bold text-slate-900">2. 制限時間</h2>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="制限時間">
            {TEST_TIME_OPTIONS.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={timeLimit === t}
                onClick={() => setTimeLimit(t)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-sm font-semibold",
                  timeLimit === t
                    ? "border-brand bg-brand-soft text-brand-strong"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                )}
              >
                {t / 60} 分
              </button>
            ))}
          </div>

          </>
          )}

          <h2 className="mt-6 font-bold text-slate-900">{exam ? "注意事項" : "3. 注意事項"}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {exam ? (
              <li>
                問題は<strong>この実施回を受ける全員で同じ問題・同じ順番</strong>です（受け直しても同じ）。最後の問題まで打つと、最初の問題に戻って制限時間まで続きます。
              </li>
            ) : (
              <li>問題は受験ごとにサーバーがランダムに選びます。難易度・文字数・かな/英字の割合はどの受験でも同じになるよう調整されます。</li>
            )}
            <li>キーボードガイドは表示されません。一時停止はできず、時間は止まりません。</li>
            <li>
              別のタブやウィンドウに移ると<strong>「画面離脱」として回数と時刻が記録</strong>され、レポートに載ります。
            </li>
            <li>貼り付けは使えません（試みると記録されます）。</li>
            <li>Esc キーまたは「終了して提出」で、残り時間があっても提出できます。{exam ? "時間切れ" : "時間切れ・全問終了"}でも自動で提出されます。</li>
            <li>途中でページを閉じたり受け直したりした受験は「中断」として記録に残り、先生も確認できます。</li>
          </ul>
          <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="size-4 accent-brand"
            />
            注意事項を確認しました
          </label>
          <div className="mt-5">
            <Button size="lg" onClick={begin} disabled={!agreed || phase.name === "starting"}>
              {phase.name === "starting" ? "準備しています…" : "テストを開始する"}
            </Button>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-bold text-slate-900">ランクの決まり方</h2>
          <p className="mt-1 text-sm text-slate-600">
            実効WPM（= WPM × (正確率 ÷ 100)²）と正確率の<strong>両方</strong>を満たした最も上のランクになります。
            速く打ってもミスが多いと上がりません。
          </p>
          <div className="mt-3">
            <RankTable />
          </div>
        </section>
      </div>
    );
  }

  if (!attempt) return null;

  if (phase.name === "countdown") {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-slate-200 bg-white">
        <p className="text-sm font-semibold text-slate-500">まもなく開始します。半角英数入力にしてください</p>
        <p key={phase.count} className="animate-pop font-mono text-7xl font-black text-brand" data-testid="countdown">
          {phase.count}
        </p>
      </div>
    );
  }

  if (phase.name === "submitting") {
    return (
      <div className="flex min-h-80 items-center justify-center rounded-xl border border-slate-200 bg-white">
        <p className="font-semibold text-slate-700" role="status">
          提出しています…
        </p>
      </div>
    );
  }

  if (phase.name === "submit_error") {
    return (
      <div className="space-y-4">
        <Alert tone="error" title="提出できませんでした">
          {phase.message}
        </Alert>
        <div className="flex gap-2">
          {phase.retryable && <Button onClick={() => void submit()}>もう一度提出する</Button>}
          <Button variant="secondary" onClick={() => setPhase({ name: "setup" })}>
            テストの選択に戻る
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <TypingAnnouncer session={attempt.session} allowKeyHints={false} />
      <TestHud session={attempt.session} />
      {leaveCount > 0 && (
        <Alert tone="error" title={`画面離脱が記録されました（${leaveCount} 回）`}>
          テスト中は、このタブから移動しないでください。
        </Alert>
      )}
      {warning === "ime" && (
        <Alert tone="error" title="日本語入力（IME）がオンになっています">
          半角英数モードに切り替えてください（「半角/全角」キーや「英数」キー）。
        </Alert>
      )}
      {warning === "caps" && <Alert tone="info">CapsLock がオンになっています。大文字・小文字に注意してください。</Alert>}
      <PromptView session={attempt.session} />
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">厳格モード：キーボードガイドなし・一時停止なし</p>
        <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
          終了して提出（Esc）
        </Button>
      </div>
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="confirm-title" className="font-bold text-slate-900">
              テストを終了して提出しますか？
            </h2>
            <p className="mt-2 text-sm text-slate-600">提出すると受け直しはできません。この間も時間は進んでいます。</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
                続ける
              </Button>
              <Button onClick={() => attempt.session.finish(performance.now(), "quit")}>提出する</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const formatRange = (a: string, b: string) => {
  const f = (iso: string) =>
    new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  return `${f(a)}〜${f(b)}`;
};

const EMPTY = createStore<GameView>(() => EMPTY_GAME_VIEW);

/** 評価テストでは出題の順番を変えない（くり返しも同じ順） */
const keepOrder = <T,>(items: readonly T[]): T[] => [...items];

const formatTime = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function TestHud({ session }: { session: GameSession<"evaluation"> }) {
  const { snap, timeLeft } = useGameClock(session, 200);
  const v = useStore(session.store, useShallow((s) => ({ index: s.index, total: s.total })));
  const limitMs = (session.settings.timeLimitSec ?? 0) * 1000;
  const left = timeLeft ?? 0;
  const items = [
    { label: "残り時間", value: formatTime(left), warn: left <= 10_000 },
    { label: "問題", value: v.total === null ? `${v.index + 1} 問目` : `${Math.min(v.index + 1, v.total)} / ${v.total}` },
    { label: "WPM", value: (snap?.wpm ?? 0).toFixed(1) },
    { label: "正確率", value: `${(snap?.accuracy ?? 100).toFixed(1)}%` },
    { label: "ミス", value: String(snap?.misses ?? 0) },
  ];
  return (
    <div className="space-y-2">
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden>
        <div
          className={cn("h-full rounded-full", left <= 10_000 ? "bg-danger" : "bg-brand")}
          style={{ width: `${limitMs ? (left / limitMs) * 100 : 0}%` }}
        />
      </div>
      <dl className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {items.map((item) => (
          <div key={item.label} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-center">
            <dt className="text-[11px] font-semibold text-slate-500">{item.label}</dt>
            <dd className={cn("font-mono text-lg font-bold tabular-nums", item.warn ? "text-danger" : "text-slate-900")}>
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

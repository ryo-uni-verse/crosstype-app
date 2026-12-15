"use client";

import { useEffect, useRef } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { prefersReducedMotion } from "@/lib/a11y/display";
import { answerLabel, quizLabel, quizPrompt } from "@/lib/game/question-kinds";
import { fadeShownChars } from "@/lib/game/fade";
import { isQuizQuestion, MAX_HINT_LEVEL, maskAnswer, maskFrom } from "@/lib/game/quiz";
import type { GameSession, GameView } from "@/lib/game/session";
import type { SessionMode } from "@/lib/game/modes";
import { AnswerText, ClozeSentence, ExplainTemplateBadge, FormulaText, KeywordText, ReorderChips } from "./kind-parts";

/** 出題表示（学習形式: 用語・読み・ローマ字・解説／クイズ形式: 定義から答えを思い出す） */
export function PromptView({ session }: { session: GameSession<SessionMode> }) {
  const v = useStore(
    session.store,
    useShallow((s) => ({
      question: s.question,
      targetText: s.targetText,
      progress: s.progress,
      typed: s.typed,
      remaining: s.remaining,
      missTick: s.missTick,
      completedTick: s.completedTick,
      hintLevel: s.hintLevel,
      fade: s.fade,
      revealed: s.revealed,
    })),
  );
  const q = v.question;
  const cardRef = useRef<HTMLDivElement>(null);

  // ミスのたびに枠を赤く揺らす（再マウントせずに Web Animations API で再生）
  useEffect(() => {
    if (v.missTick === 0 || !cardRef.current) return;
    // 動きを減らす設定では揺らさず、枠の色だけ変える
    if (prefersReducedMotion()) {
      cardRef.current.animate([{ borderColor: "#fca5a5" }, { borderColor: "#e2e8f0" }], { duration: 220 });
      return;
    }
    cardRef.current.animate(
      [
        { transform: "translateX(0)", borderColor: "#fca5a5" },
        { transform: "translateX(-4px)" },
        { transform: "translateX(4px)" },
        { transform: "translateX(0)", borderColor: "#e2e8f0" },
      ],
      { duration: 220, easing: "ease-in-out" },
    );
  }, [v.missTick]);

  if (!q) return null;

  if ((session.isQuiz && isQuizQuestion(q)) || v.fade > 0) {
    return (
      <div ref={cardRef} className="rounded-xl border-2 border-slate-200 bg-white p-5 sm:p-8">
        <div key={`q-${v.completedTick}`} className="animate-pop">
          <QuizPrompt view={v} question={q} onHint={() => session.requestHint()} />
        </div>
      </div>
    );
  }

  const layout = q.layout;
  if (layout?.type === "explain") {
    return (
      <div ref={cardRef} className="rounded-xl border-2 border-slate-200 bg-white p-5 sm:p-8">
        <div key={`q-${v.completedTick}`} className="animate-pop" data-testid="explain-prompt">
          <p className="text-center text-xs font-semibold tracking-widest text-slate-500">説明してみよう（模範解答を写して打つ）</p>
          <p className="mt-2 text-center text-xl font-bold text-slate-900 sm:text-2xl">{q.promptHint ?? "（お題なし）"}</p>
          <ExplainTemplateBadge template={layout.template} />
          <p className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-lg leading-relaxed text-slate-900 sm:text-xl">
            <KeywordText text={q.displayText} keywords={layout.keywords} />
          </p>
          {q.inputType === "romaji" ? (
            <>
              <p className="mt-3 text-center text-base tracking-[0.15em] break-all" aria-label={`読み: ${v.targetText}`}>
                <span className="text-brand">{v.targetText.slice(0, v.progress)}</span>
                <span className="text-slate-700">{v.targetText.slice(v.progress)}</span>
              </p>
              <RomajiLine typed={v.typed} remaining={v.remaining} />
            </>
          ) : (
            <EnglishLine text={v.targetText} progress={v.progress} />
          )}
          {q.explanation && <p className="mt-6 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">{q.explanation}</p>}
        </div>
      </div>
    );
  }
  // 穴埋めはヒントが文そのものなので、ヒント欄には出さない
  const hint = layout?.type === "cloze" ? null : q.promptHint;

  return (
    <div ref={cardRef} className="rounded-xl border-2 border-slate-200 bg-white p-5 sm:p-8">
      <div key={`q-${v.completedTick}`} className="animate-pop">
        {layout?.type === "cloze" && (
          <div className="mb-4">
            <ClozeSentence layout={layout} filled={q.displayText} typedLength={q.inputType === "english" ? v.progress : q.displayText.length} />
          </div>
        )}
        {q.inputType === "romaji" && (
          <>
            <p className="text-center text-3xl font-bold tracking-wide text-slate-900 sm:text-4xl">{q.displayText}</p>
            <p className="mt-3 text-center text-lg tracking-[0.2em] sm:text-xl" aria-label={`読み: ${v.targetText}`}>
              <span className="text-brand">{v.targetText.slice(0, v.progress)}</span>
              <span className="text-slate-700">{v.targetText.slice(v.progress)}</span>
            </p>
            <RomajiLine typed={v.typed} remaining={v.remaining} />
          </>
        )}

        {q.inputType === "english" && (
          <>
            {hint && <p className="text-center text-sm font-semibold text-slate-500">{hint}</p>}
            {layout?.type === "formula" && (
              <p className="mt-2 text-center text-5xl font-bold text-slate-900">
                <FormulaText formula={q.displayText} />
              </p>
            )}
            {layout?.type === "reorder" && <ReorderChips layout={layout} progress={v.progress} />}
            <EnglishLine text={v.targetText} progress={v.progress} />
          </>
        )}

        {q.inputType === "code" && (
          <>
            {q.promptHint && <p className="mb-3 text-sm font-semibold text-slate-500">{q.promptHint}</p>}
            <CodeView text={v.targetText} progress={v.progress} nextKey={v.remaining[0] ?? null} />
          </>
        )}

        {((q.inputType === "romaji" && hint) || q.explanation) && (
          <div className="mt-6 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
            {q.inputType === "romaji" && hint && <p className="font-semibold text-slate-800">{hint}</p>}
            {q.explanation && <p className={q.inputType === "romaji" && hint ? "mt-1" : undefined}>{q.explanation}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

type QuizViewProps = Pick<GameView, "targetText" | "progress" | "typed" | "remaining" | "hintLevel" | "fade" | "revealed">;

const FADE_LABEL: Record<number, string> = { 1: "頭文字をヒントに思い出して打とう", 2: "思い出して打とう" };

/**
 * クイズ（想起打ち）: 定義を見て答えを打つ。打ち進めた部分とヒントの段階に応じて答えを見せる。
 * 学習形式のフェードアウト（8-B-2）も同じ画面で出す: 頭文字だけ、またはお題・解説だけを見せ、ヒントで 1 文字ずつめくる
 */
function QuizPrompt({
  view: v,
  question: q,
  onHint,
}: {
  view: QuizViewProps;
  question: NonNullable<GameView["question"]>;
  onHint: () => void;
}) {
  const fade = v.fade;
  const shownChars = fade > 0 ? fadeShownChars(fade, v.revealed) : 0;
  const revealed = fade > 0 ? shownChars >= [...v.targetText].length : v.hintLevel >= MAX_HINT_LEVEL;
  const masked = fade > 0 ? maskFrom(v.targetText, Math.max(shownChars, v.progress)) : maskAnswer(v.targetText, v.hintLevel, v.progress);
  const layout = q.layout;
  const prompt = quizPrompt(q);

  return (
    <>
      {fade > 0 && (
        <p className="mb-1 text-center text-xs font-semibold text-brand" data-testid="fade-label" data-fade={fade}>
          {FADE_LABEL[fade]}
        </p>
      )}
      <p className="text-center text-xs font-semibold tracking-widest text-slate-500" data-testid="quiz-label">
        {quizLabel(q)}
      </p>
      {prompt.main && <p className="mt-2 text-center text-xl font-bold text-slate-900 sm:text-2xl">{prompt.main}</p>}
      {prompt.sub && <p className="mt-1 text-center text-sm text-slate-600">{prompt.sub}</p>}
      {layout?.type === "reorder" && <ReorderChips layout={layout} progress={v.progress} />}
      {layout?.type === "cloze" && (
        <div className="mt-3">
          <ClozeSentence layout={layout} filled={masked} typedLength={q.inputType === "english" ? v.progress : 0} />
        </div>
      )}

      <p
        className={
          layout?.type === "cloze" && q.inputType === "english"
            ? "sr-only" // 空欄の中に出しているので重ねて出さない
            : q.inputType === "romaji"
              ? "mt-6 text-center text-2xl tracking-[0.25em] sm:text-3xl"
              : "mt-6 text-center font-mono text-2xl tracking-[0.15em] sm:text-3xl"
        }
        aria-label="答えの文字数とヒント"
      >
        <span className="text-brand">{masked.slice(0, v.progress)}</span>
        <span className="text-slate-500">{masked.slice(v.progress)}</span>
      </p>
      {revealed && (q.inputType === "romaji" || layout?.type === "formula") && (
        <p className="mt-1 text-center text-sm font-semibold text-slate-500">
          答え: <AnswerText layout={layout} text={q.displayText} />
        </p>
      )}

      {q.inputType === "romaji" &&
        (revealed ? (
          <RomajiLine typed={v.typed} remaining={v.remaining} />
        ) : (
          <p className="mt-4 min-h-8 text-center font-mono text-xl tracking-wider text-slate-500 sm:text-2xl">
            {v.typed || "ローマ字で入力"}
            <span className="ml-0.5 inline-block h-6 w-0.5 animate-pulse bg-brand align-middle" aria-hidden />
          </p>
        ))}

      {fade > 0 && q.explanation && (
        <p className="mt-6 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">{q.explanation}</p>
      )}

      {fade > 0 ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onHint}
            disabled={revealed}
            data-testid="fade-hint"
            className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            ヒント: 1 文字めくる（Enter）
          </button>
          <span className="text-xs text-slate-500" data-testid="fade-status">
            {v.revealed === 0
              ? "めくらずに打てると、記憶の段階が上がります"
              : revealed
                ? "答えを表示中（明日もう一度出ます）"
                : `${v.revealed} 文字めくりました（明日もう一度出ます）`}
          </span>
        </div>
      ) : (
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onHint}
          disabled={revealed}
          className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-40"
        >
          ヒント（Enter）
        </button>
        <span className="flex gap-1" aria-label={`ヒント ${v.hintLevel} / ${MAX_HINT_LEVEL}`}>
          {Array.from({ length: MAX_HINT_LEVEL }, (_, i) => (
            <span key={i} className={i < v.hintLevel ? "size-2 rounded-full bg-amber-500" : "size-2 rounded-full bg-slate-200"} />
          ))}
        </span>
        <span className="text-xs text-slate-500">
          {v.hintLevel === 0 ? "ヒントなしで答えると「初回正答」" : revealed ? "答えを表示中" : "3 回ミスするとヒントが進みます"}
        </span>
      </div>
      )}
    </>
  );
}

/**
 * クイズの直前の問題の答え合わせ。
 * ミスした・ヒントを見たときは、意味と解説をはっきり見せて覚え直せるようにする
 */
export function LastAnswer({ session }: { session: GameSession }) {
  const last = useStore(session.store, (s) => s.lastAnswered);
  if (!session.isQuiz || !last || !isQuizQuestion(last.question)) return null;
  const q = last.question;
  const reading =
    q.inputType === "romaji" && q.readingKana && q.readingKana !== q.displayText && q.layout?.type !== "year" ? (
      <span className="ml-1 font-normal text-slate-500">（{q.readingKana}）</span>
    ) : null;
  const answer = <AnswerText layout={q.layout} text={answerLabel(q)} />;
  // 穴埋めはヒントが問題文、年代（出来事 → 年）は出来事がお題なので「意味」としては出さない
  const meaning = q.layout?.type === "cloze" ? null : q.promptHint;

  if (last.firstTry) {
    return (
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm">
        <span className="font-bold text-success">◎ 初回正答</span>
        <span className="font-semibold text-slate-900">
          {answer}
          {reading}
        </span>
        {q.explanation && <span className="text-slate-600">{q.explanation}</span>}
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm" data-testid="last-answer-missed">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-bold text-amber-700">△ もう一度覚えよう</span>
        <span className="text-base font-bold text-slate-900">
          {answer}
          {reading}
        </span>
      </p>
      {meaning && <p className="mt-1 text-slate-800">意味: {meaning}</p>}
      {q.explanation && <p className="mt-0.5 text-slate-700">解説: {q.explanation}</p>}
      <p className="mt-1 text-xs text-amber-800">この用語は明日の「今日の復習」にもう一度出題されます。</p>
    </div>
  );
}

function EnglishLine({ text, progress }: { text: string; progress: number }) {
  return (
    <p className="mt-2 text-center font-mono text-2xl break-words sm:text-3xl">
      <span className="text-slate-500">{text.slice(0, progress)}</span>
      <span className="rounded-sm bg-brand-soft text-brand underline decoration-2 underline-offset-4">
        {text[progress] === " " ? "␣" : text[progress]}
      </span>
      <span className="text-slate-900">{text.slice(progress + 1)}</span>
    </p>
  );
}

function RomajiLine({ typed, remaining }: { typed: string; remaining: string }) {
  return (
    <p className="mt-4 text-center font-mono text-xl tracking-wider break-all sm:text-2xl">
      <span className="text-slate-500">{typed}</span>
      {remaining && (
        <span className="rounded-sm bg-brand-soft text-brand underline decoration-2 underline-offset-4">
          {remaining[0]}
        </span>
      )}
      <span className="text-slate-800">{remaining.slice(1)}</span>
    </p>
  );
}

/** コード表示: 打ち終えた部分・カーソル・残りを色分けし、改行とインデントを記号で示す */
function CodeView({ text, progress, nextKey }: { text: string; progress: number; nextKey: string | null }) {
  const cursorLen = nextKey === "\t" ? 4 : 1;
  const done = text.slice(0, progress);
  const cursor = text.slice(progress, progress + cursorLen);
  const rest = text.slice(progress + cursorLen);
  const cursorLabel = cursor === "\n" ? "⏎\n" : cursor.replace(/ /g, nextKey === "\t" ? "→" : "␣");

  return (
    <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-base leading-relaxed text-slate-100 sm:text-lg">
      <code>
        <span className="text-slate-500">{done}</span>
        {cursor && <span className="rounded-sm bg-brand px-0.5 text-white">{cursorLabel}</span>}
        <span>{rest}</span>
      </code>
    </pre>
  );
}

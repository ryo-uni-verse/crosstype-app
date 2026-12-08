"use client";

import { useEffect, useRef } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import type { PracticeSession } from "@/lib/typing/session";

/** 出題表示（学習モード: 用語・読み・ローマ字・解説） */
export function PromptView({ session }: { session: PracticeSession }) {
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
    })),
  );
  const q = v.question;
  const cardRef = useRef<HTMLDivElement>(null);

  // ミスのたびに枠を赤く揺らす（再マウントせずに Web Animations API で再生）
  useEffect(() => {
    if (v.missTick === 0 || !cardRef.current) return;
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

  return (
    <div ref={cardRef} className="rounded-xl border-2 border-slate-200 bg-white p-5 sm:p-8">
      <div key={`q-${v.completedTick}`} className="animate-pop">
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
            {q.promptHint && <p className="text-center text-sm font-semibold text-slate-500">{q.promptHint}</p>}
            <p className="mt-2 text-center font-mono text-2xl break-words sm:text-3xl">
              <span className="text-slate-300">{v.targetText.slice(0, v.progress)}</span>
              <span className="rounded-sm bg-brand-soft text-brand underline decoration-2 underline-offset-4">
                {v.targetText[v.progress] === " " ? "␣" : v.targetText[v.progress]}
              </span>
              <span className="text-slate-900">{v.targetText.slice(v.progress + 1)}</span>
            </p>
          </>
        )}

        {q.inputType === "code" && (
          <>
            {q.promptHint && <p className="mb-3 text-sm font-semibold text-slate-500">{q.promptHint}</p>}
            <CodeView text={v.targetText} progress={v.progress} nextKey={v.remaining[0] ?? null} />
          </>
        )}

        {(q.promptHint || q.explanation) && (
          <div className="mt-6 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
            {q.inputType === "romaji" && q.promptHint && <p className="font-semibold text-slate-800">{q.promptHint}</p>}
            {q.explanation && <p className={q.inputType === "romaji" && q.promptHint ? "mt-1" : undefined}>{q.explanation}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

function RomajiLine({ typed, remaining }: { typed: string; remaining: string }) {
  return (
    <p className="mt-4 text-center font-mono text-xl tracking-wider break-all sm:text-2xl">
      <span className="text-slate-300">{typed}</span>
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

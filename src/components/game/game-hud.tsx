"use client";

import { useEffect, useState } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { cn } from "@/components/ui/cn";
import type { GameSession } from "@/lib/game/session";
import type { SessionMode } from "@/lib/game/modes";
import { comboMultiplier } from "@/lib/game/scoring";
import type { MetricsSnapshot } from "@/lib/typing/metrics";

const formatTime = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const formatElapsed = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

type Live = { snap: MetricsSnapshot | null; timeLeft: number | null };

/**
 * 時計で進む規則（制限時間・モンスターの攻撃）を 0.1 秒ごとに進め、指標を表示する。
 * 打鍵ごとではなく一定間隔で描画するので、速く打っても再描画の負荷は増えない。
 */
export function useGameClock(session: GameSession<SessionMode>, intervalMs = 100): Live {
  const read = (): Live => {
    const now = performance.now();
    return { snap: session.metrics(now), timeLeft: session.timeLeft(now) };
  };
  const [live, setLive] = useState<Live>(read);
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = performance.now();
      session.tick(now);
      setLive({ snap: session.metrics(now), timeLeft: session.timeLeft(now) });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [session, intervalMs]);
  return live;
}

export function GameHud({ session }: { session: GameSession }) {
  const { snap, timeLeft } = useGameClock(session);
  const v = useStore(
    session.store,
    useShallow((s) => ({ score: s.score, lives: s.lives, index: s.index, total: s.total })),
  );
  const { mode, lives: maxLives, format } = session.settings;
  const combo = snap?.combo ?? 0;
  const accuracy = snap?.accuracy ?? 100;

  const items: Array<{ label: string; value: string; tone?: "warn" | "good" }> = [];
  if (timeLeft !== null) {
    items.push({ label: "残り時間", value: formatTime(timeLeft), tone: timeLeft <= 10_000 ? "warn" : undefined });
  } else {
    items.push({ label: "時間", value: formatElapsed(snap?.elapsedMs ?? 0) });
  }
  const untimed = mode === "endless" || mode === "weakness" || mode === "review";
  if (!untimed) items.push({ label: "スコア", value: v.score.toLocaleString("ja-JP") });
  items.push({ label: "WPM", value: (snap?.wpm ?? 0).toFixed(1) });
  if (mode !== "rpg_battle") items.push({ label: "打鍵/分", value: String(snap?.kpm ?? 0) });
  items.push({
    label: "正確率",
    value: `${accuracy.toFixed(1)}%`,
    tone: mode === "precision" ? (accuracy >= 98 ? "good" : "warn") : undefined,
  });
  if (untimed) {
    items.push({
      label: format === "quiz" ? "初回正答" : "ノーミス",
      value: `${format === "quiz" ? session.firstTryCorrect : session.noMissQuestions} / ${session.questionsAnswered}`,
    });
  } else {
    items.push({ label: "ミス", value: String(snap?.misses ?? 0) });
  }
  items.push({
    label: "コンボ",
    value: mode === "score_attack" && combo >= 10 ? `${combo} ×${comboMultiplier(combo).toFixed(1)}` : String(combo),
  });

  return (
    <div className="space-y-2">
      {v.total !== null && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-slate-600 tabular-nums">
            {Math.min(v.index + 1, v.total)} / {v.total} 問
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(v.index / v.total) * 100}%` }} />
          </div>
        </div>
      )}
      {timeLeft !== null && session.settings.timeLimitSec && (
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden>
          <div
            className={cn("h-full rounded-full", timeLeft <= 10_000 ? "bg-danger" : "bg-brand")}
            style={{ width: `${(timeLeft / (session.settings.timeLimitSec * 1000)) * 100}%` }}
          />
        </div>
      )}
      {/* 項目数・画面幅・文字の大きさに合わせて 1 行に並ぶだけ並べる（タブレット縦でも 1 つだけはみ出さない） */}
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(6.25rem,1fr))] gap-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-center">
            <dt className="text-[11px] font-semibold text-slate-500">{item.label}</dt>
            <dd
              className={cn(
                "font-mono text-lg font-bold tabular-nums",
                item.tone === "warn" ? "text-danger" : item.tone === "good" ? "text-success" : "text-slate-900",
              )}
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
      {v.lives !== null && maxLives !== null && (
        <p className="flex items-center gap-2 text-sm text-slate-600" aria-label={`ライフ ${v.lives} / ${maxLives}`}>
          <span className="font-semibold">ライフ</span>
          {Array.from({ length: maxLives }, (_, i) => (
            <Heart key={i} filled={i < v.lives!} />
          ))}
          <span className="ml-2 text-xs text-slate-500">目標: 正確率 98% 以上</span>
        </p>
      )}
    </div>
  );
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5", filled ? "text-rose-500" : "text-slate-300")} aria-hidden>
      <path
        fill="currentColor"
        d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2 0 3.6 1.1 4.3 2.6.7-1.5 2.3-2.6 4.3-2.6 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"
      />
    </svg>
  );
}

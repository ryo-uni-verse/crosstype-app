"use client";

import { useEffect, useState } from "react";
import type { MetricsSnapshot } from "@/lib/typing/metrics";
import type { PracticeSession } from "@/lib/typing/session";

const formatTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** 速度・正確率などのリアルタイム表示（打鍵ごとではなく 0.25 秒ごとに更新して描画負荷を抑える） */
export function LiveStats({ session }: { session: PracticeSession }) {
  const [snap, setSnap] = useState<MetricsSnapshot | null>(() => session.metrics(performance.now()));

  useEffect(() => {
    const id = window.setInterval(() => setSnap(session.metrics(performance.now())), 250);
    return () => window.clearInterval(id);
  }, [session]);

  const items: Array<[string, string]> = [
    ["時間", formatTime(snap?.elapsedMs ?? 0)],
    ["WPM", (snap?.wpm ?? 0).toFixed(1)],
    ["打鍵/分", String(snap?.kpm ?? 0)],
    ["正確率", `${(snap?.accuracy ?? 100).toFixed(1)}%`],
    ["ミス", String(snap?.misses ?? 0)],
    ["コンボ", String(snap?.combo ?? 0)],
  ];

  return (
    <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-center">
          <dt className="text-[11px] font-semibold text-slate-500">{label}</dt>
          <dd className="font-mono text-lg font-bold text-slate-900 tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

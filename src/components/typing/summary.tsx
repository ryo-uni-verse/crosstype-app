"use client";

import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import type { PracticeSession } from "@/lib/typing/session";

/** 練習の結果（Phase 2 は表示のみ。保存・XP 付与は Phase 3） */
export function Summary({ session, onRetry }: { session: PracticeSession; onRetry: () => void }) {
  const recorder = session.recorderInstance;
  const now = session.finishedAt ?? 0;
  const s = session.metrics(now);
  if (!recorder || !s) return null;

  const series = recorder.timeSeriesWpm(now);
  const maxWpm = Math.max(10, ...series);
  const keys = recorder.keyStats();
  const weakKeys = keys
    .filter((k) => k.misses > 0)
    .map((k) => ({ ...k, rate: k.misses / (k.hits + k.misses) }))
    .sort((a, b) => b.rate - a.rate || b.misses - a.misses)
    .slice(0, 5);
  const slowKeys = keys
    .filter((k) => k.latency_samples >= 2)
    .map((k) => ({ key: k.key, avg: Math.round(k.total_latency_ms / k.latency_samples) }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 5);
  const firstKey = recorder.averageFirstKeyLatency();

  const stats: Array<[string, string]> = [
    ["WPM", s.wpm.toFixed(1)],
    ["打鍵/分", String(s.kpm)],
    ["正確率", `${s.accuracy.toFixed(1)}%`],
    ["ミス", String(s.misses)],
    ["最大コンボ", String(s.maxCombo)],
    ["ノーミス問題", `${session.noMissQuestions} / ${session.questionsAnswered}`],
    ["初動反応", firstKey === null ? "—" : `${firstKey} ms`],
    ["時間", `${(s.elapsedMs / 1000).toFixed(1)} 秒`],
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle>練習結果</CardTitle>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-slate-50 px-3 py-2">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="font-mono text-xl font-bold text-slate-900 tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-slate-500">
          この結果はまだ保存されません（記録の保存・XP の付与は Phase 3 で追加されます）。
        </p>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardTitle className="text-sm">10秒ごとの WPM</CardTitle>
          {series.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">5秒以上プレイすると表示されます。</p>
          ) : (
            <ol className="mt-3 space-y-1.5">
              {series.map((w, i) => (
                <li key={i} className="flex items-center gap-2 text-xs">
                  <span className="w-14 shrink-0 text-slate-500 tabular-nums">{i * 10}〜{i * 10 + 10}秒</span>
                  <span className="h-3 rounded-sm bg-brand" style={{ width: `${(w / maxWpm) * 100}%` }} />
                  <span className="font-mono text-slate-700 tabular-nums">{w}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <KeyList title="ミスの多いキー" empty="ミスはありませんでした。" items={weakKeys.map((k) => [k.key, `${Math.round(k.rate * 100)}%（${k.misses}回）`])} />
        <KeyList title="反応が遅いキー" empty="データが足りません。" items={slowKeys.map((k) => [k.key, `${k.avg} ms`])} />
      </div>

      <div className="flex justify-center">
        <Button size="lg" onClick={onRetry}>
          もう一度練習する
        </Button>
      </div>
    </div>
  );
}

function KeyList({ title, empty, items }: { title: string; empty: string; items: Array<[string, string]> }) {
  return (
    <Card>
      <CardTitle className="text-sm">{title}</CardTitle>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {items.map(([key, value]) => (
            <li key={key} className="flex items-center justify-between text-sm">
              <kbd className="rounded border border-slate-300 bg-white px-2 font-mono">{key}</kbd>
              <span className="font-mono text-slate-700">{value}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

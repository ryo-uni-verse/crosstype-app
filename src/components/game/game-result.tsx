"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { submitPlay } from "@/app/(app)/play/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { getSoundEffects } from "@/lib/audio/sfx";
import { effectiveWpm } from "@/lib/game/effective";
import { levelProgress } from "@/lib/game/level";
import { MODE_INFO } from "@/lib/game/modes";
import { buildPayload, isSavable, type SubmitResult } from "@/lib/game/payload";
import type { EndReason, GameResult as Result, GameSession } from "@/lib/game/session";
import type { SubjectCode } from "@/lib/subjects";

type SaveState =
  | { status: "saving" }
  | { status: "saved"; result: SubmitResult }
  | { status: "error"; message: string }
  | { status: "skipped" };

const HEADLINES: Record<EndReason, { title: string; tone: "good" | "bad" | "neutral" }> = {
  completed: { title: "完走しました", tone: "good" },
  time_up: { title: "タイムアップ", tone: "neutral" },
  lives_out: { title: "ライフがなくなりました", tone: "bad" },
  victory: { title: "討伐成功！", tone: "good" },
  defeat: { title: "やられてしまった…", tone: "bad" },
  quit: { title: "途中で終了しました", tone: "neutral" },
};

/** プレイ結果: 記録の保存（XP・レベル・実績）と、今回のプレイの分析 */
export function GameResultView({
  session,
  subject,
  questionSetId,
  playToken,
  onRetry,
  onChangeMode,
}: {
  session: GameSession;
  subject: SubjectCode | null;
  questionSetId: string | null;
  /** プレイ開始時にサーバーが発行した保存用の ID */
  playToken: Promise<string | null>;
  onRetry: () => void;
  onChangeMode?: () => void;
}) {
  const result = useMemo(() => session.result(), [session]);
  const [save, setSave] = useState<SaveState>(() =>
    result && isSavable(result) ? { status: "saving" } : { status: "skipped" },
  );
  const [showLevelUp, setShowLevelUp] = useState(false);
  const started = useRef(false);

  const runSave = useCallback(async () => {
    if (!result) return;
    setSave({ status: "saving" });
    const token = await playToken;
    if (!token) {
      setSave({ status: "error", message: "プレイの開始をサーバーに記録できなかったため、保存できません。通信状態を確認してください。" });
      return;
    }
    const payload = buildPayload(result, {
      mode: session.settings.mode,
      format: session.settings.format,
      subject,
      questionSetId,
      playToken: token,
    });
    const res = await submitPlay(payload).catch(() => null);
    if (!res) {
      setSave({ status: "error", message: "記録の保存に失敗しました。通信状態を確認して、もう一度お試しください。" });
      return;
    }
    if (!res.ok) {
      setSave({ status: "error", message: res.message });
      return;
    }
    setSave({ status: "saved", result: res.result });
    const sfx = getSoundEffects();
    if (res.result.level_up) {
      setShowLevelUp(true);
      sfx.play("levelUp");
    } else if (res.result.achievements.length > 0) {
      sfx.play("achievement");
    }
  }, [result, session, subject, questionSetId, playToken]);

  useEffect(() => {
    // 開発時の StrictMode で effect が 2 回走っても、保存は 1 回だけにする
    if (started.current || !result || !isSavable(result)) return;
    started.current = true;
    void runSave();
  }, [result, runSave]);

  if (!result) return null;
  const headline = HEADLINES[result.endReason];
  const mode = session.settings.mode;

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {MODE_INFO[mode].name}・{session.settings.format === "quiz" ? "クイズ形式" : "学習形式"}
            </p>
            <h2
              className={cn(
                "text-2xl font-black",
                headline.tone === "good" ? "text-success" : headline.tone === "bad" ? "text-danger" : "text-slate-900",
              )}
            >
              {headline.title}
            </h2>
          </div>
          <ModeHighlight result={result} mode={mode} />
        </div>
        <StatsGrid result={result} quiz={session.settings.format === "quiz"} saved={save.status === "saved" ? save.result : null} />
      </Card>

      <SavePanel save={save} onRetry={runSave} />

      <div className="grid gap-6 md:grid-cols-3">
        <SeriesCard series={result.timeSeriesWpm} />
        <KeyList
          title="ミスの多いキー"
          empty="ミスはありませんでした。"
          items={result.keyStats
            .filter((k) => k.misses > 0)
            .map((k) => ({ ...k, rate: k.misses / (k.hits + k.misses) }))
            .sort((a, b) => b.rate - a.rate || b.misses - a.misses)
            .slice(0, 5)
            .map((k) => [k.key, `${Math.round(k.rate * 100)}%（${k.misses}回）`])}
        />
        <KeyList
          title="反応が遅いキー"
          empty="データが足りません。"
          items={result.keyStats
            .filter((k) => k.latency_samples >= 2)
            .map((k) => ({ key: k.key, avg: Math.round(k.total_latency_ms / k.latency_samples) }))
            .sort((a, b) => b.avg - a.avg)
            .slice(0, 5)
            .map((k) => [k.key, `${k.avg} ms`])}
        />
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={onRetry}>
          もう一度（スペースキー）
        </Button>
        {onChangeMode && (
          <Button size="lg" variant="secondary" onClick={onChangeMode}>
            モード・設定を変える
          </Button>
        )}
      </div>

      {showLevelUp && save.status === "saved" && (
        <LevelUpDialog result={save.result} onClose={() => setShowLevelUp(false)} />
      )}
    </div>
  );
}

function ModeHighlight({ result, mode }: { result: Result; mode: GameSession["settings"]["mode"] }) {
  if (mode === "rpg_battle" && result.rpg) {
    return (
      <p className="text-sm text-slate-600">
        与えたダメージ <span className="font-mono text-lg font-bold text-slate-900">{result.rpg.damageDealt}</span> /{" "}
        {result.rpg.monster.maxHp}（{result.rpg.monster.name}）
      </p>
    );
  }
  if (mode === "precision" && result.livesLeft !== null) {
    return <p className="text-sm text-slate-600">残りライフ {result.livesLeft}</p>;
  }
  if (mode === "endless" || mode === "weakness") return null;
  return (
    <p className="text-sm text-slate-600">
      スコア <span className="font-mono text-3xl font-black text-slate-900">{result.score.toLocaleString("ja-JP")}</span>
    </p>
  );
}

function StatsGrid({ result, quiz, saved }: { result: Result; quiz: boolean; saved: SubmitResult | null }) {
  const m = result.metrics;
  const eff = saved?.effective_wpm ?? effectiveWpm(m.wpm, m.accuracy);
  const answered = result.questionsAnswered;
  const rate = (n: number) => (answered === 0 ? "—" : `${Math.round((n / answered) * 100)}%`);
  const stats: Array<[string, string]> = [
    ["実効WPM", eff.toFixed(1)],
    ["WPM", m.wpm.toFixed(1)],
    ["打鍵/分", String(m.kpm)],
    ["正確率", `${m.accuracy.toFixed(1)}%`],
    ["ミス", String(m.misses)],
    ["最大コンボ", String(m.maxCombo)],
    quiz
      ? ["初回正答率", `${rate(result.firstTryCorrect)}（${result.firstTryCorrect}/${answered}）`]
      : ["ノーミス率", `${rate(result.noMissQuestions)}（${result.noMissQuestions}/${answered}）`],
    ["初動反応", result.averageFirstKeyLatency === null ? "—" : `${result.averageFirstKeyLatency} ms`],
    ["時間", `${(m.elapsedMs / 1000).toFixed(1)} 秒`],
  ];
  return (
    <>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-lg bg-slate-50 px-3 py-2">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-mono text-xl font-bold text-slate-900 tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-slate-500">実効WPM = WPM ×（正確率）²。速さと正確さの両方を反映した指標で、ランキングに使います。</p>
    </>
  );
}

function SavePanel({ save, onRetry }: { save: SaveState; onRetry: () => void }) {
  if (save.status === "skipped") {
    return <Alert>1 打鍵も入力していないか、プレイ時間が 1 秒未満のため、記録は保存しませんでした。</Alert>;
  }
  if (save.status === "saving") {
    return <Alert>記録を保存しています…</Alert>;
  }
  if (save.status === "error") {
    return (
      <Alert tone="error" title="記録を保存できませんでした">
        <p>{save.message}</p>
        <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
          もう一度保存する
        </Button>
      </Alert>
    );
  }

  const r = save.result;
  const progress = levelProgress(r.xp_total);
  return (
    <Card>
      {r.ranking_status === "flagged" && (
        <div className="mb-4" data-testid="ranking-flagged">
          <Alert>とても速い記録のため、先生の確認が済むまでランキングには載りません。</Alert>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-500">獲得 XP</p>
          <p className="font-mono text-3xl font-black text-brand">
            +{r.xp_gained}
            {r.bonus_xp > 0 && <span className="ml-2 text-sm font-bold text-amber-600">（討伐ボーナス +{r.bonus_xp}）</span>}
          </p>
        </div>
        <div className="min-w-56 flex-1 sm:max-w-sm">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-bold text-slate-900">Lv.{r.level}</span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {progress.current} / {progress.required} XP
            </span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full rounded-full bg-brand" style={{ width: `${progress.ratio * 100}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-500">連続学習 {r.streak_days} 日目・記録を保存しました</p>
        </div>
      </div>

      {r.achievements.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-sm font-bold text-slate-900">新しい実績を獲得しました</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {r.achievements.map((a, i) => (
              <li
                key={a.code}
                className="animate-rise-in flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <Medal />
                <div>
                  <p className="font-bold text-slate-900">
                    {a.name}
                    {a.is_title && <span className="ml-2 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] text-amber-900">称号</span>}
                  </p>
                  <p className="text-xs text-slate-600">{a.description}</p>
                </div>
              </li>
            ))}
          </ul>
          {r.achievements.some((a) => a.is_title) && (
            <p className="mt-3 text-xs text-slate-600">
              称号は
              <Link href="/profile" className="mx-1 font-semibold text-brand hover:underline">
                プロフィール
              </Link>
              で装備できます。装備した称号はランキングにも表示されます。
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

function LevelUpDialog({ result, onClose }: { result: SubmitResult; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-up-title"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="animate-rise-in w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-xl">
        <p className="text-sm font-bold tracking-widest text-brand">LEVEL UP</p>
        <p id="level-up-title" className="mt-2 text-5xl font-black text-slate-900">
          Lv.{result.level}
        </p>
        <p className="mt-3 text-sm text-slate-600">レベルが上がりました！ この調子で続けましょう。</p>
        {result.achievements.length > 0 && (
          <p className="mt-2 text-sm text-amber-700">新しい実績 {result.achievements.length} 件も獲得しています。</p>
        )}
        <Button ref={closeRef} className="mt-6" onClick={onClose}>
          閉じる
        </Button>
      </div>
    </div>
  );
}

function Medal() {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 size-6 shrink-0 text-amber-500" aria-hidden>
      <path fill="currentColor" d="M7 2h4l1 4-3 3zM17 2h-4l-1 4 3 3z" opacity={0.6} />
      <circle cx={12} cy={15} r={6.5} fill="currentColor" />
      <path fill="#fff" d="m12 11.5 1.1 2.2 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3z" />
    </svg>
  );
}

function SeriesCard({ series }: { series: number[] }) {
  const maxWpm = Math.max(10, ...series);
  return (
    <Card>
      <CardTitle className="text-sm">10秒ごとの WPM</CardTitle>
      {series.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">5秒以上プレイすると表示されます。</p>
      ) : (
        <ol className="mt-3 space-y-1.5">
          {series.map((w, i) => (
            <li key={i} className="flex items-center gap-2 text-xs">
              <span className="w-16 shrink-0 text-slate-500 tabular-nums">
                {i * 10}〜{i * 10 + 10}秒
              </span>
              <span className="h-3 rounded-sm bg-brand" style={{ width: `${(w / maxWpm) * 100}%` }} />
              <span className="font-mono text-slate-700 tabular-nums">{w}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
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

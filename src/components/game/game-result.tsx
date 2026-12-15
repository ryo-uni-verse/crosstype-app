"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useLiveXp } from "@/stores/live-xp-store";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { AnswerText } from "./kind-parts";
import { PENDING_SAVED_EVENT, sendPlay, type PendingSavedDetail } from "./pending-saves-sync";
import { getSoundEffects } from "@/lib/audio/sfx";
import { effectiveWpm } from "@/lib/game/effective";
import { levelProgress } from "@/lib/game/level";
import { MODE_INFO } from "@/lib/game/modes";
import { buildPayload, isSavable, type SubmitResult } from "@/lib/game/payload";
import { needsReview, summarizeTerms, TERM_STATUS_LABEL, type TermReview, type TermStatus } from "@/lib/game/review";
import { answerLabel } from "@/lib/game/question-kinds";
import { SRS_GRADUATED_STAGE, SRS_STAGE_LABEL, splitUnit } from "@/lib/game/srs";
import type { EndReason, GameResult as Result, GameSession } from "@/lib/game/session";
import type { SubjectCode } from "@/lib/subjects";

type SaveState =
  | { status: "saving" }
  | { status: "saved"; result: SubmitResult }
  | { status: "error"; message: string }
  /** 通信の失敗でまだ保存できていない。ブラウザに置いておき、通信が戻ったら自動で保存する */
  | { status: "pending"; message: string }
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

  const token = useRef<string | null>(null);

  const onSaved = useCallback((saved: SubmitResult) => {
    setSave({ status: "saved", result: saved });
    // ヘッダーのレベル・XP の更新は sendPlay が行う（ページ全体の描き直しはしない）
    const sfx = getSoundEffects();
    if (saved.level_up) {
      setShowLevelUp(true);
      sfx.play("levelUp");
    } else if (saved.achievements.length > 0) {
      sfx.play("achievement");
    }
  }, []);

  const runSave = useCallback(async () => {
    if (!result) return;
    setSave({ status: "saving" });
    const issued = await playToken;
    if (!issued) {
      setSave({ status: "error", message: "プレイの開始をサーバーに記録できなかったため、保存できません。通信状態を確認してください。" });
      return;
    }
    token.current = issued;
    const payload = buildPayload(result, {
      mode: session.settings.mode,
      format: session.settings.format,
      subject,
      questionSetId,
      playToken: issued,
    });
    const res = await sendPlay(issued, payload, useLiveXp.getState().userId);
    if (res === "busy") return; // 自動の送り直しが送信中。結果はイベントで届く
    if (res.ok) {
      onSaved(res.result);
    } else if (res.retryable) {
      setSave({ status: "pending", message: res.message });
    } else {
      setSave({ status: "error", message: res.message });
    }
  }, [result, session, subject, questionSetId, playToken, onSaved]);

  // 保存待ちの記録が、通信の回復後に自動で保存できたら表示を切り替える
  useEffect(() => {
    const listener = (e: Event) => {
      const detail = (e as CustomEvent<PendingSavedDetail>).detail;
      if (detail.token === token.current) onSaved(detail.result);
    };
    window.addEventListener(PENDING_SAVED_EVENT, listener);
    return () => window.removeEventListener(PENDING_SAVED_EVENT, listener);
  }, [onSaved]);

  useEffect(() => {
    // 開発時の StrictMode で effect が 2 回走っても、保存は 1 回だけにする
    if (started.current || !result || !isSavable(result)) return;
    started.current = true;
    void runSave();
  }, [result, runSave]);

  if (!result) return null;
  const terms = summarizeTerms(result.questionAttempts, session.questions, session.settings.format);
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
        <ResultSummary result={result} terms={terms} save={save} />
        {mode === "review" ? (
          <ReviewDayPanel save={save} />
        ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={onRetry}>もう一度（スペースキー）</Button>
          {onChangeMode && (
            <Button variant="secondary" onClick={onChangeMode}>
              モード・設定を変える
            </Button>
          )}
        </div>
        )}
      </Card>

      <SavePanel save={save} onRetry={runSave} />

      <TermReviewCard terms={terms} srs={save.status === "saved" ? save.result.srs : null} />

      <Card>
        <CardTitle className="text-sm">くわしい成績</CardTitle>
        <StatsGrid result={result} quiz={session.settings.format === "quiz"} saved={save.status === "saved" ? save.result : null} />
      </Card>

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
  if (mode === "endless" || mode === "weakness" || mode === "review") return null;
  return (
    <p className="text-sm text-slate-600">
      スコア <span className="font-mono text-3xl font-black text-slate-900">{result.score.toLocaleString("ja-JP")}</span>
    </p>
  );
}

/** 結果の要点（成績・つまずいた用語・次の復習）。くわしい分析はその下に並べる */
function ResultSummary({ result, terms, save }: { result: Result; terms: TermReview[]; save: SaveState }) {
  const eff = save.status === "saved" ? save.result.effective_wpm : effectiveWpm(result.metrics.wpm, result.metrics.accuracy);
  const missed = terms.filter(needsReview);
  const next = nextReview(save);
  return (
    <dl className="mt-4 grid gap-3 sm:grid-cols-3" data-testid="result-summary">
      <div className="rounded-lg bg-slate-50 px-3 py-2">
        <dt className="text-xs text-slate-500">成績</dt>
        <dd className="text-sm text-slate-700">
          実効WPM <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">{eff.toFixed(1)}</span>
          <span className="ml-2">正確率 {result.metrics.accuracy.toFixed(1)}%</span>
        </dd>
      </div>
      <div className={cn("rounded-lg px-3 py-2", missed.length > 0 ? "bg-amber-50" : "bg-emerald-50")}>
        <dt className="text-xs text-slate-500">つまずいた用語</dt>
        <dd className="text-sm text-slate-700" data-testid="summary-missed">
          {missed.length === 0 ? (
            <span className="font-semibold text-success">なし</span>
          ) : (
            <>
              <span className="font-mono text-xl font-bold text-amber-800 tabular-nums">{missed.length}</span> 語
              <span className="ml-2 line-clamp-1 text-xs text-slate-600">
                {missed
                  .slice(0, 4)
                  .map((t) => answerLabel(t.question).split("\n")[0])
                  .join("・")}
                {missed.length > 4 && " ほか"}
              </span>
            </>
          )}
        </dd>
      </div>
      <div className="rounded-lg bg-slate-50 px-3 py-2">
        <dt className="text-xs text-slate-500">次の復習</dt>
        <dd className="text-sm text-slate-700" data-testid="summary-next-review">
          {next}
        </dd>
      </div>
    </dl>
  );
}

function nextReview(save: SaveState): string {
  if (save.status === "saving") return "記録を保存しています…";
  if (save.status !== "saved") return "—";
  const due = save.result.srs.map((s) => s.due_in).filter((d): d is number => d !== null);
  if (due.length === 0) return "今回の用語は復習の対象ではありません";
  const first = Math.max(0, Math.min(...due));
  const count = due.filter((d) => Math.max(0, d) === first).length;
  const when = first === 0 ? "今日" : first === 1 ? "明日" : `${first}日後`;
  return `${when}・${count}語`;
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
  if (save.status === "pending") {
    return (
      <div data-testid="save-pending">
        <Alert tone="info" title="保存待ち（通信が戻ると自動で保存します）">
          <p>
            記録はこのブラウザに一時的に置いてあります。通信が戻ると自動で保存します（3 時間以内）。
            このブラウザを閉じたり、ほかの人がログインしたりする前に、通信を確認してください。
          </p>
          <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
            いま保存する
          </Button>
        </Alert>
      </div>
    );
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

const STATUS_CLASS: Record<TermStatus, string> = {
  first_try: "bg-emerald-50 text-success",
  with_help: "bg-amber-50 text-amber-700",
  unfinished: "bg-red-50 text-danger",
  typed: "bg-slate-100 text-slate-600",
};

/** 今回出題された用語の意味・解説の振り返り（間隔反復の更新結果も表示する） */
function TermReviewCard({ terms, srs }: { terms: TermReview[]; srs: SubmitResult["srs"] | null }) {
  const [onlyMissed, setOnlyMissed] = useState(false);
  if (terms.length === 0) return null;
  const missed = terms.filter(needsReview);
  const visible = onlyMissed ? missed : terms;
  const srsById = new Map((srs ?? []).map((s) => [s.question_id, s]));

  return (
    <Card data-testid="term-review">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <CardTitle>今回の用語の振り返り（{terms.length}語）</CardTitle>
        {missed.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={onlyMissed} onChange={(e) => setOnlyMissed(e.target.checked)} />
            つまずいた用語だけ（{missed.length}語）
          </label>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-600">
        意味と解説を読み直して覚え直しましょう。つまずいた用語は「今日の復習」で翌日にもう一度出題されます。
      </p>
      <ul className="mt-4 divide-y divide-slate-100">
        {visible.map((t) => {
          const q = t.question;
          const unit = splitUnit(q.unit);
          const s = srsById.get(q.id);
          return (
            <li key={q.id} className="py-3" data-testid="term-review-item">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className={cn("rounded px-2 py-0.5 text-xs font-bold", STATUS_CLASS[t.status])}>
                  {TERM_STATUS_LABEL[t.status]}
                </span>
                <span className="font-bold text-slate-900">
                  {q.displayText.includes("\n") ? (
                    <code className="font-mono text-sm">{q.displayText.split("\n")[0]} …</code>
                  ) : (
                    <AnswerText layout={q.layout} text={answerLabel(q)} />
                  )}
                </span>
                {q.inputType === "romaji" && q.readingKana && q.readingKana !== q.displayText && q.layout?.type !== "year" && (
                  <span className="text-sm text-slate-500">（{q.readingKana}）</span>
                )}
                {unit && (
                  <span className="text-xs text-slate-500">
                    {unit.course ? `${unit.course} › ` : ""}
                    {unit.name}
                  </span>
                )}
                {s && <SrsBadge stage={s.stage} previous={s.previous_stage} dueIn={s.due_in} />}
              </div>
              {(q.promptHint || q.explanation) && (
                <div className="mt-1.5 space-y-0.5 text-sm">
                  {q.promptHint && <p className="text-slate-800">{q.promptHint}</p>}
                  {q.explanation && <p className="text-slate-600">{q.explanation}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/**
 * 今日の復習の結果: 1 日の上限まで答えたか、今日の分が残っていなければ「今日の復習クリア」。
 * 同じ問題のやり直しや「もう少しやる」は出さない。続きはサーバーが選んだ次の問題で行う
 */
function ReviewDayPanel({ save }: { save: SaveState }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  if (save.status === "saving") return null;
  // 保存できなかったときも、続き（サーバーが選ぶ次の問題）には進める
  const review = save.status === "saved" ? save.result.review : null;
  const graduated = save.status === "saved" ? save.result.srs.filter((s) => s.graduated).length : 0;

  if (review?.cleared) {
    return (
      <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3" data-testid="review-cleared" role="status">
        <p className="text-lg font-black text-success">今日の復習クリア！</p>
        <p className="mt-1 text-sm text-slate-700">
          今日は {review.answered} 問に取り組みました。
          {graduated > 0 && `${graduated} 語が卒業しました。`}
          続きはまた明日。忘れかけた頃に出題します。
        </p>
        <Link href="/home" className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
          ホームへ戻る
        </Link>
      </div>
    );
  }
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3" data-testid="review-continue">
      <Button disabled={pending} onClick={() => startTransition(() => router.refresh())}>
        {pending ? "読み込み中…" : "続きの復習へ"}
      </Button>
      {review && (
        <p className="text-sm text-slate-600">
          今日はあと {review.remaining} 問（{review.limit} 問まで）
        </p>
      )}
      {graduated > 0 && <p className="text-sm font-semibold text-success">{graduated} 語が卒業しました。</p>}
    </div>
  );
}

function SrsBadge({ stage, previous, dueIn }: { stage: number; previous: number; dueIn: number | null }) {
  const when = dueIn === null ? "" : dueIn <= 0 ? "今日" : dueIn === 1 ? "明日" : `${dueIn}日後`;
  const up = stage > previous;
  return (
    <span className="ml-auto text-xs text-slate-500" data-testid="srs-badge">
      <span className={cn("font-semibold", stage === SRS_GRADUATED_STAGE ? "text-success" : up ? "text-brand" : "text-slate-700")}>
        {stage === SRS_GRADUATED_STAGE && up
          ? "卒業しました（定着済み）"
          : `${SRS_STAGE_LABEL[stage] ?? `段階 ${stage}`}${up && previous > 0 ? " ↑" : ""}`}
      </span>
      {when && `・次の復習 ${when}`}
    </span>
  );
}

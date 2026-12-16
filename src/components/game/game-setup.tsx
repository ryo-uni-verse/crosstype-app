"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import {
  defaultSettings,
  FORMAT_INFO,
  GAME_MODES,
  isDedicatedMode,
  LIVES_OPTIONS,
  MODE_INFO,
  RPG_DIFFICULTIES,
  TIME_LIMIT_OPTIONS,
  type GameMode,
  type GameSettings,
  type PlayFormat,
} from "@/lib/game/modes";
import { difficultyLabel } from "@/lib/game/rpg";
import { ModeIcon } from "./mode-icon";

/** 出題数の選択肢（5・10・20 のうち出題数未満のもの＋全問。範囲から選んだ問題なら「選んだ○問」） */
function questionLimitOptions(total: number, poolTotal?: number): Array<[number, string]> {
  const options = [5, 10, 20].filter((n) => n < total).map((n): [number, string] => [n, `${n}問`]);
  const all = poolTotal !== undefined && poolTotal > total ? `選んだ${total}問` : `全問（${total}問）`;
  return [...options, [total, all]];
}

/** プレイ前の設定（モード・形式・モード固有の条件） */
export function GameSetup({
  settings,
  onChange,
  onStart,
  totalQuestions,
  poolTotal,
  quizUnavailableReason,
  lockedMode,
}: {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
  onStart: () => void;
  totalQuestions: number;
  /** 範囲の問題の総数（totalQuestions はそこから選んだ数） */
  poolTotal?: number;
  /** クイズ形式が使えない理由（使えるなら null） */
  quizUnavailableReason: string | null;
  /** モードを固定する（苦手克服の画面） */
  lockedMode?: GameMode;
}) {
  const modes = GAME_MODES.filter((m) => !isDedicatedMode(m));
  const info = MODE_INFO[settings.mode];

  return (
    <div className="space-y-4">
      {!lockedMode && (
        <fieldset>
          <legend className="sr-only">モード</legend>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {modes.map((mode) => {
              const active = settings.mode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange(defaultSettings(mode, totalQuestions, settings.format))}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border-2 bg-white p-4 text-left transition-colors",
                    active ? "border-brand bg-brand-soft" : "border-slate-200 hover:border-slate-300",
                  )}
                >
                  <ModeIcon mode={mode} className={cn("mt-0.5 size-6 shrink-0", active ? "text-brand" : "text-slate-400")} />
                  <span>
                    <span className="block font-bold text-slate-900">{MODE_INFO[mode].name}</span>
                    <span className="mt-0.5 block text-xs text-slate-600">{MODE_INFO[mode].tagline}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <ModeIcon mode={settings.mode} className="size-5 text-brand" />
            {info.name}
          </h2>
          <p className="text-xs text-slate-500">
            XP 係数 ×{info.xpRate.toFixed(1)}・重視する指標: {info.focus}
          </p>
        </div>
        <p className="mt-2 text-sm text-slate-600">{info.description}</p>

        <div className="mt-5 space-y-4">
          {settings.mode === "review" ? (
            <OptionRow label="出題形式">
              <span className="text-sm text-slate-700">
                {FORMAT_INFO.quiz.name}（思い出せたかで復習の間隔を決めるため、クイズ形式で出題します）
              </span>
            </OptionRow>
          ) : (
            <>
              <OptionRow label="出題形式">
                {(Object.keys(FORMAT_INFO) as PlayFormat[]).map((format) => (
                  <Choice
                    key={format}
                    active={settings.format === format}
                    disabled={format === "quiz" && quizUnavailableReason !== null}
                    onClick={() => onChange({ ...settings, format })}
                  >
                    {FORMAT_INFO[format].name}
                  </Choice>
                ))}
              </OptionRow>
              <p className="-mt-2 text-xs text-slate-500 sm:pl-24">
                {settings.format === "quiz" || quizUnavailableReason === null
                  ? FORMAT_INFO[settings.format].description
                  : `${FORMAT_INFO.learning.description}（クイズ形式: ${quizUnavailableReason}）`}
              </p>
            </>
          )}

          {settings.mode === "score_attack" && (
            <OptionRow label="制限時間">
              {TIME_LIMIT_OPTIONS.map((sec) => (
                <Choice key={sec} active={settings.timeLimitSec === sec} onClick={() => onChange({ ...settings, timeLimitSec: sec })}>
                  {sec}秒
                </Choice>
              ))}
            </OptionRow>
          )}

          {settings.mode === "precision" && (
            <>
              <OptionRow label="ライフ">
                {LIVES_OPTIONS.map((lives) => (
                  <Choice key={lives} active={settings.lives === lives} onClick={() => onChange({ ...settings, lives })}>
                    {lives === 1 ? "1（1ミスで終了）" : `${lives}`}
                  </Choice>
                ))}
              </OptionRow>
              <OptionRow label="問題数">
                {questionLimitOptions(totalQuestions, poolTotal).map(([value, label]) => (
                  <Choice
                    key={value}
                    active={settings.questionLimit === value}
                    onClick={() => onChange({ ...settings, questionLimit: value })}
                  >
                    {label}
                  </Choice>
                ))}
              </OptionRow>
            </>
          )}

          {settings.mode === "rpg_battle" && (
            <OptionRow label="強さ">
              {RPG_DIFFICULTIES.map((d) => (
                <Choice key={d} active={settings.rpgDifficulty === d} onClick={() => onChange({ ...settings, rpgDifficulty: d })}>
                  {difficultyLabel(d)}
                </Choice>
              ))}
            </OptionRow>
          )}
        </div>

        <div className="mt-6 flex flex-col items-center gap-3">
          <Button size="lg" onClick={onStart}>
            スタート（スペースキー）
          </Button>
          <p className="text-xs text-slate-500">
            日本語入力（IME）をオフにしてから始めてください。Esc キーでいつでも終了できます
            {settings.format === "quiz" && "。Enter キーでヒントを表示します"}。
          </p>
        </div>
      </Card>
    </div>
  );
}

function OptionRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <span className="w-24 shrink-0 text-sm font-semibold text-slate-700">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Choice({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-md px-3 py-1 text-sm",
        active
          ? "bg-brand font-semibold text-white"
          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40",
      )}
    >
      {children}
    </button>
  );
}

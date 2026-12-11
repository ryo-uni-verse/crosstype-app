"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import { cn } from "@/components/ui/cn";
import { prefersReducedMotion } from "@/lib/a11y/display";
import { PLAYER_MAX_HP } from "@/lib/game/rpg";
import type { GameSession } from "@/lib/game/session";
import type { SubjectCode } from "@/lib/subjects";
import { MonsterArt } from "./monster-art";

/** RPG バトルの画面（モンスター・HP・攻撃の演出） */
export function RpgArena({ session, subject }: { session: GameSession; subject: SubjectCode | null }) {
  const rpg = useStore(session.store, (s) => s.rpg);
  const monsterRef = useRef<HTMLDivElement>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const charge = useMonsterCharge(session);

  // 攻撃が当たったらモンスターを揺らす
  const hitTick = rpg?.lastHit?.tick ?? 0;
  const critical = rpg?.lastHit?.critical ?? false;
  useEffect(() => {
    // 動きを減らす設定では揺らさない（HP バーと数値で伝わる）
    if (hitTick === 0 || !monsterRef.current || prefersReducedMotion()) return;
    monsterRef.current.animate(
      critical
        ? [{ transform: "scale(1)" }, { transform: "scale(0.9) rotate(-6deg)", filter: "brightness(1.6)" }, { transform: "scale(1)" }]
        : [{ transform: "translateX(0)" }, { transform: "translateX(5px)" }, { transform: "translateX(0)" }],
      { duration: critical ? 260 : 120 },
    );
  }, [hitTick, critical]);

  // 被ダメージで画面を赤く点滅
  const hurtTick = rpg?.lastHurt?.tick ?? 0;
  useEffect(() => {
    if (hurtTick === 0 || !arenaRef.current) return;
    // 点滅は動きを減らす設定では短く 1 回だけ（色の変化で被ダメージを伝える）
    arenaRef.current.animate(
      [{ boxShadow: "inset 0 0 0 0 rgba(220,38,38,0)" }, { boxShadow: "inset 0 0 0 6px rgba(220,38,38,0.6)" }, { boxShadow: "inset 0 0 0 0 rgba(220,38,38,0)" }],
      { duration: prefersReducedMotion() ? 160 : 320 },
    );
  }, [hurtTick]);

  if (!rpg) return null;
  const { monster } = rpg;
  const monsterRatio = rpg.monsterHp / monster.maxHp;
  const playerRatio = rpg.playerHp / PLAYER_MAX_HP;

  return (
    <div ref={arenaRef} className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-4 sm:p-5">
      <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
        {/* モンスター */}
        <div className="order-1 sm:order-3">
          <p className="text-xs text-slate-500">{monster.title}</p>
          <p className="font-bold text-slate-900">{monster.name}</p>
          <HpBar ratio={monsterRatio} tone="monster" label={`モンスターの HP ${rpg.monsterHp} / ${monster.maxHp}`} />
          <p className="mt-1 text-right font-mono text-xs text-slate-500 tabular-nums">
            {rpg.monsterHp} / {monster.maxHp}
          </p>
          <div className="mt-2">
            <p className="text-[11px] text-slate-500">次の攻撃まで</p>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-amber-500" style={{ width: `${charge * 100}%` }} />
            </div>
          </div>
        </div>

        <div className="relative order-2 mx-auto">
          <div ref={monsterRef} className={cn("transition-opacity", rpg.monsterHp === 0 && "opacity-30")}>
            <MonsterArt subject={subject} className="size-32 sm:size-36" />
          </div>
          {rpg.lastHit && (
            <span
              key={`hit-${rpg.lastHit.tick}`}
              className={cn(
                "pointer-events-none absolute -top-1 right-0 animate-float-up font-mono font-black",
                rpg.lastHit.critical ? "text-2xl text-amber-500" : "text-lg text-slate-700",
              )}
            >
              {rpg.lastHit.critical ? `CRITICAL ${rpg.lastHit.damage}` : rpg.lastHit.damage}
            </span>
          )}
        </div>

        {/* プレイヤー */}
        <div className="order-3 sm:order-1">
          <p className="text-xs text-slate-500">あなた</p>
          <p className="font-bold text-slate-900">
            攻撃力 <span className="font-mono text-brand">×{rpg.power.toFixed(1)}</span>
          </p>
          <HpBar ratio={playerRatio} tone="player" label={`あなたの HP ${rpg.playerHp} / ${PLAYER_MAX_HP}`} />
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
            {rpg.playerHp} / {PLAYER_MAX_HP}
            {rpg.lastHurt && (
              <span key={`hurt-${rpg.lastHurt.tick}`} className="ml-2 inline-block animate-float-up font-bold text-danger">
                -{rpg.lastHurt.damage}
              </span>
            )}
          </p>
          <p className="mt-2 text-[11px] text-slate-500">速く打つほど攻撃力アップ・10 コンボごとにクリティカル</p>
        </div>
      </div>
    </div>
  );
}

function HpBar({ ratio, tone, label }: { ratio: number; tone: "monster" | "player"; label: string }) {
  const color =
    tone === "monster" ? "bg-rose-500" : ratio > 0.5 ? "bg-emerald-500" : ratio > 0.25 ? "bg-amber-500" : "bg-red-600";
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      className="mt-1 h-3 overflow-hidden rounded-full bg-slate-200"
    >
      <div className={cn("h-full rounded-full transition-[width] duration-200", color)} style={{ width: `${ratio * 100}%` }} />
    </div>
  );
}

/** モンスターの攻撃ゲージ（0〜1）を 0.1 秒ごとに読む */
function useMonsterCharge(session: GameSession): number {
  const [charge, setCharge] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setCharge(session.monsterCharge(performance.now())), 100);
    return () => window.clearInterval(id);
  }, [session]);
  return charge;
}

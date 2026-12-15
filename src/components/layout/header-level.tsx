"use client";

import { useEffect } from "react";
import { levelProgress } from "@/lib/game/level";
import { currentXp, useLiveXp } from "@/stores/live-xp-store";

/** ヘッダーのレベルと XP バー。プレイを保存したら、サーバーへ問い合わせずにその場で更新する */
export function HeaderLevel({ userId, xp }: { userId: string; xp: number }) {
  const bind = useLiveXp((s) => s.bind);
  const liveUser = useLiveXp((s) => s.userId);
  const liveXp = useLiveXp((s) => s.xp);
  useEffect(() => bind(userId), [bind, userId]);
  const progress = levelProgress(currentXp(xp, { userId: liveUser, xp: liveXp }, userId));
  return (
    <>
      <span className="font-mono text-xs font-bold text-brand" data-testid="header-level">Lv.{progress.level}</span>
      <div
        className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-label="次のレベルまでの経験値"
        aria-valuemin={0}
        aria-valuemax={progress.required}
        aria-valuenow={progress.current}
      >
        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(progress.ratio * 100)}%` }} />
      </div>
    </>
  );
}

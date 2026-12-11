import type { GameMode } from "@/lib/game/modes";

const PATHS: Record<GameMode, string> = {
  // ストップウォッチ
  score_attack: "M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 10v4l2.5 2M10 2h4M12 2v4",
  // 的
  precision: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 12h.01",
  // 剣
  rpg_battle: "M14.5 3H21v6.5L10 20.5 3.5 14zM6 13l5 5M4 20l3-3M17 7l-5 5",
  // 無限
  endless: "M7 15a3 3 0 1 1 0-6c3 0 7 6 10 6a3 3 0 1 0 0-6c-3 0-7 6-10 6",
  // 上昇グラフ
  weakness: "M3 20h18M5 16l5-5 3 3 6-7M15 7h4v4",
  // 回転矢印（くり返し復習）
  review: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7M12 8v4l2.5 1.5",
};

export function ModeIcon({ mode, className }: { mode: GameMode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d={PATHS[mode]} />
    </svg>
  );
}

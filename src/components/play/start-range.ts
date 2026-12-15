"use client";

import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";
import { rangeHref } from "@/lib/game/curriculum-progress";

/** 「前回の範囲」の記録を裏で送る（画面の移動を待たせない。移動してページが変わっても送り切る） */
export function recordRangeInBackground(unitIds: string[]) {
  void fetch("/play/range/record", {
    method: "POST",
    keepalive: true,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ units: unitIds }),
  }).catch(() => undefined);
}

/**
 * 範囲の練習を始める: すぐに練習画面へ移り、範囲の記録は裏で送る。
 * prefetch は、押しそうなとき（ボタンに触れた・選び終えた）に練習画面の中身（問題データ）まで先に読んでおく。
 */
export function useStartRange() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const start = useCallback(
    (unitIds: string[]) => {
      if (unitIds.length === 0) return;
      recordRangeInBackground(unitIds);
      startTransition(() => router.push(rangeHref(unitIds)));
    },
    [router],
  );
  const prefetch = useCallback(
    (unitIds: string[]) => {
      if (unitIds.length > 0) router.prefetch(rangeHref(unitIds), { kind: "full" });
    },
    [router],
  );
  return { start, prefetch, pending };
}

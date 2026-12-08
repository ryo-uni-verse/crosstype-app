"use client";

import { useEffect, useRef } from "react";

/**
 * window の keydown を capture 段階で受け取る（フォーカス位置に関係なく打鍵を拾う）。
 * ハンドラは ref 経由で最新のものを呼ぶので、毎レンダーでリスナーを付け替えない。
 */
export function useKeyCapture(handler: (e: KeyboardEvent) => void, enabled = true): void {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });

  useEffect(() => {
    if (!enabled) return;
    const listener = (e: KeyboardEvent) => ref.current(e);
    window.addEventListener("keydown", listener, { capture: true });
    return () => window.removeEventListener("keydown", listener, { capture: true });
  }, [enabled]);
}

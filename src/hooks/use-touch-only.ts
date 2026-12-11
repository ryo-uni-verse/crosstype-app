"use client";

import { useEffect, useState } from "react";

/**
 * 外付けキーボードがない（と思われる）タッチ端末か。
 * 指での操作だけの端末（pointer: coarse かつ精密なポインタがない）で、まだキー入力がないときに true。
 * iPad に外付けキーボードをつないでいても判定できないので、キーを 1 回押したら false にする。
 */
export function useTouchOnly(): boolean {
  const [touchOnly, setTouchOnly] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const coarse = window.matchMedia("(pointer: coarse)");
    const fine = window.matchMedia("(any-pointer: fine)");
    let typed = false;
    const update = () => setTouchOnly(!typed && coarse.matches && !fine.matches);
    const onKey = (e: KeyboardEvent) => {
      // 画面上のソフトキーボードは keydown の key が "Unidentified" になることがある
      if (e.key === "Unidentified" || e.isComposing) return;
      typed = true;
      update();
    };
    update();
    coarse.addEventListener("change", update);
    fine.addEventListener("change", update);
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      coarse.removeEventListener("change", update);
      fine.removeEventListener("change", update);
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  return touchOnly;
}

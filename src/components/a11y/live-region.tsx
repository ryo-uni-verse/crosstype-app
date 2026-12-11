"use client";

import { useCallback, useRef, useState } from "react";

/**
 * スクリーンリーダー向けのライブリージョン。同じ文を続けて読ませるため、
 * 2 つの要素を交互に使う（片方を空にしてからもう片方に入れる）。
 */
export function useLiveRegion(politeness: "polite" | "assertive" = "polite") {
  const [slots, setSlots] = useState<[string, string]>(["", ""]);
  const turn = useRef(0);
  const announce = useCallback((message: string) => {
    if (!message) return;
    turn.current = 1 - turn.current;
    setSlots(turn.current === 0 ? [message, ""] : ["", message]);
  }, []);
  const region = (
    <div className="sr-only">
      {slots.map((text, i) => (
        <div key={i} role={politeness === "assertive" ? "alert" : "status"} aria-live={politeness} aria-atomic="true">
          {text}
        </div>
      ))}
    </div>
  );
  return { announce, region };
}

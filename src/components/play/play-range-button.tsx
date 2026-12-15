"use client";

import type { ComponentProps } from "react";
import { useStartRange } from "./start-range";

/** 保存した範囲・前回の範囲で練習を始めるボタン（すぐに移動し、記録は裏で送る。触れたら先読み） */
export function PlayRangeButton({ unitIds, ...props }: { unitIds: string[] } & Omit<ComponentProps<"button">, "onClick" | "type">) {
  const { start, prefetch, pending } = useStartRange();
  return (
    <button
      type="button"
      {...props}
      aria-busy={pending || undefined}
      onClick={() => start(unitIds)}
      onPointerEnter={() => prefetch(unitIds)}
      onFocus={() => prefetch(unitIds)}
    />
  );
}

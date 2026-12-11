"use client";

import { memo } from "react";
import { cn } from "@/components/ui/cn";
import { describeKey, FINGER_NAMES, LAYOUTS, locateChar, type Finger, type KeyDef, type LayoutId } from "@/lib/keyboard/layout";

/** 指ごとの色（左右対称。ホームポジションの色分け） */
export const FINGER_STYLES: Record<Finger, { key: string; dot: string }> = {
  L5: { key: "bg-rose-50 border-rose-200", dot: "bg-rose-400" },
  R5: { key: "bg-rose-50 border-rose-200", dot: "bg-rose-400" },
  L4: { key: "bg-amber-50 border-amber-200", dot: "bg-amber-400" },
  R4: { key: "bg-amber-50 border-amber-200", dot: "bg-amber-400" },
  L3: { key: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-400" },
  R3: { key: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-400" },
  L2: { key: "bg-sky-50 border-sky-200", dot: "bg-sky-400" },
  R2: { key: "bg-sky-50 border-sky-200", dot: "bg-sky-400" },
  thumb: { key: "bg-slate-50 border-slate-200", dot: "bg-slate-400" },
};

type Props = {
  layout: LayoutId;
  nextKey: string | null;
  showFingers: boolean;
};

/**
 * 仮想キーボードガイド。次に打つキーと Shift を強調し、推奨する指を表示する。
 * nextKey が変わったときだけ再描画される（memo）。
 */
export const VirtualKeyboard = memo(function VirtualKeyboard({ layout, nextKey, showFingers }: Props) {
  const target = nextKey ? locateChar(layout, nextKey) : null;
  const rows = LAYOUTS[layout].rows;

  return (
    <div className="select-none" aria-hidden>
      <div className="mx-auto flex max-w-3xl flex-col gap-1">
        {rows.map((row, i) => (
          <div key={i} className="flex gap-1">
            {row.length === 1 && <div style={{ flexGrow: 4.375, flexBasis: 0 }} />}
            {row.map((key) => (
              <KeyCap
                key={key.id}
                def={key}
                isNext={target?.key.id === key.id}
                isShift={!!target?.shift && target.shiftKeyId === key.id}
                showFingers={showFingers}
              />
            ))}
            {row.length === 1 && <div style={{ flexGrow: 4.375, flexBasis: 0 }} />}
          </div>
        ))}
      </div>
      <FingerHint nextKey={nextKey} layout={layout} />
    </div>
  );
});

function KeyCap({
  def,
  isNext,
  isShift,
  showFingers,
}: {
  def: KeyDef;
  isNext: boolean;
  isShift: boolean;
  showFingers: boolean;
}) {
  const isSpacer = def.id === "EnterSpacer";
  return (
    <div
      style={{ flexGrow: def.width, flexBasis: 0 }}
      className={cn(
        "relative flex h-9 min-w-0 flex-col items-center justify-center rounded-md border text-[11px] leading-none sm:h-11 sm:text-sm",
        isSpacer && "invisible",
        isNext
          ? "z-10 scale-105 border-brand-strong bg-brand font-bold text-white shadow-md"
          : isShift
            ? "border-brand bg-brand-soft font-bold text-brand"
            : showFingers
              ? cn(FINGER_STYLES[def.finger].key, "text-slate-700")
              : "border-slate-200 bg-white text-slate-600",
      )}
    >
      {def.shiftLabel && (
        <span className={cn("text-[9px] sm:text-[10px]", isNext ? "text-white/80" : "text-slate-500")}>
          {def.shiftLabel}
        </span>
      )}
      <span className="truncate font-mono">{def.label}</span>
      {def.bump && (
        <span className={cn("absolute bottom-1 h-0.5 w-3 rounded", isNext ? "bg-white" : "bg-slate-400")} />
      )}
    </div>
  );
}

function FingerHint({ nextKey, layout }: { nextKey: string | null; layout: LayoutId }) {
  const loc = nextKey ? locateChar(layout, nextKey) : null;
  return (
    <p className="mt-3 flex h-6 items-center justify-center gap-2 text-sm text-slate-600">
      {loc && nextKey ? (
        <>
          <span className={cn("size-2.5 rounded-full", FINGER_STYLES[loc.key.finger].dot)} />
          次のキー
          <kbd className="rounded border border-slate-300 bg-white px-1.5 font-mono text-slate-900">
            {describeKey(nextKey)}
          </kbd>
          {loc.shift && <span className="text-brand">＋ Shift</span>}
          <span className="font-semibold text-slate-800">{FINGER_NAMES[loc.key.finger]}</span>
        </>
      ) : null}
    </p>
  );
}

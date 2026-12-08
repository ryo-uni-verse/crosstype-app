"use client";

import { cn } from "@/components/ui/cn";

/** 小さな切り替えボタン（ラジオグループ） */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-semibold",
            value === o.value ? "bg-white text-brand-strong shadow-sm" : "text-slate-600 hover:text-slate-900",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function StatTile({
  label,
  value,
  sub,
  tone,
  testId,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "up" | "down";
  testId?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2" data-testid={testId}>
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p
        className={cn(
          "font-mono text-xl font-bold tabular-nums",
          tone === "up" ? "text-success" : tone === "down" ? "text-danger" : "text-slate-900",
        )}
      >
        {value}
      </p>
      {sub && <p className="text-[11px] text-slate-500">{sub}</p>}
    </div>
  );
}

/** 上昇率の表示（+12.3% / −4.0% / —）。矢印つきで色だけに頼らない */
export function formatRate(rate: number | null): { text: string; tone?: "up" | "down" } {
  if (rate === null) return { text: "—" };
  if (rate > 0) return { text: `▲ +${rate.toFixed(1)}%`, tone: "up" };
  if (rate < 0) return { text: `▼ ${rate.toFixed(1)}%`, tone: "down" };
  return { text: "± 0.0%" };
}

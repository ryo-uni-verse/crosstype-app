"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/components/ui/cn";
import {
  CALENDAR_WEEKS,
  dayLabel,
  KEY_LEVEL_LABELS,
  keyLevel,
  monthLabels,
  type CalendarDay,
} from "@/lib/analytics/study-calendar";

/** 濃さ（0 打鍵は控えめなグレー、1〜4 は藤色〜藍色の 1 系統の濃淡。いちばん薄い藤色も白地に対して 2:1 以上） */
export const LEVEL_FILL = ["#e5e7eb", "#b9aee6", "#8c80d4", "#5b52b5", "#2f2c7e"] as const;
const WEEKDAY_ROWS = ["日", "月", "火", "水", "木", "金", "土"];

/**
 * 学習ヒートマップ（日々の積み重ね）。列 = 週（日曜はじまり）、行 = 曜日。
 * マスを押す・指でタップする・矢印キーで選ぶと、日付と打鍵数を下に出す。
 * サーバーからは最初の日と、日ごとの打鍵数の数値だけを受け取る（最大 112 個）。
 */
export function StudyCalendar({ start, keys }: { start: string; keys: number[] }) {
  const days: CalendarDay[] = keys.map((k, i) => {
    const d = new Date(`${start}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return { date: d.toISOString().slice(0, 10), keys: k };
  });
  const [selected, setSelected] = useState(days.length - 1);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const months = monthLabels(days);
  const current = days[selected];

  const move = (to: number) => {
    const next = Math.max(0, Math.min(days.length - 1, to));
    setSelected(next);
    refs.current[next]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const delta = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (delta !== undefined) {
      e.preventDefault();
      move(selected + delta);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      move(e.key === "Home" ? 0 : days.length - 1);
    }
  };

  const columns = { gridTemplateColumns: `repeat(${CALENDAR_WEEKS}, minmax(0, 1fr))` };
  return (
    <div className="max-w-xl">
      <div className="grid grid-cols-[1.5rem_1fr] gap-x-1.5">
        <span />
        <div className="grid text-[11px] text-slate-500" style={columns} aria-hidden>
          {months.map((m) => (
            <span key={m.column} style={{ gridColumnStart: m.column + 1 }} className="whitespace-nowrap">
              {m.label}
            </span>
          ))}
        </div>
        <div className="grid grid-rows-7 gap-[3px] text-[11px] leading-none text-slate-500" aria-hidden>
          {WEEKDAY_ROWS.map((w, i) => (
            <span key={w} className="flex items-center">
              {i % 2 === 1 ? w : ""}
            </span>
          ))}
        </div>
        <div
          role="group"
          aria-label="日ごとの打鍵数（矢印キーで日を選べます）"
          className="grid grid-flow-col grid-rows-7 gap-[3px]"
          style={columns}
          onKeyDown={onKeyDown}
          data-testid="study-calendar"
        >
          {days.map((d, i) => {
            const level = keyLevel(d.keys);
            return (
              <button
                key={d.date}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                tabIndex={i === selected ? 0 : -1}
                aria-label={`${dayLabel(d.date)} 打鍵数 ${d.keys.toLocaleString("ja-JP")}`}
                aria-pressed={i === selected}
                data-level={level}
                onClick={() => setSelected(i)}
                onMouseEnter={() => setSelected(i)}
                onFocus={() => setSelected(i)}
                className={cn(
                  "aspect-square w-full rounded-[3px] outline-offset-1 focus-visible:outline-2 focus-visible:outline-brand",
                  i === selected && "ring-2 ring-slate-900 ring-offset-1",
                )}
                style={{ background: LEVEL_FILL[level] }}
              />
            );
          })}
        </div>
      </div>

      <p className="mt-3 min-h-5 text-sm text-slate-700" aria-live="polite" data-testid="study-calendar-detail">
        {current && (
          <>
            <span className="font-semibold">{dayLabel(current.date)}</span>
            <span className="ml-2">
              打鍵数 <span className="font-mono font-bold tabular-nums">{current.keys.toLocaleString("ja-JP")}</span>
            </span>
          </>
        )}
      </p>

      <ul className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600" aria-label="凡例（打鍵数）">
        {KEY_LEVEL_LABELS.map((label, level) => (
          <li key={label} className="flex items-center gap-1">
            <span aria-hidden className="size-3 rounded-[3px]" style={{ background: LEVEL_FILL[level] }} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

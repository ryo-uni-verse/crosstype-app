"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { useSettings } from "@/stores/settings-store";

/** タイピング設定（端末ごとに保存）。よく使う項目だけを並べ、残りは「詳細設定」に畳む */
export function SettingsBar() {
  const s = useSettings();
  const prefs = s.romajiPrefs;

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
      <Toggle label="キーボード" checked={s.showKeyboard} onChange={(v) => s.update({ showKeyboard: v })} />
      <Toggle label="効果音" checked={s.soundOn} onChange={(v) => s.update({ soundOn: v })} />
      <Segment
        label="配列"
        value={s.layout}
        options={[
          ["jis", "JIS"],
          ["us", "US"],
        ]}
        onChange={(layout) => s.update({ layout })}
      />
      {/* よく変える 3 つ以外は「詳細設定」にまとめる */}
      <details className="group w-full sm:ml-auto sm:w-auto" data-testid="settings-more">
        <summary className="cursor-pointer text-slate-600 select-none hover:text-slate-900">詳細設定</summary>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-slate-100 pt-3 sm:max-w-xl">
          <Toggle label="運指の色" checked={s.showFingers} onChange={(v) => s.update({ showFingers: v })} />
          <Segment
            label="ん"
            value={prefs.nDisplay}
            options={[
              ["nn", "nn"],
              ["n", "n"],
            ]}
            onChange={(nDisplay) => s.setRomajiPrefs({ ...prefs, nDisplay })}
          />
          <Segment
            label="っ"
            value={prefs.sokuon}
            options={[
              ["double", "重ね打ち"],
              ["ltu", "ltu"],
              ["xtu", "xtu"],
            ]}
            onChange={(sokuon) => s.setRomajiPrefs({ ...prefs, sokuon })}
          />
          <Toggle label="自動インデント" checked={s.autoIndent} onChange={(v) => s.update({ autoIndent: v })} />
          <button
            type="button"
            onClick={s.resetRomajiPrefs}
            className="text-xs text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
            title="打ち方から学習したローマ字の表示（shi / si など）を初期状態に戻します"
          >
            ローマ字表示の学習をリセット
          </button>
          <Link href="/profile" className="text-xs text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline">
            文字の大きさ・読み上げの設定
          </Link>
        </div>
      </details>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-slate-700">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-brand" />
      {label}
    </label>
  );
}

function Segment<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: ReactNode;
  value: T;
  options: Array<[T, string]>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-2" role="radiogroup" aria-label={String(label)}>
      <span className="text-slate-500">{label}</span>
      <div className="flex overflow-hidden rounded-md border border-slate-300">
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onChange(v)}
            className={cn(
              "px-2 py-0.5 font-mono text-xs",
              value === v ? "bg-brand text-white" : "bg-white text-slate-600 hover:bg-slate-100",
            )}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

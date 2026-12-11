"use client";

import { useEffect } from "react";
import { cn } from "@/components/ui/cn";
import {
  FONT_SCALES,
  FONT_SCALE_LABEL,
  MOTION_LABEL,
  MOTION_PREFS,
  type FontScale,
  type MotionPref,
} from "@/lib/a11y/display";
import { useDisplay } from "@/stores/display-store";

/** 表示とアクセシビリティの設定（この端末のブラウザに保存） */
export function DisplaySettings() {
  const d = useDisplay();
  useEffect(() => {
    if (!useDisplay.persist.hasHydrated()) void useDisplay.persist.rehydrate();
  }, []);

  return (
    <div className="space-y-5 text-sm" data-testid="display-settings">
      <Choice<FontScale>
        name="font-scale"
        legend="文字の大きさ"
        value={d.fontScale}
        options={FONT_SCALES.map((v) => [v, FONT_SCALE_LABEL[v]])}
        onChange={(fontScale) => d.updateDisplay({ fontScale })}
      />
      <Choice<MotionPref>
        name="motion"
        legend="アニメーション"
        value={d.motion}
        options={MOTION_PREFS.map((v) => [v, MOTION_LABEL[v]])}
        onChange={(motion) => d.updateDisplay({ motion })}
        help="「減らす」にすると、ミスしたときの揺れ・ダメージ表示・登場の動きを止めます。"
      />
      <label className="flex cursor-pointer items-start gap-2 text-slate-700">
        <input
          type="checkbox"
          checked={d.announceKeys}
          onChange={(e) => d.updateDisplay({ announceKeys: e.target.checked })}
          className="mt-1 size-4 accent-brand"
        />
        <span>
          読み上げでミスと次に打つキーも伝える
          <span className="block text-xs text-slate-500">
            スクリーンリーダー（VoiceOver・ナレーターなど）を使う人向け。出題・答え合わせ・ヒントは常に読み上げます。評価テストでは次のキーは伝えません。
          </span>
        </span>
      </label>
      <p className="text-xs text-slate-500">この設定はこの端末のブラウザに保存されます。</p>
    </div>
  );
}

function Choice<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  help,
}: {
  name: string;
  legend: string;
  value: T;
  options: Array<[T, string]>;
  onChange: (v: T) => void;
  help?: string;
}) {
  return (
    <fieldset>
      <legend className="font-semibold text-slate-800">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label
            key={v}
            className={cn(
              "cursor-pointer rounded-md border px-3 py-1.5 has-focus-visible:outline-2 has-focus-visible:outline-brand",
              value === v ? "border-brand bg-brand-soft font-semibold text-brand" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
            )}
          >
            <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
      {help && <p className="mt-1 text-xs text-slate-500">{help}</p>}
    </fieldset>
  );
}

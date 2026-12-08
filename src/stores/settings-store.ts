"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LayoutId } from "@/lib/keyboard/layout";
import { DEFAULT_PREFS, type TypingPrefs } from "@/lib/typing/types";

export type TypingSettings = {
  /** 仮想キーボードガイドの表示（評価テストでは強制的に非表示） */
  showKeyboard: boolean;
  /** 運指（推奨する指）の色分け */
  showFingers: boolean;
  soundOn: boolean;
  volume: number;
  layout: LayoutId;
  /** コード入力で Enter 後のインデントを自動入力する */
  autoIndent: boolean;
  /** ローマ字表示の好み（打ち方から自動で学習。ん/っ は設定画面でも変更可） */
  romajiPrefs: TypingPrefs;
};

type SettingsActions = {
  update: (patch: Partial<TypingSettings>) => void;
  setRomajiPrefs: (prefs: TypingPrefs) => void;
  resetRomajiPrefs: () => void;
};

export const DEFAULT_SETTINGS: TypingSettings = {
  showKeyboard: true,
  showFingers: true,
  soundOn: true,
  volume: 0.6,
  layout: "jis",
  autoIndent: true,
  romajiPrefs: DEFAULT_PREFS,
};

/** 端末ごとの設定（localStorage に保存） */
export const useSettings = create<TypingSettings & SettingsActions>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (patch) => set(patch),
      setRomajiPrefs: (romajiPrefs) => set({ romajiPrefs }),
      resetRomajiPrefs: () => set({ romajiPrefs: DEFAULT_PREFS }),
    }),
    {
      name: "crosstype:settings",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // SSR とのハイドレーション不一致を避けるため、クライアントで明示的に復元する
      skipHydration: true,
      partialize: (state): TypingSettings => ({
        showKeyboard: state.showKeyboard,
        showFingers: state.showFingers,
        soundOn: state.soundOn,
        volume: state.volume,
        layout: state.layout,
        autoIndent: state.autoIndent,
        romajiPrefs: state.romajiPrefs,
      }),
    },
  ),
);

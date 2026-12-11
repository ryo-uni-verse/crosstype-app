"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_DISPLAY, DISPLAY_STORAGE_KEY, parseDisplayPrefs, type DisplayPrefs } from "@/lib/a11y/display";

type DisplayActions = { updateDisplay: (patch: Partial<DisplayPrefs>) => void; resetDisplay: () => void };

/** 表示の設定（端末ごとに localStorage に保存）。<html> への反映は DisplayPrefsSync が行う */
export const useDisplay = create<DisplayPrefs & DisplayActions>()(
  persist(
    (set) => ({
      ...DEFAULT_DISPLAY,
      updateDisplay: (patch) => set(patch),
      resetDisplay: () => set(DEFAULT_DISPLAY),
    }),
    {
      name: DISPLAY_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s): DisplayPrefs => ({ fontScale: s.fontScale, motion: s.motion, announceKeys: s.announceKeys }),
      merge: (persisted, current) => ({ ...current, ...parseDisplayPrefs(persisted) }),
    },
  ),
);

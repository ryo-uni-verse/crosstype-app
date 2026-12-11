"use client";

import { useEffect } from "react";
import { applyDisplayPrefs } from "@/lib/a11y/display";
import { useDisplay } from "@/stores/display-store";

/** 表示の設定を復元し、変更のたびに <html> に反映する（ルートレイアウトに 1 つだけ置く） */
export function DisplayPrefsSync() {
  useEffect(() => {
    const apply = () => applyDisplayPrefs(document.documentElement, useDisplay.getState());
    const unsub = useDisplay.subscribe(apply);
    if (useDisplay.persist.hasHydrated()) apply();
    else void useDisplay.persist.rehydrate();
    // 別のタブで変えた設定も反映する
    const onStorage = (e: StorageEvent) => {
      if (e.key === useDisplay.persist.getOptions().name) void useDisplay.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      unsub();
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return null;
}

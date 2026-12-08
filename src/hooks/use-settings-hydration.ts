"use client";

import { useEffect, useState } from "react";
import { useSettings } from "@/stores/settings-store";

/** localStorage から設定を復元する（SSR では既定値で描画し、マウント後に復元） */
export function useSettingsHydration(): boolean {
  // サーバーでは localStorage がなく persist API が付かないため、optional chaining で既定値扱いにする
  const [hydrated, setHydrated] = useState(() => useSettings.persist?.hasHydrated() ?? false);
  useEffect(() => {
    if (useSettings.persist.hasHydrated()) return;
    const unsub = useSettings.persist.onFinishHydration(() => setHydrated(true));
    void useSettings.persist.rehydrate();
    return unsub;
  }, []);
  return hydrated;
}

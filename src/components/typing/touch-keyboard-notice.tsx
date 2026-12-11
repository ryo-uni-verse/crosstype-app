"use client";

import { Alert } from "@/components/ui/alert";
import { useTouchOnly } from "@/hooks/use-touch-only";

/** タブレット・スマートフォンで外付けキーボードがないときの案内 */
export function TouchKeyboardNotice() {
  const touchOnly = useTouchOnly();
  if (!touchOnly) return null;
  return (
    <div data-testid="touch-keyboard-notice">
      <Alert tone="info" title="外付けキーボードをつないでください">
        タイピングは実際のキーボードで練習するアプリです。画面上のキーボードでは入力できません。
        iPad などでは Bluetooth か Smart Connector のキーボードをつなぎ、日本語入力をオフ（英数）にしてから始めてください。
        キーを 1 回押すとこの案内は消えます。
      </Alert>
    </div>
  );
}

import type { InputKind } from "./types";

export type KeyLike = Pick<KeyboardEvent, "key" | "isComposing" | "keyCode" | "repeat" | "ctrlKey" | "metaKey" | "altKey">;

export type InterpretedKey =
  | { kind: "char"; char: string }
  /** IME（日本語入力）がオン */
  | { kind: "ime" }
  /** 判定対象外（修飾キー単体・ショートカット・自動リピート・Backspace など） */
  | { kind: "ignore" };

/**
 * KeyboardEvent → 判定に使う 1 文字。
 * 文字は e.key（実際に入力される文字）で判定するので、JIS/US の配列差を吸収できる。
 */
export function interpretKey(e: KeyLike, inputKind: InputKind): InterpretedKey {
  if (e.isComposing || e.key === "Process" || e.keyCode === 229) return { kind: "ime" };
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return { kind: "ignore" };
  if (e.key === "Enter") return inputKind === "code" ? { kind: "char", char: "\n" } : { kind: "ignore" };
  if (e.key === "Tab") return inputKind === "code" ? { kind: "char", char: "\t" } : { kind: "ignore" };
  if (e.key.length !== 1) return { kind: "ignore" };
  // ローマ字は大文字小文字を区別しない（CapsLock・Shift 押しっぱなしでも打てるように）
  const char = inputKind === "romaji" ? e.key.toLowerCase() : e.key;
  return { kind: "char", char };
}

/** 全角英数字（IME オンのまま直接入力など）は判定できないので警告に使う */
export function isFullWidthChar(key: string): boolean {
  return /^[！-～　-ヿ]$/.test(key);
}

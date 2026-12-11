/**
 * 表示の設定（文字サイズ・アニメーション・読み上げ）。端末ごとに localStorage に保存し、
 * <html> の data 属性（data-font / data-motion）に反映する。CSS は globals.css。
 */

export const FONT_SCALES = ["normal", "large", "xlarge"] as const;
export type FontScale = (typeof FONT_SCALES)[number];

export const FONT_SCALE_LABEL: Record<FontScale, string> = {
  normal: "標準",
  large: "大",
  xlarge: "特大",
};

export const MOTION_PREFS = ["system", "reduce"] as const;
export type MotionPref = (typeof MOTION_PREFS)[number];

export const MOTION_LABEL: Record<MotionPref, string> = {
  system: "端末の設定に合わせる",
  reduce: "減らす",
};

export type DisplayPrefs = {
  fontScale: FontScale;
  motion: MotionPref;
  /** 読み上げ（スクリーンリーダー）でミスしたキーと次に打つキーも伝える */
  announceKeys: boolean;
};

export const DEFAULT_DISPLAY: DisplayPrefs = { fontScale: "normal", motion: "system", announceKeys: false };

export const DISPLAY_STORAGE_KEY = "crosstype:display";

/** 保存値（zustand persist の形 { state: {...} }）を検証して取り出す。壊れていれば既定値 */
export function parseDisplayPrefs(raw: unknown): DisplayPrefs {
  const state = (raw && typeof raw === "object" && "state" in raw ? (raw as { state: unknown }).state : raw) as
    | Partial<Record<keyof DisplayPrefs, unknown>>
    | null
    | undefined;
  return {
    fontScale: FONT_SCALES.includes(state?.fontScale as FontScale) ? (state!.fontScale as FontScale) : "normal",
    motion: MOTION_PREFS.includes(state?.motion as MotionPref) ? (state!.motion as MotionPref) : "system",
    announceKeys: state?.announceKeys === true,
  };
}

/** <html> に設定を反映する（既定値のときは属性を外す） */
export function applyDisplayPrefs(el: HTMLElement, prefs: Pick<DisplayPrefs, "fontScale" | "motion">): void {
  if (prefs.fontScale === "normal") delete el.dataset.font;
  else el.dataset.font = prefs.fontScale;
  if (prefs.motion === "reduce") el.dataset.motion = "reduce";
  else delete el.dataset.motion;
}

/**
 * 最初の描画の前に設定を反映するインラインスクリプト（文字サイズが一瞬変わるのを防ぐ）。
 * node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md の方式。
 */
export const DISPLAY_INIT_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  DISPLAY_STORAGE_KEY,
)})||"null");s=s&&s.state||{};var d=document.documentElement;if(s.fontScale==="large"||s.fontScale==="xlarge")d.dataset.font=s.fontScale;if(s.motion==="reduce")d.dataset.motion="reduce";}catch(e){}})();`;

/** アニメーションを減らすべきか（アプリの設定または端末の設定） */
export function prefersReducedMotion(): boolean {
  if (typeof document === "undefined") return false;
  if (document.documentElement.dataset.motion === "reduce") return true;
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

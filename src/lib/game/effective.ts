/** 実効 WPM = WPM × (正確率/100)²（DB の compute_effective_wpm と同じ式。保存前の表示用） */
export function effectiveWpm(wpm: number, accuracy: number): number {
  return Math.round(wpm * (accuracy / 100) ** 2 * 100) / 100;
}

/**
 * 効果音（Web Audio API で合成。音源ファイル不要・低遅延）。
 * AudioContext はブラウザの自動再生制限があるため、最初のキー入力（ユーザー操作）時に生成・再開する。
 */
export type SfxName = "type" | "miss" | "combo" | "complete" | "levelUp";

type Tone = {
  type: OscillatorType;
  freq: number;
  /** 終了時の周波数（指定時は指数的に変化） */
  endFreq?: number;
  start: number;
  duration: number;
  gain: number;
};

const NOTE = { C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5, E6: 1318.51, G6: 1567.98 };

const RECIPES: Record<SfxName, Tone[]> = {
  // 打鍵音: ごく短いクリック
  type: [{ type: "triangle", freq: 1400, endFreq: 900, start: 0, duration: 0.035, gain: 0.18 }],
  // ミス音: 低いブザー
  miss: [{ type: "square", freq: 180, endFreq: 120, start: 0, duration: 0.12, gain: 0.12 }],
  // コンボ（10 連続ごと）: 2 音の上昇
  combo: [
    { type: "sine", freq: NOTE.E6, start: 0, duration: 0.07, gain: 0.16 },
    { type: "sine", freq: NOTE.G6, start: 0.06, duration: 0.1, gain: 0.16 },
  ],
  // 1 問完了: ド・ミ・ソ
  complete: [
    { type: "triangle", freq: NOTE.C5, start: 0, duration: 0.08, gain: 0.18 },
    { type: "triangle", freq: NOTE.E5, start: 0.06, duration: 0.08, gain: 0.18 },
    { type: "triangle", freq: NOTE.G5, start: 0.12, duration: 0.14, gain: 0.18 },
  ],
  // レベルアップ: 5 音のアルペジオ
  levelUp: [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6].map((freq, i) => ({
    type: "square" as const,
    freq,
    start: i * 0.08,
    duration: i === 4 ? 0.35 : 0.1,
    gain: 0.08,
  })),
};

export class SoundEffects {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;
  private volume = 0.6;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.master) this.master.gain.value = this.volume;
  }

  /** ユーザー操作のイベント内で呼ぶと、以降の再生が遅延なく鳴る */
  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  }

  play(name: SfxName): void {
    if (this.muted || this.volume === 0) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    for (const tone of RECIPES[name]) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const t0 = now + tone.start;
      const t1 = t0 + tone.duration;
      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.freq, t0);
      if (tone.endFreq) osc.frequency.exponentialRampToValueAtTime(tone.endFreq, t1);
      // クリックノイズを避けるため、立ち上がり 3ms → 指数減衰
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.exponentialRampToValueAtTime(tone.gain, t0 + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, t1);
      osc.connect(env).connect(this.master);
      osc.start(t0);
      osc.stop(t1 + 0.02);
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === "undefined" || typeof window.AudioContext === "undefined") return null;
    this.ctx = new AudioContext({ latencyHint: "interactive" });
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }
}

/** アプリ全体で 1 つの AudioContext を共有する */
let shared: SoundEffects | null = null;
export function getSoundEffects(): SoundEffects {
  shared ??= new SoundEffects();
  return shared;
}

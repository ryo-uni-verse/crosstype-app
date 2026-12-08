/**
 * 打鍵の計測。時刻は KeyboardEvent.timeStamp / performance.now()（ミリ秒・単調増加）を渡す。
 *
 * 定義（DB の submit_play_session と同じ）
 *   WPM   = (正打鍵数 / 5) / 分
 *   KPM   = 正打鍵数 / 分
 *   正確率 = 正打鍵 / (正打鍵 + ミス) × 100
 *   レイテンシ = 直前の正打鍵からの経過時間。各問題の最初のキーは「初動反応時間」として別集計し、
 *              LATENCY_CAP_MS を超えるものは中断とみなして平均から除外する。
 *   区間 WPM  = 10 秒ごとの正打鍵数から算出（最後の区間は 5 秒以上あれば実時間で換算、未満は捨てる）
 */
export const BUCKET_MS = 10_000;
export const LATENCY_CAP_MS = 3_000;
const MIN_LAST_BUCKET_MS = 5_000;

export type KeyStat = {
  key: string;
  hits: number;
  misses: number;
  latency_samples: number;
  total_latency_ms: number;
};

export type MetricsSnapshot = {
  elapsedMs: number;
  correct: number;
  misses: number;
  accuracy: number;
  kpm: number;
  wpm: number;
  combo: number;
  maxCombo: number;
};

/** DB に保存するキー名（1〜16 文字）。改行・Tab・空白は名前で表す */
export function keyLabel(key: string): string {
  if (key === "\n") return "Enter";
  if (key === "\t") return "Tab";
  if (key === " ") return "Space";
  return key;
}

const round = (v: number, digits = 2) => Math.round(v * 10 ** digits) / 10 ** digits;

export class MetricsRecorder {
  private correct = 0;
  private misses = 0;
  private combo = 0;
  private maxCombo = 0;
  private lastCorrectAt: number | null = null;
  private questionStartAt: number | null = null;
  private buckets: number[] = [];
  private keys = new Map<string, KeyStat>();
  private firstKeyLatencies: number[] = [];
  private endAt: number | null = null;

  constructor(private readonly startAt: number) {}

  /** 新しい問題を表示した時刻（初動反応時間の起点） */
  startQuestion(at: number): void {
    this.questionStartAt = at;
    this.lastCorrectAt = null;
  }

  recordCorrect(key: string, at: number): void {
    this.correct++;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);

    const stat = this.stat(key);
    stat.hits++;
    if (this.lastCorrectAt !== null) {
      const latency = at - this.lastCorrectAt;
      if (latency >= 0 && latency <= LATENCY_CAP_MS) {
        stat.latency_samples++;
        stat.total_latency_ms += Math.round(latency);
      }
    } else if (this.questionStartAt !== null) {
      this.firstKeyLatencies.push(Math.round(at - this.questionStartAt));
    }
    this.lastCorrectAt = at;

    const bucket = Math.max(0, Math.floor((at - this.startAt) / BUCKET_MS));
    while (this.buckets.length <= bucket) this.buckets.push(0);
    this.buckets[bucket]++;
  }

  /** ミスは「押すべきだったキー」に記録する（ヒートマップ用） */
  recordMiss(expectedKey: string | null): void {
    this.misses++;
    this.combo = 0;
    if (expectedKey) this.stat(expectedKey).misses++;
  }

  /** 計測終了（以降の snapshot の経過時間を固定する） */
  finish(at: number): void {
    this.endAt = at;
  }

  snapshot(now: number): MetricsSnapshot {
    const elapsedMs = Math.max(0, (this.endAt ?? now) - this.startAt);
    const minutes = elapsedMs / 60_000;
    const total = this.correct + this.misses;
    return {
      elapsedMs,
      correct: this.correct,
      misses: this.misses,
      accuracy: total === 0 ? 100 : round((this.correct * 100) / total),
      kpm: minutes > 0 ? Math.round(this.correct / minutes) : 0,
      wpm: minutes > 0 ? round(this.correct / 5 / minutes, 1) : 0,
      combo: this.combo,
      maxCombo: this.maxCombo,
    };
  }

  /** 10 秒ごとの WPM 配列（play_sessions.time_series_wpm） */
  timeSeriesWpm(now: number): number[] {
    const elapsed = Math.max(0, (this.endAt ?? now) - this.startAt);
    const fullBuckets = Math.floor(elapsed / BUCKET_MS);
    const lastMs = elapsed - fullBuckets * BUCKET_MS;
    const result: number[] = [];
    for (let i = 0; i < fullBuckets; i++) {
      result.push(round(((this.buckets[i] ?? 0) / 5) * (60_000 / BUCKET_MS), 1));
    }
    if (lastMs >= MIN_LAST_BUCKET_MS) {
      result.push(round(((this.buckets[fullBuckets] ?? 0) / 5) * (60_000 / lastMs), 1));
    }
    return result;
  }

  keyStats(): KeyStat[] {
    return [...this.keys.values()].map((s) => ({ ...s }));
  }

  /** 初動反応時間（各問題の最初の正打鍵まで）の平均 ms */
  averageFirstKeyLatency(): number | null {
    if (this.firstKeyLatencies.length === 0) return null;
    return Math.round(this.firstKeyLatencies.reduce((a, b) => a + b, 0) / this.firstKeyLatencies.length);
  }

  private stat(key: string): KeyStat {
    const label = keyLabel(key);
    let s = this.keys.get(label);
    if (!s) {
      s = { key: label, hits: 0, misses: 0, latency_samples: 0, total_latency_ms: 0 };
      this.keys.set(label, s);
    }
    return s;
  }
}

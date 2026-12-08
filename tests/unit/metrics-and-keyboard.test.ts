import { describe, expect, it } from "vitest";
import { FINGER_NAMES, LAYOUTS, locateChar } from "@/lib/keyboard/layout";
import { MetricsRecorder } from "@/lib/typing/metrics";

describe("MetricsRecorder", () => {
  it("WPM・KPM・正確率・コンボ", () => {
    const r = new MetricsRecorder(0);
    r.startQuestion(0);
    // 60 秒で 300 打鍵（200ms 間隔）、途中で 1 ミス
    for (let i = 1; i <= 300; i++) {
      if (i === 150) r.recordMiss("k");
      r.recordCorrect("a", i * 200);
    }
    const s = r.snapshot(60_000);
    expect(s.kpm).toBe(300);
    expect(s.wpm).toBe(60);
    expect(s.accuracy).toBe(99.67);
    expect(s.maxCombo).toBe(151);
    expect(s.combo).toBe(151);
    expect(s.misses).toBe(1);
  });

  it("キー別統計: ミスは期待キーに、レイテンシは直前の正打鍵から（初動・3 秒超は除外）", () => {
    const r = new MetricsRecorder(0);
    r.startQuestion(0);
    r.recordCorrect("a", 500); // 初動 500ms（キー別には含めない）
    r.recordCorrect("b", 700); // 200ms
    r.recordMiss("c");
    r.recordCorrect("c", 1000); // 300ms
    r.recordCorrect("a", 5000); // 4000ms → 除外
    r.recordCorrect(" ", 5100);
    const stats = Object.fromEntries(r.keyStats().map((s) => [s.key, s]));
    expect(stats.a).toEqual({ key: "a", hits: 2, misses: 0, latency_samples: 0, total_latency_ms: 0 });
    expect(stats.b).toMatchObject({ hits: 1, latency_samples: 1, total_latency_ms: 200 });
    expect(stats.c).toMatchObject({ hits: 1, misses: 1, latency_samples: 1, total_latency_ms: 300 });
    expect(stats.Space).toMatchObject({ hits: 1 });
    expect(r.averageFirstKeyLatency()).toBe(500);
  });

  it("10 秒区間の WPM（最後の区間は 5 秒以上のときだけ実時間で換算）", () => {
    const r = new MetricsRecorder(0);
    for (let t = 100; t < 10_000; t += 200) r.recordCorrect("a", t); // 50 打鍵 → 60 WPM
    for (let t = 10_100; t < 20_000; t += 400) r.recordCorrect("a", t); // 25 打鍵 → 30 WPM
    for (let t = 20_100; t < 26_000; t += 200) r.recordCorrect("a", t); // 30 打鍵 / 6 秒 → 60 WPM
    expect(r.timeSeriesWpm(26_000)).toEqual([60, 30, 60]);
    expect(r.timeSeriesWpm(23_000)).toEqual([60, 30]);
  });

  it("finish 後は経過時間が固定される", () => {
    const r = new MetricsRecorder(1000);
    r.recordCorrect("a", 2000);
    r.finish(31_000);
    expect(r.snapshot(99_000).elapsedMs).toBe(30_000);
  });
});

describe("キーボード配列", () => {
  const printable = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));

  it.each(["jis", "us"] as const)("%s: 印字可能な ASCII・Enter・Tab をすべて配置できる", (layout) => {
    for (const ch of [...printable, "\n", "\t"]) {
      expect(locateChar(layout, ch), `${layout}: ${JSON.stringify(ch)}`).not.toBeNull();
    }
  });

  it("Shift は打鍵する指と反対の手", () => {
    expect(locateChar("us", "A")).toMatchObject({ shift: true, shiftKeyId: "ShiftRight" });
    expect(locateChar("us", "P")).toMatchObject({ shift: true, shiftKeyId: "ShiftLeft" });
    expect(locateChar("jis", "a")).toMatchObject({ shift: false });
  });

  it("配列による記号の位置の違い", () => {
    expect(locateChar("us", '"')?.key.id).toBe("'");
    expect(locateChar("jis", '"')?.key.id).toBe("2");
    expect(locateChar("jis", "@")?.shift).toBe(false);
    expect(locateChar("us", "@")?.shift).toBe(true);
  });

  it("運指: ホームポジション", () => {
    const finger = (c: string) => FINGER_NAMES[locateChar("jis", c)!.key.finger];
    expect([..."asdf"].map(finger)).toEqual(["左小指", "左薬指", "左中指", "左人差し指"]);
    expect([..."jkl;"].map(finger)).toEqual(["右人差し指", "右中指", "右薬指", "右小指"]);
    expect(finger(" ")).toBe("親指");
  });

  it("F と J に突起", () => {
    const bumps = Object.values(LAYOUTS.jis.rows).flat().filter((k) => k.bump).map((k) => k.id);
    expect(bumps).toEqual(["f", "j"]);
  });
});

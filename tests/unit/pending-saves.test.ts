import { describe, expect, it } from "vitest";
import {
  addPendingSave,
  listPendingSaves,
  lockSave,
  PENDING_SAVE_TTL_MS,
  PENDING_SAVES_KEY,
  removePendingSave,
  unlockSave,
  type PendingSave,
} from "@/lib/game/pending-saves";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    map,
  };
}

const entry = (token: string, userId = "u1", at = 1_000_000): PendingSave => ({
  token,
  userId,
  at,
  payload: { play_token: token, mode: "practice" },
});

describe("保存待ちの記録", () => {
  it("加えた記録を、そのユーザーの分だけ古い順に返す", () => {
    const s = memoryStorage();
    const now = 1_000_000;
    expect(addPendingSave(entry("a"), s, now)).toBe(true);
    expect(addPendingSave(entry("b", "u2"), s, now)).toBe(true);
    expect(addPendingSave(entry("c"), s, now)).toBe(true);
    expect(listPendingSaves("u1", s, now).map((e) => e.token)).toEqual(["a", "c"]);
    expect(listPendingSaves("u2", s, now).map((e) => e.token)).toEqual(["b"]);
  });

  it("同じ ID は 1 件にまとめる", () => {
    const s = memoryStorage();
    addPendingSave(entry("a"), s, 1_000_000);
    addPendingSave({ ...entry("a"), payload: { v: 2 } }, s, 1_000_000);
    const list = listPendingSaves("u1", s, 1_000_000);
    expect(list).toHaveLength(1);
    expect(list[0].payload).toEqual({ v: 2 });
  });

  it("3 時間を過ぎた記録は捨てる（サーバー側の保存用 ID が消えるため）", () => {
    const s = memoryStorage();
    addPendingSave(entry("old", "u1", 0), s, 0);
    addPendingSave(entry("new", "u1", PENDING_SAVE_TTL_MS - 1), s, PENDING_SAVE_TTL_MS - 1);
    expect(listPendingSaves("u1", s, PENDING_SAVE_TTL_MS).map((e) => e.token)).toEqual(["new"]);
    // 掃除した結果が保存される
    expect(JSON.parse(s.map.get(PENDING_SAVES_KEY)!)).toHaveLength(1);
  });

  it("保存できた記録を外す", () => {
    const s = memoryStorage();
    addPendingSave(entry("a"), s, 1_000_000);
    addPendingSave(entry("b"), s, 1_000_000);
    removePendingSave("a", s, 1_000_000);
    expect(listPendingSaves("u1", s, 1_000_000).map((e) => e.token)).toEqual(["b"]);
  });

  it("壊れた中身や形の違う行は無視する", () => {
    const s = memoryStorage();
    s.setItem(PENDING_SAVES_KEY, "{not json");
    expect(listPendingSaves("u1", s, 1)).toEqual([]);
    s.setItem(PENDING_SAVES_KEY, JSON.stringify([{ token: 1 }, entry("ok", "u1", 1)]));
    expect(listPendingSaves("u1", s, 1).map((e) => e.token)).toEqual(["ok"]);
  });

  it("localStorage が使えない環境では何もしない", () => {
    expect(addPendingSave(entry("a"), null)).toBe(false);
    expect(listPendingSaves("u1", null)).toEqual([]);
  });

  it("同じ記録を同時に 2 回送らない", () => {
    expect(lockSave("t")).toBe(true);
    expect(lockSave("t")).toBe(false);
    unlockSave("t");
    expect(lockSave("t")).toBe(true);
    unlockSave("t");
  });
});

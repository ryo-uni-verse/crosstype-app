import { beforeEach, describe, expect, it } from "vitest";
import { currentXp, useLiveXp } from "@/stores/live-xp-store";

describe("ヘッダーの XP（保存結果でその場で更新）", () => {
  beforeEach(() => useLiveXp.setState({ userId: null, xp: null }));

  it("ヘッダーがユーザーを知らせる前の保存結果は使わない", () => {
    useLiveXp.getState().report(500);
    expect(useLiveXp.getState().xp).toBeNull();
  });

  it("保存結果の XP を出す。サーバーの値のほうが新しければそちら（XP は減らない）", () => {
    useLiveXp.getState().bind("u1");
    useLiveXp.getState().report(300);
    expect(currentXp(100, useLiveXp.getState(), "u1")).toBe(300);
    expect(currentXp(450, useLiveXp.getState(), "u1")).toBe(450);
    useLiveXp.getState().report(200); // 古い結果が後から届いても下がらない
    expect(useLiveXp.getState().xp).toBe(300);
  });

  it("別のユーザーに切り替わったら、前のユーザーの値を出さない", () => {
    useLiveXp.getState().bind("u1");
    useLiveXp.getState().report(300);
    useLiveXp.getState().bind("u2");
    expect(useLiveXp.getState().xp).toBeNull();
    expect(currentXp(50, useLiveXp.getState(), "u2")).toBe(50);
    expect(currentXp(50, { userId: "u1", xp: 300 }, "u2")).toBe(50);
  });
});

import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/lib/auth/errors";
import { levelForXp, levelProgress, xpForLevel } from "@/lib/game/level";

describe("レベル計算（DB の level_for_xp と同じ式）", () => {
  it.each([
    [0, 1],
    [49, 1],
    [50, 2],
    [199, 2],
    [200, 3],
    [800, 5],
    [4050, 10],
    [-10, 1],
  ])("XP %i → Lv.%i", (xp, level) => {
    expect(levelForXp(xp)).toBe(level);
  });

  it("xpForLevel は levelForXp の境界と一致する", () => {
    for (let lv = 1; lv <= 50; lv++) {
      expect(levelForXp(xpForLevel(lv))).toBe(lv);
      if (lv > 1) expect(levelForXp(xpForLevel(lv) - 1)).toBe(lv - 1);
    }
  });

  it("levelProgress はレベル内の進捗を返す", () => {
    expect(levelProgress(125)).toEqual({ level: 2, current: 75, required: 150, ratio: 0.5 });
  });
});

describe("authErrorMessage", () => {
  it("既知のコードを日本語に変換する", () => {
    expect(authErrorMessage({ code: "invalid_credentials" })).toContain("正しくありません");
    expect(authErrorMessage({ code: "email_not_confirmed" })).toContain("確認");
  });
  it("未知のエラーは汎用文言（内部メッセージを漏らさない）", () => {
    const msg = authErrorMessage({ code: "unexpected", message: "internal db detail" });
    expect(msg).not.toContain("internal");
  });
  it("429 はレート制限の文言", () => {
    expect(authErrorMessage({ status: 429 })).toContain("しばらく待って");
  });
});

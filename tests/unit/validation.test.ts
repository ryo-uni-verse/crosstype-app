import { describe, expect, it } from "vitest";
import {
  attendanceNoSchema,
  joinCodeSchema,
  loginSchema,
  newPasswordSchema,
  profileSchema,
  toFieldErrors,
} from "@/lib/auth/validation";

const validPassword = { password: "abc12345", passwordConfirm: "abc12345" };

describe("newPasswordSchema", () => {
  it("英字と数字を含む 8 文字以上を受け付ける", () => {
    expect(newPasswordSchema.safeParse(validPassword).success).toBe(true);
  });

  it.each([
    ["パスワード7文字", { password: "abc1234", passwordConfirm: "abc1234" }, "password"],
    ["数字なし", { password: "abcdefgh", passwordConfirm: "abcdefgh" }, "password"],
    ["英字なし", { password: "12345678", passwordConfirm: "12345678" }, "password"],
    ["確認不一致", { passwordConfirm: "abc12346" }, "passwordConfirm"],
    // 日本語 25 文字 = 75 バイト > 72 バイト
    ["72バイト超", { password: `a1${"あ".repeat(25)}`, passwordConfirm: `a1${"あ".repeat(25)}` }, "password"],
  ])("%s はエラー", (_, patch, field) => {
    const r = newPasswordSchema.safeParse({ ...validPassword, ...patch });
    expect(r.success).toBe(false);
    if (!r.success) expect(toFieldErrors(r.error)).toHaveProperty(field);
  });
});

describe("loginSchema", () => {
  it("ログインIDでもメールアドレスでもよく、パスワードの強度は検査しない", () => {
    expect(loginSchema.safeParse({ identifier: "26-1a-07", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ identifier: "a@example.com", password: "x" }).success).toBe(true);
  });
  it("空の入力は拒否", () => {
    expect(loginSchema.safeParse({ identifier: " ", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ identifier: "a@example.com", password: "" }).success).toBe(false);
  });
});

describe("profileSchema", () => {
  it("表示名を検証する", () => {
    expect(profileSchema.safeParse({ displayName: "花子", showInRanking: false }).success).toBe(true);
    expect(profileSchema.safeParse({ displayName: "", showInRanking: true }).success).toBe(false);
  });
});

describe("joinCodeSchema", () => {
  it("小文字・前後空白を正規化して 8 桁 16 進を受け付ける", () => {
    expect(joinCodeSchema.parse(" 3f9a0c12 ")).toBe("3F9A0C12");
  });
  it.each(["3F9A0C1", "3F9A0C123", "ZZZZZZZZ", ""])("%s は拒否", (code) => {
    expect(joinCodeSchema.safeParse(code).success).toBe(false);
  });
});

describe("toFieldErrors", () => {
  it("項目ごとに最初のメッセージだけを返す", () => {
    const r = newPasswordSchema.safeParse({ password: "a", passwordConfirm: "a" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const errors = toFieldErrors(r.error);
      expect(errors.password).toBe("パスワードは8文字以上にしてください");
      expect(Object.keys(errors)).toEqual(["password"]);
    }
  });
});

describe("attendanceNoSchema（出席番号）", () => {
  it.each([
    ["7", 7],
    [" 12 ", 12],
    ["０７", 7],
    ["999", 999],
  ])("%s → %d", (raw, expected) => {
    const r = attendanceNoSchema.safeParse(raw);
    expect(r.success && r.data).toBe(expected);
  });

  it.each(["", "0", "1000", "7a", "-1", "1.5", "七"])("「%s」は受け付けない", (raw) => {
    expect(attendanceNoSchema.safeParse(raw).success).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import {
  joinCodeSchema,
  loginSchema,
  profileSchema,
  signupSchema,
  toFieldErrors,
} from "@/lib/auth/validation";

const validSignup = {
  displayName: "たいぴんぐ太郎",
  email: "student@example.com",
  password: "abc12345",
  passwordConfirm: "abc12345",
};

describe("signupSchema", () => {
  it("正しい入力を受け付け、前後の空白を除く", () => {
    const r = signupSchema.safeParse({ ...validSignup, email: "  student@example.com ", displayName: " 太郎 " });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("student@example.com");
      expect(r.data.displayName).toBe("太郎");
    }
  });

  it.each([
    ["表示名が空", { displayName: "   " }, "displayName"],
    ["表示名が31文字", { displayName: "あ".repeat(31) }, "displayName"],
    ["メール形式不正", { email: "not-an-email" }, "email"],
    ["パスワード7文字", { password: "abc1234", passwordConfirm: "abc1234" }, "password"],
    ["数字なし", { password: "abcdefgh", passwordConfirm: "abcdefgh" }, "password"],
    ["英字なし", { password: "12345678", passwordConfirm: "12345678" }, "password"],
    ["確認不一致", { passwordConfirm: "abc12346" }, "passwordConfirm"],
    // 日本語 25 文字 = 75 バイト > 72 バイト
    ["72バイト超", { password: `a1${"あ".repeat(25)}`, passwordConfirm: `a1${"あ".repeat(25)}` }, "password"],
  ])("%s はエラー", (_, patch, field) => {
    const r = signupSchema.safeParse({ ...validSignup, ...patch });
    expect(r.success).toBe(false);
    if (!r.success) expect(toFieldErrors(r.error)).toHaveProperty(field);
  });
});

describe("loginSchema", () => {
  it("パスワードの強度は検査しない（既存ユーザーのため）", () => {
    expect(loginSchema.safeParse({ email: "a@example.com", password: "x" }).success).toBe(true);
  });
  it("空のパスワードは拒否", () => {
    expect(loginSchema.safeParse({ email: "a@example.com", password: "" }).success).toBe(false);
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
    const r = signupSchema.safeParse({ ...validSignup, password: "a", passwordConfirm: "b" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const errors = toFieldErrors(r.error);
      expect(errors.password).toBe("パスワードは8文字以上にしてください");
      expect(errors.passwordConfirm).toBe("確認用パスワードが一致しません");
    }
  });
});

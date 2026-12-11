import { describe, expect, it } from "vitest";
import {
  buildLoginId,
  generateTempPassword,
  isStudentEmail,
  loginIdSchema,
  loginIdToEmail,
  loginPrefixSchema,
  normalizeLoginId,
  parseNumberList,
} from "@/lib/accounts/login-id";
import { nicknameSchema } from "@/lib/accounts/nickname";
import { mustChangePassword } from "@/lib/auth/claims";
import { isStaff } from "@/lib/auth/roles";
import { isPasswordSetupPath, isProtectedPath, safeNextPath } from "@/lib/auth/routes";

describe("ログインID", () => {
  it("全角・大文字・ダッシュを正規化する", () => {
    expect(normalizeLoginId(" ２６－１Ａ－０７ ")).toBe("26-1a-07");
    expect(normalizeLoginId("26ー1a—07")).toBe("26-1a-07");
  });

  it("内部アドレスに変換する（メールは送らない .invalid ドメイン）", () => {
    expect(loginIdToEmail("26-1A-07")).toBe("26-1a-07@students.invalid");
    expect(isStudentEmail("26-1a-07@students.invalid")).toBe(true);
    expect(isStudentEmail("teacher@example.com")).toBe(false);
  });

  it("形式の検査", () => {
    expect(loginIdSchema.safeParse("26-1a-07").success).toBe(true);
    expect(loginIdSchema.safeParse("ab").success).toBe(false);
    expect(loginIdSchema.safeParse("26--1a").success).toBe(false);
    expect(loginIdSchema.safeParse("26_1a").success).toBe(false);
    expect(loginPrefixSchema.safeParse("26-1A").data).toBe("26-1a");
    expect(loginPrefixSchema.safeParse("-1a").success).toBe(false);
  });

  it("番号は 2 桁にそろえる", () => {
    expect(buildLoginId("26-1a", 7)).toBe("26-1a-07");
    expect(buildLoginId("26-1a", 40)).toBe("26-1a-40");
    expect(buildLoginId("26-1a", 105)).toBe("26-1a-105");
  });
});

describe("出席番号の指定", () => {
  it("範囲・列挙・全角・重複", () => {
    expect(parseNumberList("1-3, 5")).toEqual({ numbers: [1, 2, 3, 5] });
    expect(parseNumberList("１～３、２")).toEqual({ numbers: [1, 2, 3] });
    expect(parseNumberList("10 2")).toEqual({ numbers: [2, 10] });
  });

  it("不正な指定・上限超え", () => {
    expect(parseNumberList("")).toHaveProperty("error");
    expect(parseNumberList("a-3")).toHaveProperty("error");
    expect(parseNumberList("5-1")).toHaveProperty("error");
    expect(parseNumberList("0")).toHaveProperty("error");
    expect(parseNumberList("1-61")).toHaveProperty("error");
    expect(parseNumberList("1-60")).toEqual({ numbers: Array.from({ length: 60 }, (_, i) => i + 1) });
  });
});

describe("仮パスワード", () => {
  it("10 文字・英字と数字を含み・読み間違えやすい文字を使わない", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const p = generateTempPassword();
      expect(p).toMatch(/^[a-z2-9]{10}$/);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[0-9]/);
      expect(p).not.toMatch(/[01ilo]/);
      seen.add(p);
    }
    expect(seen.size).toBe(300);
    expect(generateTempPassword(12)).toHaveLength(12);
  });
});

describe("ニックネーム", () => {
  const schema = nicknameSchema("26-1a-07");
  it("ふつうの名前は通す", () => {
    expect(schema.safeParse(" タイパー ").data).toBe("タイパー");
  });
  it("ログインIDを含む名前・数字だけの名前は拒否", () => {
    expect(schema.safeParse("26-1a-07").success).toBe(false);
    expect(schema.safeParse("ぼく26-1A-07").success).toBe(false);
    expect(schema.safeParse("２６－１Ａ－０７").success).toBe(false);
    expect(schema.safeParse("1207").success).toBe(false);
    expect(nicknameSchema(null).safeParse("26-1a-07").success).toBe(true);
  });
});

describe("ロール・仮パスワードの印・画面の保護", () => {
  it("管理者は教員の機能も使える", () => {
    expect(isStaff("teacher")).toBe(true);
    expect(isStaff("admin")).toBe(true);
    expect(isStaff("student")).toBe(false);
  });

  it("app_metadata.must_change_password が true のときだけ", () => {
    expect(mustChangePassword({ app_metadata: { must_change_password: true } })).toBe(true);
    expect(mustChangePassword({ app_metadata: { must_change_password: "true" } })).toBe(false);
    expect(mustChangePassword({ app_metadata: {} })).toBe(false);
    expect(mustChangePassword(null)).toBe(false);
  });

  it("管理画面・アカウント画面はログイン必須。仮パスワードのまま開けるのは設定画面だけ", () => {
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/account/password")).toBe(true);
    expect(isPasswordSetupPath("/account/setup")).toBe(true);
    expect(isPasswordSetupPath("/account/password")).toBe(false);
    expect(safeNextPath("/forgot-password")).toBe("/home");
  });
});

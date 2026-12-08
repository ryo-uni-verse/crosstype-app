import { describe, expect, it } from "vitest";
import { isAuthPage, isProtectedPath, safeNextPath } from "@/lib/auth/routes";

describe("isProtectedPath", () => {
  it.each(["/home", "/play", "/play/score-attack", "/test/run", "/classes", "/profile"])("%s は保護対象", (p) => {
    expect(isProtectedPath(p)).toBe(true);
  });
  it.each(["/", "/login", "/signup", "/auth/callback", "/homework", "/players"])("%s は保護対象外", (p) => {
    expect(isProtectedPath(p)).toBe(false);
  });
});

describe("isAuthPage", () => {
  it("ログイン・登録画面を判定する", () => {
    expect(isAuthPage("/login")).toBe(true);
    expect(isAuthPage("/signup")).toBe(true);
    expect(isAuthPage("/loginx")).toBe(false);
  });
});

describe("safeNextPath（オープンリダイレクト防止）", () => {
  it("同一オリジンの相対パスはそのまま返す", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/play/rpg?subject=info#top")).toBe("/play/rpg?subject=info#top");
  });
  it.each([
    ["外部 URL", "https://evil.example.com"],
    ["プロトコル相対", "//evil.example.com"],
    ["バックスラッシュ", "/\\evil.example.com"],
    ["javascript スキーム", "javascript:alert(1)"],
    ["相対パス", "dashboard"],
    ["空文字", ""],
    ["改行混入", "/home\r\nSet-Cookie: x"],
    ["ログイン画面（ループ防止）", "/login?next=/home"],
    ["認証コールバック", "/auth/callback?code=x"],
  ])("%s は既定値に置き換える", (_, value) => {
    expect(safeNextPath(value)).toBe("/home");
  });
  it("文字列以外や長すぎる値は既定値", () => {
    expect(safeNextPath(null)).toBe("/home");
    expect(safeNextPath(undefined, "/play")).toBe("/play");
    expect(safeNextPath(`/${"a".repeat(600)}`)).toBe("/home");
  });
});

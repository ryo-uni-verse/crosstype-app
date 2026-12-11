import { expect, test } from "@playwright/test";
import { cleanup, createUser, login } from "./support";

test.afterAll(() => cleanup());

test("スマホ: ログイン → ホーム・プレイ一覧が横にはみ出さない", async ({ page }) => {
  const s = await createUser("student", "スマホ 生徒");
  await login(page, s.email, s.password);
  await expect(page.getByRole("heading", { name: /こんにちは/ })).toBeVisible();
  await expect(page.locator("header nav")).toBeVisible();
  for (const path of ["/home", "/play", "/profile", "/login"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow, path).toBe(false);
  }
});

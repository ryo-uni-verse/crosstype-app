import { expect, test, type Page } from "@playwright/test";
import { admin, cleanup, createUser, followGuide, login, RESULT } from "./support";

/** iPad（第 7 世代）＋外付けキーボードを想定した表示と入力 */
test.afterAll(() => cleanup());

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow, `${label} が横にはみ出している`).toBe(false);
}

test("タブレット: 縦・横どちらでも主な画面が横にはみ出さない", async ({ page }) => {
  const s = await createUser("student", "タブレット 生徒");
  await login(page, s.email, s.password);
  const { data: set } = await admin.from("question_sets").select("id").like("title", "情報I 用語（情報デザイン%").single();
  const paths = ["/home", "/play", `/play/practice?set=${set!.id}`, "/play/review", "/test", "/dashboard", "/ranking", "/profile"];
  for (const viewport of [
    { width: 1080, height: 810 },
    { width: 810, height: 1080 },
  ]) {
    await page.setViewportSize(viewport);
    for (const path of paths) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expectNoHorizontalOverflow(page, `${path}（${viewport.width}×${viewport.height}）`);
    }
  }
});

test("タブレット: 外付けキーボードの案内 → キーを押すと消える → 外付けキーボードで最後まで打てる", async ({ page }) => {
  const s = await createUser("student", "iPad 生徒");
  await login(page, s.email, s.password);
  const { data: set } = await admin.from("question_sets").select("id").like("title", "情報I 用語（情報デザイン%").single();
  await page.goto(`/play/practice?set=${set!.id}`);

  // タッチだけの端末では案内を出す
  await expect(page.getByTestId("touch-keyboard-notice")).toBeVisible();
  await expect(page.getByTestId("touch-keyboard-notice")).toContainText("外付けキーボードをつないでください");

  // 外付けキーボードのキー（Shift）を押すと案内が消える
  await page.keyboard.press("Shift");
  await expect(page.getByTestId("touch-keyboard-notice")).toBeHidden();

  // 設定と開始はタップ、入力は外付けキーボード
  await page.getByRole("button", { name: /丁寧モード/ }).tap();
  await page.getByRole("button", { name: "5問" }).tap();
  await page.getByRole("button", { name: /スタート/ }).tap();
  const next = page.locator("p:has-text('次のキー') kbd");
  await expect(next).toBeVisible();

  // 縦向きでも出題とキーボードガイドが画面内に収まる
  await page.setViewportSize({ width: 810, height: 1080 });
  await expectNoHorizontalOverflow(page, "プレイ中（縦）");
  const prompt = await page.locator("main .rounded-xl.border-2").first().boundingBox();
  expect(prompt!.x + prompt!.width).toBeLessThanOrEqual(810);

  await followGuide(page);
  await expect(page.getByRole("heading", { name: RESULT })).toBeVisible();
  await expect
    .poll(async () => (await admin.from("play_sessions").select("id", { count: "exact", head: true }).eq("user_id", s.id)).count)
    .toBe(1);
});

test("タブレット: 評価テストの開始画面にも案内を出す", async ({ page }) => {
  const s = await createUser("student", "iPad 受験");
  await login(page, s.email, s.password);
  await page.goto("/test");
  await expect(page.getByTestId("touch-keyboard-notice")).toBeVisible();
});

import { expect, test, type Page } from "@playwright/test";
import { admin, cleanup, createUser, followGuide, login, RESULT } from "./support";

test.afterAll(() => cleanup());

const nextKey = (page: Page) => page.locator("p:has-text('次のキー') kbd");

async function startPractice(page: Page, title: RegExp, count: string) {
  await page.goto("/play");
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await page.getByRole("button", { name: "5", exact: true }).click();
  await page.getByRole("button", { name: count }).click();
  await page.getByRole("button", { name: /スタート/ }).click();
  await expect(nextKey(page)).toBeVisible();
}

test("練習: ガイドどおりに 10 問 → 結果画面・記録の保存・ダッシュボード・ランキング", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const s = await createUser("student", "練習 花子");
  await login(page, s.email, s.password);

  // ランキングに載るのは正しい打鍵 50 以上のプレイなので、10 問にする
  await startPractice(page, /情報I 用語（情報デザイン/, "10問");
  await page.keyboard.type("q"); // わざと 1 回ミス
  await expect(page.locator("dt:has-text('ミス') + dd").first()).toHaveText("1");
  await followGuide(page);
  await expect(page.getByRole("heading", { name: RESULT })).toBeVisible();
  await expect(page.locator("dt:has-text('ノーミス率') + dd")).toHaveText("90%（9/10）");

  await expect
    .poll(async () => (await admin.from("play_sessions").select("id", { count: "exact", head: true }).eq("user_id", s.id)).count)
    .toBe(1);

  await page.goto("/dashboard");
  await expect(page.getByText(/プレイ回数\s*1/).first()).toBeVisible();

  await page.goto("/ranking");
  await expect(page.locator("[data-me='true']").first()).toContainText("練習 花子");
  expect(errors).toEqual([]);
});

const CURSOR = "main span.underline.bg-brand-soft";
async function typeFor(page: Page, ms: number) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const t = await page.locator(CURSOR).first().textContent({ timeout: 2000 }).catch(() => null);
    if (t === null) return;
    await page.waitForTimeout(55);
    await page.keyboard.type(t === "␣" ? " " : t);
  }
}

test("評価テスト: 厳格モードで受験 → 提出 → レポート、担任が閲覧", async ({ page, browser }) => {
  const s = await createUser("student", "評価 太郎");
  const t = await createUser("teacher", "担任 先生");
  const { data: cls, error } = await admin.from("classes").insert({ name: "2年B組", teacher_id: t.id }).select("id").single();
  if (error) throw error;
  await admin.from("class_members").insert({ class_id: cls.id, user_id: s.id });

  await login(page, s.email, s.password);
  await page.goto("/test");
  await expect(page.getByTestId("rank-table")).toBeVisible();
  await expect(page.getByRole("button", { name: "テストを開始する" })).toBeDisabled();
  await page.getByRole("radio", { name: "情報" }).click();
  await page.getByRole("radio", { name: "1 分" }).click();
  await page.getByLabel("注意事項を確認しました").check();
  await page.getByRole("button", { name: "テストを開始する" }).click();
  await expect(page.getByTestId("countdown")).toBeVisible();
  await expect(page.locator(CURSOR).first()).toBeVisible({ timeout: 8000 });
  await expect(page.getByText("次のキー")).toHaveCount(0); // ガイドなし

  await typeFor(page, 4000);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(500);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText("画面離脱が記録されました（1 回）")).toBeVisible();
  await typeFor(page, 3000);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "提出する" }).click();
  await expect(page).toHaveURL(/\/test\/result\//, { timeout: 15_000 });
  const reportUrl = new URL(page.url()).pathname;

  await expect(page.getByTestId("student-name")).toHaveText("評価 太郎");
  await expect(page.getByTestId("eval-rank")).toHaveText(/^[SABCD]$/);
  await expect(page.getByTestId("radar-table").locator("tr")).toHaveCount(5);
  await expect(page.getByTestId("event-log")).toContainText("ウィンドウを離れた");

  // 担任は読める
  const ctx = await browser.newContext();
  const tp = await ctx.newPage();
  await login(tp, t.email, t.password);
  await tp.goto(reportUrl);
  await expect(tp.getByTestId("student-name")).toHaveText("評価 太郎");
  await expect(tp.getByTestId("report-sheet")).toContainText("2年B組");
  await ctx.close();

  // 他の生徒は読めない
  const o = await createUser("student", "他人");
  const ctx2 = await browser.newContext();
  const op = await ctx2.newPage();
  await login(op, o.email, o.password);
  await op.goto(reportUrl);
  await expect(op.getByText(/見つかりません/).first()).toBeVisible();
  await ctx2.close();
});

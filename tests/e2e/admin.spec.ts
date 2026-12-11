import { expect, test } from "@playwright/test";
import { acceptNextDialog, admin, cleanup, createUser, login, runId } from "./support";

test.afterAll(() => cleanup());

test("教員・生徒は /admin に入れない", async ({ page }) => {
  const t = await createUser("teacher", "ふつうの 教員");
  await login(page, t.email, t.password);
  await expect(page.locator("header").getByRole("link", { name: "管理", exact: true })).toHaveCount(0);
  await page.goto("/admin");
  await expect(page).toHaveURL("/home");
});

test("管理者: 教員アカウントの作成 → 検索 → ロール変更 → 削除・操作記録", async ({ page, browser }) => {
  const a = await createUser("admin", "管理 太郎");
  await login(page, a.email, a.password);
  await expect(page.locator("header").getByText("管理者", { exact: true })).toBeVisible();
  await page.locator("header").getByRole("link", { name: "管理", exact: true }).click();
  await expect(page).toHaveURL("/admin");
  await expect(page.getByTestId("official-sets").locator("li").first()).toBeVisible();

  // 教員アカウントを作成（仮パスワードを画面に表示。メールは送らない）
  const email = `staff-${runId()}@example.com`;
  await page.getByLabel("メールアドレス", { exact: true }).fill(email);
  await page.getByLabel("表示名").fill("新任 先生");
  await page.getByRole("button", { name: "アカウントを作成" }).click();
  const created = page.getByTestId("staff-temp-password");
  await expect(created).toContainText(email);
  const temp = (await created.locator("span").textContent())!;
  expect(temp).toMatch(/^[a-z2-9]{12}$/);

  // 作成された教員は初回ログインでパスワードを決める
  const ctx = await browser.newContext();
  const tp = await ctx.newPage();
  await login(tp, email, temp, "/account/setup");
  await tp.getByLabel("新しいパスワード", { exact: true }).fill("teach5678");
  await tp.getByLabel("新しいパスワード（確認）").fill("teach5678");
  await tp.getByRole("button", { name: "設定してはじめる" }).click();
  await expect(tp).toHaveURL("/home");
  await expect(tp.locator("header").getByText("教員", { exact: true })).toBeVisible();
  await ctx.close();

  // 検索
  await page.getByLabel("検索").fill(email);
  await page.getByRole("button", { name: "検索", exact: true }).click();
  await expect(page).toHaveURL(/q=/);
  const row = page.getByTestId("admin-user");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("新任 先生");
  await expect(row).toContainText("教員");

  // ロール変更（教員 → 管理者）
  acceptNextDialog(page);
  await row.getByLabel("新任 先生 のロール").selectOption("admin");
  await expect(row.getByTestId("admin-notice")).toHaveText("ロールを変更しました。");
  const { data: prof } = await admin.from("profiles").select("id, role").eq("display_name", "新任 先生").single();
  expect(prof?.role).toBe("admin");

  // 削除
  acceptNextDialog(page);
  await row.getByRole("button", { name: "削除" }).click();
  await expect(page.getByTestId("admin-user")).toHaveCount(0); // 一覧から消える
  const { data: gone } = await admin.from("profiles").select("id").eq("id", prof!.id);
  expect(gone).toEqual([]);

  // 操作記録（新しい順）
  await page.goto("/admin");
  const logs = page.getByTestId("audit-logs").locator("tr");
  await expect(logs.nth(0)).toContainText("アカウントの削除");
  await expect(logs.nth(1)).toContainText("ロールの変更");
  await expect(logs.nth(2)).toContainText("教員アカウントの作成");
  await expect(logs.nth(0)).toContainText(a.email);
});

test("管理者: ロールで絞り込む", async ({ page }) => {
  const a = await createUser("admin", "管理 次郎");
  await login(page, a.email, a.password);
  await page.goto("/admin?role=admin");
  const roles = await page.getByTestId("admin-user").locator("td:nth-child(3)").allTextContents();
  expect(roles.length).toBeGreaterThan(0);
  expect(new Set(roles)).toEqual(new Set(["管理者"]));
});

import { expect, test } from "@playwright/test";
import { cleanup, createUser } from "./support";

test.afterAll(() => cleanup());

test("トップページと未ログインのリダイレクト", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /指で覚えて/ })).toBeVisible();
  // 生徒の自己登録はない（新規登録ボタンは出さない）
  await expect(page.getByRole("link", { name: "新規登録" })).toHaveCount(0);
  await page.goto("/classes?tab=x");
  await expect(page).toHaveURL("/login?next=%2Fclasses%3Ftab%3Dx");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
});

test("「はじめて使う方へ」: 生徒は先生から ID を受け取る", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByRole("heading", { name: "はじめて使う方へ" })).toBeVisible();
  await expect(page.getByRole("button", { name: "登録する" })).toHaveCount(0);
});

test("教員: メールでログイン・失敗メッセージ・next・ログアウト", async ({ page }) => {
  const t = await createUser("teacher", "ログイン 教員");
  await page.goto("/login?next=/profile");
  await page.getByLabel("ログインID（教員はメールアドレス）").fill(t.email);
  await page.getByLabel("パスワード").fill("wrong-pass1");
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page.getByText("ログインID（メールアドレス）またはパスワードが正しくありません。")).toBeVisible();

  await page.getByLabel("パスワード").fill(t.password);
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page).toHaveURL("/profile");
  await expect(page.locator("header").getByText("教員", { exact: true })).toBeVisible();

  // ログイン済みで /login → /home
  await page.goto("/login");
  await expect(page).toHaveURL("/home");

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login/);
});

test("オープンリダイレクトを防ぐ", async ({ page }) => {
  const t = await createUser("teacher", "リダイレクト 教員");
  await page.goto("/login?next=//evil.example.com");
  await page.getByLabel("ログインID（教員はメールアドレス）").fill(t.email);
  await page.getByLabel("パスワード").fill(t.password);
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page).toHaveURL("/home");

  // ログインしていない別のブラウザで
  const p2 = await (await page.context().browser()!.newContext()).newPage();
  await p2.goto("/auth/callback?code=invalid-code&next=https://evil.example.com");
  await expect(p2).toHaveURL("/login?error=callback");
});

test("パスワードを忘れた: ログインID には先生への依頼を案内", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("メールアドレス").fill("26-1a-07");
  await page.getByRole("button", { name: "再設定のメールを送る" }).click();
  await expect(page.getByText("先生にパスワードの再発行を依頼してください")).toBeVisible();
});

test("ログインは画面に出る ID でなければ入れない（存在しない ID）", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("ログインID（教員はメールアドレス）").fill("99-zz-99");
  await page.getByLabel("パスワード").fill("pass1234");
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page.getByText("ログインID（メールアドレス）またはパスワードが正しくありません。")).toBeVisible();
});

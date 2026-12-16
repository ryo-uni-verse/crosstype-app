import { expect, test, type Page } from "@playwright/test";
import { acceptNextDialog, admin, cleanup, createUser, login, type TestUser } from "./support";

/**
 * 教員がログインIDを発行 → 生徒の初回設定 → 再発行・ニックネーム初期化・削除 → 退会 → 年度末の一括削除
 */
test.describe.configure({ mode: "serial" });

const prefix = `e2e-${Date.now().toString(36).slice(-6)}`;
const id = (n: number) => `${prefix}-${String(n).padStart(2, "0")}`;
const className = `E2E ${prefix}`;
const toFullWidth = (s: string) => s.replace(/[!-~]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0));

let teacher: TestUser;
let teacherPage: Page;
const passwords = new Map<string, string>();

const classCard = (page: Page, name = className) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name, exact: true }) });
const studentRow = (page: Page, loginId: string) =>
  page.getByTestId("class-student").filter({ hasText: loginId });

async function setUp(page: Page, loginId: string, nickname: string, password = "newpass123") {
  await expect(page).toHaveURL("/account/setup");
  await page.getByLabel("新しいパスワード", { exact: true }).fill(password);
  await page.getByLabel("新しいパスワード（確認）").fill(password);
  await page.getByLabel("ニックネーム").fill(nickname);
  await page.getByRole("button", { name: "設定してはじめる" }).click();
  await expect(page).toHaveURL("/home");
  passwords.set(loginId, password);
}

async function studentMenu(page: Page, loginId: string, item: string) {
  const row = studentRow(page, loginId);
  await row.getByText("操作 ▾").click();
  acceptNextDialog(page);
  await row.getByRole("button", { name: item }).click();
  return row;
}

test.beforeAll(async ({ browser }) => {
  teacher = await createUser("teacher", "発行 教員");
  teacherPage = await (await browser.newContext()).newPage();
  await login(teacherPage, teacher.email, teacher.password);
});

test.afterAll(async () => {
  await teacherPage.context().close();
  await cleanup([prefix]);
});

test("教員: クラス作成 → ID の頭を設定 → アカウントを発行", async () => {
  const page = teacherPage;
  await page.goto("/classes");
  await page.getByLabel("クラス名").fill(className);
  await page.getByRole("button", { name: "クラスを作成" }).click();
  await expect(page.getByText(`「${className}」を作成しました`)).toBeVisible();

  const card = classCard(page);
  // 形式の誤り → エラー
  await card.getByLabel("ログインIDの頭").fill("26 1A!");
  await card.getByRole("button", { name: "設定" }).click();
  await expect(card.getByLabel("ログインIDの頭")).toHaveAttribute("aria-invalid", "true");

  await card.getByLabel("ログインIDの頭").fill(prefix.toUpperCase());
  await card.getByRole("button", { name: "設定" }).click();
  await expect(card.getByText(`IDの頭を「${prefix}」にしました。`)).toBeVisible();

  await card.getByLabel("発行する出席番号").fill("1-3");
  await card.getByRole("button", { name: "アカウントを発行" }).click();
  const rows = card.getByTestId("issued-row");
  await expect(rows).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    const cells = await rows.nth(i).locator("td").allTextContents();
    expect(cells[0]).toBe(id(i + 1));
    expect(cells[1]).toMatch(/^[a-z2-9]{10}$/);
    passwords.set(cells[0], cells[1]);
  }

  // 同じ番号をもう一度 → 飛ばす
  await card.getByLabel("発行する出席番号").fill("3, 4");
  await card.getByRole("button", { name: "アカウントを発行" }).click();
  await expect(card.getByTestId("issued-row")).toHaveCount(1);
  await expect(card.getByText(`発行済みのため飛ばした ID: ${id(3)}`)).toBeVisible();
  passwords.set(id(4), (await card.getByTestId("issued-row").locator("td").nth(1).textContent())!);

  // 生徒の内部メールは画面にもランキング用の名前にも出ない
  await page.reload();
  await expect(studentRow(page, id(1))).toContainText(/プレイヤー\d{4}/);
  await expect(page.getByText("students.invalid")).toHaveCount(0);
});

test("生徒: 全角の ID でログイン → 初回設定（パスワード・ニックネーム）", async ({ page }) => {
  await login(page, toFullWidth(id(1)), passwords.get(id(1))!, "/account/setup");
  // 設定が済むまでほかの画面に入れない
  await page.goto("/play");
  await expect(page).toHaveURL("/account/setup");

  await page.getByLabel("新しいパスワード", { exact: true }).fill("newpass123");
  await page.getByLabel("新しいパスワード（確認）").fill("newpass123");
  await page.getByLabel("ニックネーム").fill(`たろう${id(1)}`);
  await page.getByRole("button", { name: "設定してはじめる" }).click();
  await expect(page.getByText("ログインIDを含むニックネームは使えません")).toBeVisible();

  await page.getByLabel("新しいパスワード", { exact: true }).fill("newpass123");
  await page.getByLabel("新しいパスワード（確認）").fill("newpass123");
  await page.getByLabel("ニックネーム").fill("タイピング太郎");
  await page.getByRole("button", { name: "設定してはじめる" }).click();
  await expect(page).toHaveURL("/home");
  await expect(page.locator("header").getByText("タイピング太郎")).toBeVisible();
  passwords.set(id(1), "newpass123");

  // プロフィールにはログイン ID が出る（内部のメールアドレスは出ない）
  await page.goto("/profile");
  await expect(page.getByText(id(1), { exact: true })).toBeVisible();
  await expect(page.getByText("students.invalid")).toHaveCount(0);

  // 仮パスワードはもう使えない
  const other = await page.context().browser()!.newContext();
  const p2 = await other.newPage();
  await p2.goto("/login");
  await p2.getByLabel("ログインID（教員はメールアドレス）").fill(id(1));
  await p2.getByLabel("パスワード").fill("wrongpass1");
  await p2.getByRole("button", { name: "ログイン" }).click();
  await expect(p2.getByText("パスワードが正しくありません")).toBeVisible();
  await other.close();
});

test("教員: 仮パスワードの再発行 → 生徒はもう一度初回設定", async ({ page }) => {
  await teacherPage.reload();
  const row = await studentMenu(teacherPage, id(1), "仮パスワードを再発行");
  const temp = row.getByTestId("temp-password").locator("span");
  await expect(temp).toHaveText(/^[a-z2-9]{10}$/);
  const password = (await temp.textContent())!;

  await login(page, id(1), password, "/account/setup");
  await setUp(page, id(1), "タイピング太郎", "again1234");
});

test("教員: ニックネームの初期化・アカウント削除", async ({ page }) => {
  await login(page, id(2), passwords.get(id(2))!, "/account/setup");
  await setUp(page, id(2), "ふさわしくない名前");

  await teacherPage.reload();
  await expect(studentRow(teacherPage, id(2))).toContainText("ふさわしくない名前");
  const row = await studentMenu(teacherPage, id(2), "ニックネームを初期化");
  await expect(row.getByText(/ニックネームを「プレイヤー\d{4}」に戻しました。/)).toBeVisible();

  await page.reload();
  await expect(page.locator("header").getByText(/プレイヤー\d{4}/)).toBeVisible();

  // 削除すると一覧から消える
  await studentMenu(teacherPage, id(2), "アカウントを削除");
  await expect(studentRow(teacherPage, id(2))).toHaveCount(0);
  const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("login_id", id(2));
  expect(count).toBe(0);
});

test("生徒: 退会（パスワード確認つき）", async ({ page }) => {
  await login(page, id(1), passwords.get(id(1))!);
  await page.goto("/profile");
  await page.getByRole("button", { name: "アカウントを削除する" }).click();
  await expect(page.getByText("確認のチェックを入れてください")).toBeVisible();

  await page.getByLabel("確認のためパスワードを入力").fill("wrongpass1");
  await page.getByLabel("学習データがすべて削除され、元に戻せないことを理解しました").check();
  await page.getByRole("button", { name: "アカウントを削除する" }).click();
  await expect(page.getByText("パスワードが正しくありません")).toBeVisible();

  await page.getByLabel("確認のためパスワードを入力").fill(passwords.get(id(1))!);
  await page.getByLabel("学習データがすべて削除され、元に戻せないことを理解しました").check();
  await page.getByRole("button", { name: "アカウントを削除する" }).click();
  await expect(page).toHaveURL("/login?error=deleted");
  await expect(page.getByText("アカウントを削除しました。ご利用ありがとうございました。")).toBeVisible();

  const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("login_id", id(1));
  expect(count).toBe(0);
});

test("教員: 年度末の一括削除（ほかのクラスにもいる生徒は外すだけ）", async ({ page }) => {
  // 03 はほかの先生のクラスにも参加している
  const other = await createUser("teacher", "別の 教員");
  const { data: otherClass, error } = await admin
    .from("classes")
    .insert({ name: `別クラス ${prefix}`, teacher_id: other.id })
    .select("join_code")
    .single();
  if (error) throw error;
  await login(page, id(3), passwords.get(id(3))!, "/account/setup");
  await setUp(page, id(3), "さんばん");
  await page.goto("/classes");
  await page.getByLabel("参加コード").fill(otherClass.join_code);
  await page.getByLabel("出席番号").fill("3");
  await page.getByRole("button", { name: "参加する" }).click();
  await expect(page.getByText("クラスに参加しました。")).toBeVisible();

  await teacherPage.reload();
  const card = classCard(teacherPage);
  await card.getByText("年度末の一括削除").click();
  await card.getByLabel(`確認のためクラス名「${className}」を入力`).fill("ちがう名前");
  await card.getByRole("button", { name: "クラスと生徒のアカウントを削除" }).click();
  await expect(card.getByLabel(`確認のためクラス名「${className}」を入力`)).toHaveAttribute("aria-invalid", "true");

  await card.getByLabel(`確認のためクラス名「${className}」を入力`).fill(className);
  await card.getByRole("button", { name: "クラスと生徒のアカウントを削除" }).click();
  await expect(
    teacherPage.getByText(`「${className}」と生徒 1 人のアカウントを削除しました。ほかのクラスにも所属している 1 人は、このクラスから外しました。`),
  ).toBeVisible();

  const { data } = await admin.from("profiles").select("login_id").like("login_id", `${prefix}-%`);
  expect(data?.map((p) => p.login_id)).toEqual([id(3)]);
  const { count } = await admin.from("classes").select("id", { count: "exact", head: true }).eq("name", className);
  expect(count).toBe(0);

  // 監査ログに残る
  const { data: logs } = await admin
    .from("audit_logs")
    .select("action, target_count")
    .eq("actor_id", teacher.id)
    .order("created_at");
  expect(logs?.map((l) => l.action)).toEqual(
    expect.arrayContaining(["issue_students", "reset_password", "reset_display_name", "delete_user", "delete_class_accounts"]),
  );
});

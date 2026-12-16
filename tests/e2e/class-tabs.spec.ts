import { expect, test } from "@playwright/test";
import { acceptNextDialog, admin, cleanup, createUser, login } from "./support";

/**
 * Step 2-A クラス管理画面
 *  - 上部のタブで 1 クラスずつ切り替える（選んだクラスの分だけ読み込む）
 *  - アーカイブ: タブから隠れる・「過去のクラスを表示」で出す・参加コードでの参加を受け付けない・戻せる
 *  - 新しいクラスを作るとそのクラスのタブが開く
 */
test.afterAll(() => cleanup());

test("クラスの切り替えタブ・遅延読み込み・アーカイブ", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const t = await createUser("teacher", "タブ 先生");
  const sa = await createUser("student", "タブ A さん");
  const sb = await createUser("student", "タブ B さん");
  const outsider = await createUser("student", "タブ 参加 さん");
  const names = ["タブ 1組", "タブ 2組", "タブ 3組"];
  const ids: string[] = [];
  const codes: string[] = [];
  for (const [i, name] of names.entries()) {
    const { data, error } = await admin
      .from("classes")
      .insert({ name, teacher_id: t.id, created_at: new Date(Date.now() - (10 - i) * 60_000).toISOString() })
      .select("id, join_code")
      .single();
    if (error) throw error;
    ids.push(data.id);
    codes.push(data.join_code);
  }
  await admin.from("class_members").insert([
    { class_id: ids[0], user_id: sa.id },
    { class_id: ids[1], user_id: sb.id },
  ]);

  await login(page, t.email, t.password);
  await page.goto("/classes");
  const tabs = page.getByTestId("class-tab");
  await expect(tabs).toHaveCount(3);
  await expect(tabs.nth(0)).toHaveAttribute("aria-current", "page");
  await expect(tabs.nth(0)).toContainText("1人");
  // 選んだクラスだけを表示・読み込む（ほかのクラスの生徒は出ない）
  await expect(page.getByRole("heading", { name: "タブ 1組", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "タブ 2組", exact: true })).toHaveCount(0);
  await expect(page.getByText("タブ A さん")).toBeVisible();
  await expect(page.getByText("タブ B さん")).toHaveCount(0);
  await expect(page.getByTestId("join-code")).toHaveText(codes[0]);

  // タブを切り替える
  await tabs.nth(1).click();
  await expect(page).toHaveURL(`/classes?class=${ids[1]}`);
  await expect(page.getByRole("heading", { name: "タブ 2組", exact: true })).toBeVisible();
  await expect(page.getByText("タブ B さん")).toBeVisible();
  await expect(page.getByText("タブ A さん")).toHaveCount(0);
  await expect(page.getByTestId("join-code")).toHaveText(codes[1]);

  // アーカイブ → 過去のクラスを表示した状態でそのクラスを開き直す
  acceptNextDialog(page);
  await page.getByRole("button", { name: "アーカイブする" }).click();
  await expect(page.getByText("「タブ 2組」をアーカイブしました。")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`class=${ids[1]}&archived=1`));
  await expect(page.getByTestId("join-code-disabled")).toBeVisible();
  await expect(tabs.filter({ hasText: "タブ 2組" })).toContainText("アーカイブ");
  // 記録はそのまま（生徒の概況は見られる）
  await expect(page.getByText("タブ B さん")).toBeVisible();

  // 過去のクラスを隠すと、タブは 2 つ
  await page.getByTestId("toggle-archived").click();
  await expect(tabs).toHaveCount(2);
  await expect(page.getByTestId("toggle-archived")).toHaveText("過去のクラスを表示（1）");
  await expect(tabs.filter({ hasText: "タブ 2組" })).toHaveCount(0);

  // アーカイブ中は参加コードで参加できない
  const sctx = await browser.newContext();
  const sp = await sctx.newPage();
  await login(sp, outsider.email, outsider.password);
  await sp.goto("/classes");
  await sp.getByLabel("参加コード").fill(codes[1]);
  await sp.getByLabel("出席番号").fill("5");
  await sp.getByRole("button", { name: "参加する" }).click();
  await expect(sp.getByText("このクラスは参加の受付を終了しています。")).toBeVisible();

  // 戻す → 再び参加できる
  await page.getByTestId("toggle-archived").click();
  await tabs.filter({ hasText: "タブ 2組" }).click();
  acceptNextDialog(page);
  await page.getByRole("button", { name: "アーカイブから戻す" }).click();
  await expect(page.getByText("「タブ 2組」をアーカイブから戻しました。")).toBeVisible();
  await expect(page.getByTestId("join-code")).toHaveText(codes[1]);
  await page.goto("/classes");
  await expect(tabs).toHaveCount(3);
  await expect(page.getByTestId("toggle-archived")).toHaveCount(0);

  await sp.getByLabel("参加コード").fill(codes[1]);
  await sp.getByLabel("出席番号").fill("5");
  await sp.getByRole("button", { name: "参加する" }).click();
  await expect(sp.getByText("クラスに参加しました。")).toBeVisible();
  await sctx.close();

  // 新しいクラスを作ると、そのクラスのタブが開く
  await page.getByText("＋ 新しいクラスを作成").click();
  await page.getByLabel("クラス名", { exact: true }).fill("タブ 4組");
  await page.getByRole("button", { name: "クラスを作成" }).click();
  await expect(page.getByText("「タブ 4組」を作成しました。")).toBeVisible();
  await expect(tabs).toHaveCount(4);
  await expect(tabs.nth(3)).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "タブ 4組", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

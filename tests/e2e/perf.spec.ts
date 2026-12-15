import { expect, test, type Page, type Request } from "@playwright/test";
import { cleanup, createUser, followGuide, login, RESULT } from "./support";

/**
 * Phase 8-A: 体感速度・応答性。
 * 「プレイ中は通信しない」「保存のあとに画面を描き直さない（問題データを送り直さない）」を確かめる。
 */
test.afterAll(() => cleanup());

/** アプリのサーバーへの通信（静的ファイルは除く）を記録する */
function recordAppRequests(page: Page) {
  const list: Request[] = [];
  const on = (r: Request) => {
    const url = new URL(r.url());
    if (url.origin !== new URL(page.url()).origin) return;
    if (url.pathname.startsWith("/_next/static") || url.pathname === "/favicon.ico") return;
    list.push(r);
  };
  page.on("request", on);
  return { list, stop: () => page.off("request", on) };
}

const isRsc = (r: Request) => r.headers()["rsc"] === "1";

test("プレイ中は通信せず、保存のあとも画面を描き直さない（ヘッダーの XP はその場で増える）", async ({ page }) => {
  const s = await createUser("student", "速度 さん");
  await login(page, s.email, s.password);

  // 移動先が最新になることも確かめるため、先にダッシュボードを開いておく
  await page.locator("aside").getByRole("link", { name: "ダッシュボード" }).click();
  await expect(page.getByTestId("summary-tiles")).toContainText("プレイ回数0");

  await page.goto("/play/range?units=info-1.society");
  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await page.getByRole("button", { name: "5問", exact: true }).click();
  const before = Number(await page.getByRole("progressbar", { name: "次のレベルまでの経験値" }).getAttribute("aria-valuenow"));
  await page.getByRole("button", { name: /スタート/ }).click();
  await expect(page.locator("p:has-text('次のキー') kbd")).toBeVisible();

  // プレイ中: 開始の記録（startPlay）が裏で 1 回出るだけで、打鍵・問題の切り替えでは通信しない
  await page.waitForTimeout(500);
  const typing = recordAppRequests(page);
  const firstKeys = 6;
  for (let i = 0; i < firstKeys; i++) {
    const label = await page.locator("p:has-text('次のキー') kbd").textContent();
    await page.waitForTimeout(110);
    await page.keyboard.type(label === "スペース" ? " " : label!);
  }
  typing.stop();
  expect(typing.list.map((r) => r.url())).toEqual([]);

  // 保存: Server Action 1 回だけ。ページ（問題データ）を描き直す RSC の通信がない
  const saving = recordAppRequests(page);
  await followGuide(page);
  await expect(page.getByRole("heading", { name: RESULT })).toBeVisible();
  await expect(page.getByTestId("summary-next-review")).not.toHaveText("記録を保存しています…");
  await page.waitForTimeout(1000);
  saving.stop();
  const posts = saving.list.filter((r) => r.method() === "POST");
  expect(posts).toHaveLength(1);
  const res = await posts[0].response();
  // 保存結果だけが返る（以前は描き直したページと問題データ約 100KB が付いていた）
  expect((await res!.body()).length).toBeLessThan(8_000);
  expect(saving.list.filter(isRsc)).toHaveLength(0);

  // ヘッダーの XP は保存結果からその場で増える
  await expect
    .poll(async () => Number(await page.getByRole("progressbar", { name: "次のレベルまでの経験値" }).getAttribute("aria-valuenow")))
    .toBeGreaterThan(before);

  // ほかの画面へ移ると、最新の記録が出る
  await page.locator("aside").getByRole("link", { name: "ダッシュボード" }).click();
  await expect(page.getByTestId("summary-tiles")).toContainText("プレイ回数1");
});

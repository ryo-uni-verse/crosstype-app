import { expect, test, type Page } from "@playwright/test";
import { acceptNextDialog, admin, cleanup, createUser, followGuide, login, RESULT, type TestUser } from "./support";

/**
 * 6-B 評価の公正さ
 *  - 速すぎる練習記録は「要確認」→ 担任が確認してランキングに載せる / 除外する
 *  - 評価テストの実施回: 作成 → 生徒が受験（回数制限・貼り付け・自動入力の記録）→ 成績一覧・CSV
 */
test.afterAll(() => cleanup());

async function classWith(teacher: TestUser, students: TestUser[], name: string) {
  const { data, error } = await admin.from("classes").insert({ name, teacher_id: teacher.id }).select("id").single();
  if (error) throw error;
  for (const s of students) await admin.from("class_members").insert({ class_id: data.id, user_id: s.id });
  return data.id;
}

async function playPractice(page: Page, delay: number) {
  await page.goto("/play");
  await page.getByRole("link", { name: /情報I 用語（情報デザイン/ }).click();
  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await page.getByRole("button", { name: "5", exact: true }).click();
  await page.getByRole("button", { name: "10問" }).click();
  await page.getByRole("button", { name: /スタート/ }).click();
  await expect(page.locator("p:has-text('次のキー') kbd")).toBeVisible();
  await followGuide(page, { delay });
  await expect(page.getByRole("heading", { name: RESULT })).toBeVisible();
}

test("速すぎる記録は要確認 → 担任が載せる → ランキングから除外", async ({ page, browser }) => {
  const s = await createUser("student", "高速 さん");
  const t = await createUser("teacher", "確認 先生");
  await classWith(t, [s], "公正 1組");

  await login(page, s.email, s.password);
  await playPractice(page, 35); // 実効WPM 150 超・毎秒 25 打鍵未満（人の上限を超えるが拒否はされない速さ）
  await expect(page.getByTestId("ranking-flagged")).toBeVisible();
  const { data: rec } = await admin.from("play_sessions").select("id, ranking_status, effective_wpm").eq("user_id", s.id).single();
  expect(rec?.ranking_status).toBe("flagged");
  expect(Number(rec?.effective_wpm)).toBeGreaterThan(150);

  // 要確認のあいだはランキングに出ない
  await page.goto("/ranking");
  await expect(page.locator("[data-me='true']")).toHaveCount(0);

  // 担任: 記録の確認 → 問題なし（載せる）
  const tctx = await browser.newContext();
  const tp = await tctx.newPage();
  await login(tp, t.email, t.password);
  await tp.goto("/ranking");
  await expect(tp.getByText(/確認が必要な記録が \d+ 件あります/)).toBeVisible();
  await tp.getByRole("link", { name: "記録の確認へ" }).click();
  const row = tp.getByTestId("review-record").filter({ hasText: "高速 さん" });
  await expect(row).toContainText("実効WPM が 150 を超えています");
  acceptNextDialog(tp);
  await row.getByRole("button", { name: "問題なし（載せる）" }).click();
  await expect(row).toHaveCount(0);

  await page.reload();
  await expect(page.locator("[data-me='true']").first()).toContainText("高速 さん");

  // ランキングの「除外」（理由を入力）
  await tp.goto("/ranking");
  const lrow = tp.getByTestId("leaderboard").locator("tr").filter({ hasText: "高速 さん" });
  tp.once("dialog", (d) => d.accept("練習用の自動入力"));
  await lrow.getByRole("button", { name: "除外" }).click();
  await expect(lrow).toHaveCount(0);
  await tp.goto("/ranking/review?status=excluded");
  await expect(tp.getByTestId("review-record").filter({ hasText: "高速 さん" })).toContainText("練習用の自動入力");
  await tctx.close();

  await page.reload();
  await expect(page.locator("[data-me='true']")).toHaveCount(0);
});

test("ほかの先生・生徒は記録の確認に入れない", async ({ page }) => {
  const s = await createUser("student", "ふつう さん");
  await login(page, s.email, s.password);
  await page.goto("/ranking/review");
  await expect(page).toHaveURL("/home");
});

const CURSOR = "main span.underline.bg-brand-soft";
async function typeFor(page: Page, ms: number) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const t = await page.locator(CURSOR).first().textContent({ timeout: 2000 }).catch(() => null);
    if (t === null) return;
    await page.waitForTimeout(90);
    await page.keyboard.type(t === "␣" ? " " : t);
  }
}

test("評価テストの実施回: 作成 → 受験（1 回まで）→ 成績一覧・CSV", async ({ page, browser }) => {
  const t = await createUser("teacher", "実施 先生");
  const s = await createUser("student", "受験 たろう");
  const s2 = await createUser("student", "未受験 はなこ");
  await classWith(t, [s, s2], "評定 2組");

  // 担任: 実施回を作る（既定は今から 1 時間）
  const tctx = await browser.newContext({ acceptDownloads: true });
  const tp = await tctx.newPage();
  await login(tp, t.email, t.password);
  await tp.goto("/classes");
  const card = tp.locator("section").filter({ has: tp.getByRole("heading", { name: "評定 2組", exact: true }) });
  await card.getByText("＋ 実施回を作成").click();
  await card.getByLabel("名前").fill("2学期 期末");
  await card.getByLabel("教科").selectOption("info");
  await card.getByLabel("制限時間").selectOption("60");
  await card.getByRole("button", { name: "実施回を作成" }).click();
  await expect(card.getByText("実施回「2学期 期末」を作成しました。")).toBeVisible();
  await expect(card.getByTestId("exam-item")).toContainText("受験期間中");

  // 生徒: 実施回が選ばれた状態で、教科・時間は固定
  await login(page, s.email, s.password);
  await page.goto("/test");
  const option = page.getByTestId("exam-option").filter({ hasText: "2学期 期末" });
  await expect(option).toHaveAttribute("aria-checked", "true");
  await expect(option).toContainText("あと 1 回受験できます");
  await expect(page.getByTestId("exam-locked")).toContainText("情報・1 分");
  await page.getByLabel("注意事項を確認しました").check();
  await page.getByRole("button", { name: "テストを開始する" }).click();
  await expect(page.locator(CURSOR).first()).toBeVisible({ timeout: 10_000 });

  await typeFor(page, 3000);
  // 貼り付け（記録だけされ、入力には使われない）と、スクリプトによるキー入力
  await page.keyboard.press("ControlOrMeta+v");
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true })));
  await typeFor(page, 3000);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "提出する" }).click();
  await expect(page).toHaveURL(/\/test\/result\//, { timeout: 15_000 });
  await expect(page.getByTestId("exam-title")).toHaveText("2学期 期末");
  // 生徒本人には印は見せない
  await expect(page.getByTestId("report-flags")).toHaveCount(0);

  // 2 回目はできない
  await page.goto("/test");
  const used = page.getByTestId("exam-option").filter({ hasText: "2学期 期末" });
  await expect(used).toBeDisabled();
  await expect(used).toContainText("受験回数を使い切りました");

  // 担任: 成績一覧
  await tp.reload();
  await card.getByRole("link", { name: "成績一覧" }).click();
  await expect(tp.getByRole("heading", { name: "2学期 期末" })).toBeVisible();
  const r1 = tp.getByTestId("exam-result").filter({ hasText: "受験 たろう" });
  await expect(r1.locator("td").nth(2)).toHaveText(/^[SABCD]$/);
  await expect(r1).toContainText("貼り付け");
  await expect(r1).toContainText("自動入力");
  await expect(tp.getByTestId("exam-result").filter({ hasText: "未受験 はなこ" })).toContainText("未受験");

  // レポート（担任には印が見える）
  await r1.locator("td").nth(2).getByRole("link").click();
  await expect(tp.getByTestId("report-flags")).toContainText("貼り付け");
  await expect(tp.getByTestId("event-log")).toContainText("貼り付けを試みた");
  await tp.goBack();

  // CSV
  const [dl] = await Promise.all([tp.waitForEvent("download"), tp.getByTestId("exam-csv").click()]);
  const csv = (await (await import("node:fs/promises")).readFile((await dl.path())!)).toString("utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain("実施回,2学期 期末");
  expect(csv).toMatch(/受験 たろう,1,1,[SABCD],/);
  expect(csv).toContain("未受験 はなこ,0,0,未受験");
  await tctx.close();

  // DB: 実施回に紐づき、回数は 1
  const { data: atts } = await admin.from("evaluation_attempts").select("exam_id, flags, paste_count, synthetic_keys").eq("user_id", s.id);
  expect(atts).toHaveLength(1);
  expect(atts![0].exam_id).not.toBeNull();
  expect(atts![0].paste_count).toBeGreaterThan(0);
  expect(atts![0].synthetic_keys).toBe(1);
});

import { expect, test, type Page } from "@playwright/test";
import { buildGraph, DEFAULT_PREFS } from "../../src/lib/typing";
import { admin, cleanup, createUser, login } from "./support";

test.afterAll(() => cleanup());

const UNIT = "情報I > モデル化とシミュレーション";

/** クイズの答えを打つ（ガイドは出ないので、問題文から答えを引いてローマ字で打つ） */
async function answer(page: Page, keysByHint: Map<string, string>) {
  const hint = (await page.locator("p:has-text('この用語は？') + p").textContent())?.trim() ?? "";
  const keys = keysByHint.get(hint);
  if (!keys) throw new Error(`unknown hint: ${hint}`);
  for (const k of keys) {
    await page.waitForTimeout(110);
    await page.keyboard.type(k);
  }
}

test("記憶の定着: 単元で絞ってクイズ → 振り返り一覧・復習の段階 → 今日の復習・ダッシュボード・クラスの定着率", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const s = await createUser("student", "定着 花子");
  const t = await createUser("teacher", "定着 先生");
  const { data: cls, error } = await admin.from("classes").insert({ name: "3年C組", teacher_id: t.id }).select("id").single();
  if (error) throw error;
  await admin.from("class_members").insert({ class_id: cls.id, user_id: s.id });

  const { data: set } = await admin.from("question_sets").select("id").like("title", "情報I 用語 2%").single();
  const { data: qs } = await admin.from("questions").select("id, prompt_hint, reading_kana").eq("set_id", set!.id).eq("unit", UNIT);
  expect(qs).toHaveLength(4);
  const keysByHint = new Map(qs!.map((q) => [q.prompt_hint!, buildGraph(q.reading_kana!, "romaji").preferredFrom(0, DEFAULT_PREFS)]));

  await login(page, s.email, s.password);
  await page.goto("/play");
  await page.getByRole("link", { name: /情報I 用語 2/ }).click();
  await expect(page.getByTestId("unit-filter")).toBeVisible();
  await page.getByRole("link", { name: "モデル化とシミュレーション（4）" }).click();
  await expect(page).toHaveURL(/unit=/);

  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await page.getByRole("button", { name: "クイズ（想起打ち）" }).click();
  await page.getByRole("button", { name: "5", exact: true }).click();
  await page.getByRole("button", { name: "全問（4問）" }).click();
  await page.getByRole("button", { name: /スタート/ }).click();

  // 1 問目はヒントを見てから答える → 「もう一度覚えよう」で意味と解説が出る
  await expect(page.getByText("この用語は？", { exact: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await answer(page, keysByHint);
  await expect(page.getByTestId("last-answer-missed")).toContainText("意味:");
  for (let i = 0; i < 3; i++) await answer(page, keysByHint);

  await expect(page.getByRole("heading", { name: "完走しました" })).toBeVisible();
  const review = page.getByTestId("term-review");
  await expect(review.getByTestId("term-review-item")).toHaveCount(4);
  await expect(review.getByText("◎ 初回正答")).toHaveCount(3);
  await expect(review.getByText("△ ヒント・ミスあり")).toHaveCount(1);
  // 保存されると、問題ごとに次の復習日が出る（初めての問題はすべて段階 1・明日）
  await expect(review.getByTestId("srs-badge")).toHaveCount(4);
  await expect(review.getByTestId("srs-badge").first()).toHaveText("覚えはじめ・次の復習 明日");
  await review.getByLabel(/つまずいた用語だけ/).check();
  await expect(review.getByTestId("term-review-item")).toHaveCount(1);

  const { data: stats } = await admin.from("user_question_stats").select("srs_stage").eq("user_id", s.id);
  expect(stats!.map((r) => r.srs_stage)).toEqual([1, 1, 1, 1]);

  // 翌日になったことにする（復習日を今日に）
  await admin.from("user_question_stats").update({ srs_due_on: new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10) }).eq("user_id", s.id);

  await page.goto("/home");
  await expect(page.getByTestId("home-review-due")).toHaveText("4");
  await page.getByRole("link", { name: "復習を始める" }).click();
  await expect(page).toHaveURL(/\/play\/review$/);
  await expect(page.getByTestId("review-due")).toHaveText("4");
  await expect(page.getByTestId("review-new")).toHaveText("16");
  await page.getByRole("link", { name: "情報", exact: true }).click();
  await expect(page.getByTestId("review-due")).toHaveText("4");
  await expect(page.getByText("クイズ（想起打ち）（思い出せたかで")).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByTestId("retention-chart")).toBeVisible();
  await expect(page.getByTestId("retention-total")).toContainText("今日の復習 4");

  // 担任: クラス全体の定着
  const ctx = await browser.newContext();
  const tp = await ctx.newPage();
  await login(tp, t.email, t.password);
  await tp.goto("/classes");
  const row = tp.getByTestId("class-retention").locator("tr", { hasText: "情報" });
  await expect(row).toContainText("0%");
  await expect(row.locator("td").nth(3)).toHaveText("4");
  await ctx.close();
  expect(errors).toEqual([]);
});

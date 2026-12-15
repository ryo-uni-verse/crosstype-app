import { expect, test, type Page } from "@playwright/test";
import { buildGraph, DEFAULT_PREFS } from "../../src/lib/typing";
import { admin, cleanup, createUser, login, openPracticeSet } from "./support";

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
  await openPracticeSet(page, /情報I 用語 2/);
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
  // 1 日 10 問まで。新しい用語は 1 回 3 問まで
  await expect(page.getByTestId("review-new")).toHaveText("3");
  await expect(page.getByTestId("review-answered")).toHaveText("0 / 10 問");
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

test("今日の復習: 1 日 10 問まで → 今日の復習クリア。復習日にヒントなし・ミスなしが 2 回続くと卒業", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const s = await createUser("student", "卒業 太郎");
  const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);

  const { data: set } = await admin.from("question_sets").select("id").like("title", "情報I 用語 2%").single();
  const { data: qs } = await admin.from("questions").select("id, prompt_hint, reading_kana").eq("set_id", set!.id).eq("unit", UNIT);
  const keysByHint = new Map(qs!.map((q) => [q.prompt_hint!, buildGraph(q.reading_kana!, "romaji").preferredFrom(0, DEFAULT_PREFS)]));
  // 復習日が来た 3 問: 2 問は前回の復習日もヒントなし・ミスなし（あと 1 回で卒業）
  const [a, b, c] = qs!;
  const { error } = await admin.from("user_question_stats").insert([
    { user_id: s.id, question_id: a.id, attempts: 3, srs_stage: 3, srs_due_on: today, clean_streak: 1 },
    { user_id: s.id, question_id: b.id, attempts: 3, srs_stage: 3, srs_due_on: today, clean_streak: 1 },
    { user_id: s.id, question_id: c.id, attempts: 3, srs_stage: 4, srs_due_on: today, clean_streak: 0 },
  ]);
  if (error) throw error;
  // 今日はすでに復習で 8 問答えた（別の端末で答えた分も DB で数える）
  const { error: e2 } = await admin.from("play_sessions").insert({
    user_id: s.id, mode: "review", format: "quiz", subject: "info", duration_sec: 60, correct_keys: 80,
    miss_count: 0, questions_answered: 8, wpm: 20, accuracy: 100, effective_wpm: 20,
  });
  if (e2) throw e2;

  await login(page, s.email, s.password);
  await page.goto("/play/review?subject=info");
  // 残りは 2 問。復習日が来た用語（段階の低い順）が優先で、新しい用語は出ない
  await expect(page.getByTestId("review-answered")).toHaveText("8 / 10 問");
  await expect(page.getByTestId("review-due")).toHaveText("2");
  await expect(page.getByTestId("review-new")).toHaveText("0");

  await page.getByRole("button", { name: /スタート/ }).click();
  await expect(page.getByText("この用語は？", { exact: true })).toBeVisible();
  for (let i = 0; i < 2; i++) await answer(page, keysByHint);

  await expect(page.getByRole("heading", { name: "完走しました" })).toBeVisible();
  const cleared = page.getByTestId("review-cleared");
  await expect(cleared).toContainText("今日の復習クリア");
  await expect(cleared).toContainText("2 語が卒業しました");
  // 同じ問題のやり直し・「もう少しやる」は出さない
  await expect(page.getByRole("button", { name: /もう一度/ })).toHaveCount(0);
  await expect(page.getByTestId("srs-badge").first()).toHaveText("卒業しました（定着済み）");

  const { data: stats } = await admin.from("user_question_stats").select("question_id, srs_stage, srs_due_on").eq("user_id", s.id);
  const byId = new Map(stats!.map((r) => [r.question_id, r]));
  expect(byId.get(a.id)).toMatchObject({ srs_stage: 5, srs_due_on: null });
  expect(byId.get(b.id)).toMatchObject({ srs_stage: 5, srs_due_on: null });
  // 上限に達したので、残りの 1 問は出題されず明日以降に回る
  expect(byId.get(c.id)).toMatchObject({ srs_stage: 4, srs_due_on: today });

  // 開き直しても今日はクリアのまま（残っている復習日の用語は明日以降）
  await page.goto("/play/review?subject=info");
  await expect(page.getByTestId("review-cleared")).toBeVisible();
  await expect(page.getByTestId("review-answered")).toHaveText("10 / 10 問");
  await expect(page.getByRole("button", { name: /スタート/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

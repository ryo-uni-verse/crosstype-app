import { expect, test } from "@playwright/test";
import type { Database } from "../../src/types/database";
import { acceptNextDialog, admin, cleanup, createUser, login, refreshPublicCache, runId } from "./support";

/**
 * Step 3-0: 問題の大量追加への備え
 *   - 範囲・問題集の練習は、ブラウザへ 1 回分（50 問）だけ送る
 *   - 1,000 行を超えても、CSV の書き出し・苦手練習の「間違えた問題」が欠けない
 *   - 問題の確認で、単元・作り手で絞り、表示しきれない分は「続き」を読み込める
 * 試験用の問題集（公式）を作り、終わったら消してキャッシュを作り直す。
 */
const sets: string[] = [];

test.afterAll(async ({ browser }) => {
  for (const id of sets) await admin.from("question_sets").delete().eq("id", id);
  await cleanup();
  await refreshPublicCache(browser);
});

type QuestionRow = Omit<Database["public"]["Tables"]["questions"]["Insert"], "set_id" | "input_type">;

async function createOfficialSet(title: string, rows: QuestionRow[]) {
  const { data: set, error } = await admin
    .from("question_sets")
    .insert({ subject: "info", title, description: "", is_public: true, is_official: true, created_by: null })
    .select("id")
    .single();
  if (error) throw error;
  sets.push(set.id);
  for (let i = 0; i < rows.length; i += 500) {
    const { error: e } = await admin.from("questions").insert(rows.slice(i, i + 500).map((r) => ({ set_id: set.id, input_type: "romaji" as const, ...r })));
    if (e) throw e;
  }
  return set.id;
}

/** ページの HTML（サーバーが送る出題データを含む）に出てくる、試験用の問題の表示 */
async function sentQuestions(page: import("@playwright/test").Page, path: string, prefix: string) {
  const html = await (await page.request.get(path)).text();
  return new Set(html.match(new RegExp(`${prefix}\\d+`, "g")) ?? []);
}

test("範囲・問題集の練習: 多い範囲は 1 回分だけを送る（選び直すと入れ替わる）", async ({ page, browser }) => {
  const id = runId();
  const prefix = `規模${id}語`;
  const setId = await createOfficialSet(`規模の試験 ${id}`, Array.from({ length: 120 }, (_, i) => ({
    display_text: `${prefix}${i}`,
    reading_kana: "きぼのしけん",
    prompt_hint: `規模の試験の説明 ${i}`,
    unit_id: "info-2.inquiry",
    status: "published",
    origin: "teacher",
    sort_order: i,
  })));
  await refreshPublicCache(browser);

  const s = await createUser("student", "規模 練習");
  await login(page, s.email, s.password);

  // 範囲の練習: 120 問のうち 50 問だけがページに入る
  const rangePath = "/play/range?units=info-2.inquiry";
  await page.goto(rangePath);
  await expect(page.getByTestId("sample-notice")).toContainText("120 問から、まだ覚えていない問題を優先して 50 問");
  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await expect(page.getByRole("button", { name: "選んだ50問" })).toBeVisible();
  const first = await sentQuestions(page, rangePath, prefix);
  expect(first.size).toBe(50);
  // 同じ状態で開き直しても同じ問題（先読みした内容と表示が食い違わない）
  expect([...(await sentQuestions(page, rangePath, prefix))].sort()).toEqual([...first].sort());

  // 「別の問題を選ぶ」で入れ替わる
  await page.getByRole("link", { name: "別の問題を選ぶ" }).click();
  await expect(page).toHaveURL(/[?&]s=1/);
  await expect(page.getByTestId("sample-notice")).toBeVisible();
  const second = await sentQuestions(page, `${rangePath}&s=1`, prefix);
  expect(second.size).toBe(50);
  expect([...second].some((q) => !first.has(q))).toBe(true);

  // 問題集の練習も同じ
  await page.goto(`/play/practice?set=${setId}`);
  await expect(page.getByTestId("sample-notice")).toContainText("120 問から");
  expect((await sentQuestions(page, `/play/practice?set=${setId}`, prefix)).size).toBe(50);

  // 50 問以下の範囲は今までどおり全部（案内は出ない）
  await page.goto("/play/range?units=phys-basic.motion");
  await expect(page.getByRole("button", { name: /丁寧モード/ })).toBeVisible();
  await expect(page.getByTestId("sample-notice")).toHaveCount(0);
});

test("1,000 行を超えても欠けない: CSV の書き出しと、苦手練習の間違えた問題", async ({ page, browser }) => {
  const id = runId();
  const prefix = `大量${id}語`;
  await createOfficialSet(`大量の試験 ${id}`, Array.from({ length: 1100 }, (_, i) => ({
    display_text: `${prefix}${i}`,
    reading_kana: "たいりょう",
    prompt_hint: `大量の試験の説明 ${i}`,
    unit_id: "info-2.content",
    status: "published",
    origin: "teacher",
    sort_order: i,
  })));
  await refreshPublicCache(browser);

  // CSV の書き出し（情報II の全問題。以前は 1,000 行で切れていた）
  const a = await createUser("admin", "規模 管理者");
  await login(page, a.email, a.password);
  const csv = await (await page.request.get("/questions/export?course=info-2")).text();
  const lines = csv.trim().split(/\r?\n/);
  expect(lines.filter((l) => l.includes(prefix))).toHaveLength(1100);
  const { count } = await admin.from("questions").select("id", { count: "exact", head: true }).eq("course_id", "info-2");
  expect(lines.length - 1).toBe(count);

  // 苦手練習: 間違えた問題は、無作為に選ぶ候補（400 問）に入らなくても「間違えた用語」に出る
  const s = await createUser("student", "規模 苦手");
  const { data: last } = await admin.from("questions").select("id").eq("display_text", `${prefix}1099`).single();
  const { error } = await admin
    .from("user_question_stats")
    .insert({ user_id: s.id, question_id: last!.id, attempts: 2, wrong_attempts: 2, last_played_at: new Date().toISOString() });
  if (error) throw error;
  await page.context().clearCookies();
  await login(page, s.email, s.password);
  for (const path of ["/play/weakness?subject=info", "/play/weakness"]) {
    await page.goto(path);
    await expect(page.getByText(`${prefix}1099`).first()).toBeVisible();
  }
});

test("問題の確認: 単元・作り手で絞り込み、確認し終えたら続きを読み込む", async ({ page }) => {
  const id = runId();
  const prefix = `確認${id}語`;
  await createOfficialSet(`確認の試験 ${id}`, Array.from({ length: 205 }, (_, i) => ({
    display_text: `${prefix}${i}`,
    reading_kana: "かくにん",
    prompt_hint: `確認の試験の説明 ${i}`,
    unit_id: "info-2.inquiry",
    status: "review",
    origin: "teacher",
    sort_order: i,
  })));
  const a = await createUser("admin", "規模 確認");
  await login(page, a.email, a.password);

  // 作り手「AI 下書き」: seed の情報IIの探究の単元の確認待ちだけ
  await page.goto("/questions/review?course=info-2");
  const filter = page.getByTestId("review-filter");
  await filter.getByLabel("単元").selectOption("info-2.inquiry");
  await filter.getByLabel("作り手").selectOption("ai_draft");
  await filter.getByRole("button", { name: "表示" }).click();
  await expect(page).toHaveURL(/unit=info-2.inquiry/);
  await expect(page.getByRole("link", { name: /確認待ち/ })).toContainText("9");
  await expect(page.getByTestId("review-list").locator("li")).toHaveCount(9);

  // 作り手「先生」: 205 問のうち 200 問を表示 → すべて選んで公開 → 続きの 5 問
  await page.getByTestId("review-filter").getByLabel("作り手").selectOption("teacher");
  await page.getByTestId("review-filter").getByRole("button", { name: "表示" }).click();
  await expect(page.getByRole("link", { name: /確認待ち/ })).toContainText("205");
  await expect(page.getByText("205 問のうち、先頭の 200 問を表示しています")).toBeVisible();
  await expect(page.getByTestId("review-list").locator("li")).toHaveCount(200);
  await page.getByLabel("すべて選ぶ").check();
  acceptNextDialog(page);
  await page.getByRole("button", { name: "選んだ問題を公開" }).click();
  await expect(page.getByText("200 問を公開しました。")).toBeVisible();
  await page.getByTestId("review-more").click();
  await expect(page.getByTestId("review-list").locator("li")).toHaveCount(5);
  await expect(page.getByRole("link", { name: /確認待ち/ })).toContainText("5");
});

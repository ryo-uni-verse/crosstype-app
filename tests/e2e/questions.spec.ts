import { expect, test } from "@playwright/test";
import { acceptNextDialog, admin, cleanup, createUser, login, refreshPublicCache } from "./support";

// 取り込んだ問題（化学基礎の公式問題集）を消す
/** seed の AI 下書きのうち化学基礎のもの（この試験の確認待ちの一覧に混ざらないように、試験中だけ下書きにする） */
async function seedChemDraftIds(): Promise<string[]> {
  const { data, error } = await admin
    .from("questions")
    .select("id")
    .eq("course_id", "chem-basic")
    .eq("origin", "ai_draft")
    .like("key", "ai/%");
  if (error) throw error;
  const { data: d2, error: e2 } = await admin
    .from("question_sets")
    .select("id")
    .eq("title", "化学基礎 化学式（AI 下書き）")
    .single();
  if (e2) throw e2;
  const { data: d3, error: e3 } = await admin.from("questions").select("id").eq("set_id", d2.id);
  if (e3) throw e3;
  return [...data, ...d3].map((q) => q.id);
}

test.afterAll(async ({ browser }) => {
  await admin.from("questions").update({ status: "review" }).in("id", await seedChemDraftIds());
  await admin.from("question_sets").delete().eq("course_id", "chem-basic").eq("is_official", true);
  // 公開した問題を DB から直接消したので、公開データのキャッシュを作り直す
  await refreshPublicCache(browser);
  await cleanup();
});

const H = "キー,単元,形式,問題,読み,入力,ヒント,解説,難易度,作成,出典,追加情報";

test("問題管理: 管理者が教科担当を設定 → CSV 検証・差分 → 反映（確認待ち）→ 確認で公開・差し戻し → 網羅状況・書き出し", async ({
  page,
  browser,
}) => {
  const a = await createUser("admin", "管理 花子");
  const t = await createUser("teacher", "化学 担当");
  const other = await createUser("teacher", "担当なし 先生");

  // 担当教科が無い教員は確認・取り込みができない
  {
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    await login(p, other.email, other.password);
    await p.locator("header").getByRole("link", { name: "問題管理" }).click();
    await expect(p).toHaveURL("/questions");
    await expect(p.getByText("担当教科が設定されていません")).toBeVisible();
    await p.goto("/questions/import");
    await expect(p.getByText("担当教科が設定されていません")).toBeVisible();
    await ctx.close();
  }

  // 管理者が教科担当（理科）を設定
  await login(page, a.email, a.password);
  await page.goto(`/admin?q=${encodeURIComponent(t.email)}`);
  const row = page.getByTestId("admin-user");
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: `${t.name} さんの担当教科を変更` }).click();
  await row.getByLabel("理科").check();
  await row.getByRole("button", { name: "保存" }).click();
  await expect(row.getByTestId("subject-editors")).toHaveText("理科");
  const { data: ed } = await admin.from("subject_editors").select("subject").eq("user_id", t.id);
  expect(ed).toEqual([{ subject: "science" }]);

  // 教科担当: CSV を検証 → エラーがあると反映できない
  const ctx = await browser.newContext();
  const tp = await ctx.newPage();
  await login(tp, t.email, t.password);
  await tp.goto("/questions/import?course=chem-basic");
  await expect(tp.getByLabel("1. 科目")).toHaveValue("chem-basic");
  // 担当外の教科（情報）は選べない
  await expect(tp.getByLabel("1. 科目").locator("option", { hasText: "情報I" })).toHaveCount(0);

  await tp.getByText("CSV を貼り付ける").click();
  await tp.getByLabel("CSV の内容").fill([H, ",物質の構成,化学式,H₂O,,英字,水,,,,,", ",ない単元,用語,原子,げんし,かな,物質をつくる粒子,,,,,"].join("\n"));
  await tp.getByRole("button", { name: "3. 検証して差分を見る" }).click();
  await expect(tp.getByTestId("diff-errors")).toHaveText("2");
  await expect(tp.getByTestId("import-preview").getByText(/化学式は半角英数字/).first()).toBeVisible();
  await expect(tp.getByRole("button", { name: "4. 反映する" })).toBeDisabled();

  // 直して検証 → 追加 2 → 反映
  await tp.getByLabel("CSV の内容").fill(
    [
      H,
      ",物質の構成,化学式,H2O,,英字,水,水分子は折れ線形。,,先生,,",
      ",物質の変化とその利用,用語,電離度,でんりど,かな,電解質のうち電離しているものの割合,強酸では 1 に近い。,,AI 下書き,,",
    ].join("\n"),
  );
  await tp.getByRole("button", { name: "3. 検証して差分を見る" }).click();
  await expect(tp.getByTestId("diff-errors")).toHaveText("0");
  await expect(tp.getByTestId("diff-added")).toHaveText("2");
  acceptNextDialog(tp);
  await tp.getByRole("button", { name: "4. 反映する" }).click();
  await expect(tp.getByText("追加 2 問・変更 0 問・停止 0 問")).toBeVisible();

  const { data: imported } = await admin
    .from("questions")
    .select("id, key, status, origin, unit, question_sets!inner(course_id)")
    .eq("question_sets.course_id", "chem-basic")
    .order("sort_order");
  expect(imported?.map((q) => [q.status, q.origin, q.unit])).toEqual([
    ["review", "teacher", "化学基礎 > 物質の構成"],
    ["review", "ai_draft", "化学基礎 > 物質の変化とその利用"],
  ]);

  // seed の化学基礎の AI 下書き（同じ科目の確認待ち）は、このテストの間だけ下書きにして一覧から外す（afterAll で戻す）
  await admin.from("questions").update({ status: "draft" }).in("id", await seedChemDraftIds());

  // 確認: P で公開、R で差し戻し（理由を書いて Enter）
  await tp.goto("/questions/review?course=chem-basic");
  const card = tp.getByTestId("review-current");
  await expect(card).toContainText("H2O");
  await expect(card).toHaveAttribute("data-keys", "on");
  await tp.keyboard.press("p");
  await expect(tp.getByText("1 問を公開しました。")).toBeVisible();
  await expect(card).toContainText("電離度");
  await tp.keyboard.press("r");
  await tp.getByLabel("差し戻す理由（作った人へのメモ）").fill("ヒントを教科書の定義に合わせてください");
  await tp.keyboard.press("Enter");
  await expect(tp.getByText("この条件の問題はありません")).toBeVisible();

  const { data: after } = await admin
    .from("questions")
    .select("display_text, status, reviewed_by, review_note")
    .in("id", imported!.map((q) => q.id))
    .order("sort_order");
  expect(after).toEqual([
    { display_text: "H2O", status: "published", reviewed_by: t.id, review_note: null },
    { display_text: "電離度", status: "draft", reviewed_by: null, review_note: "ヒントを教科書の定義に合わせてください" },
  ]);

  // 網羅状況・書き出し
  await tp.goto("/questions");
  await expect(tp.getByText("あなたの担当教科: 理科")).toBeVisible();
  await tp.getByTestId("coverage-chem-basic").locator("summary").click();
  await expect(tp.getByTestId("coverage-chem-basic")).toContainText("確認待ち 0");
  const res = await tp.request.get("/questions/export?course=chem-basic");
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain("キー,単元,形式,問題");
  expect(body).toMatch(/H2O,.*公開/);
  expect(body).toMatch(/電離度,.*下書き/);
  await ctx.close();

  // 生徒には公開した問題だけが出る
  const s = await createUser("student", "生徒 さん");
  const sctx = await browser.newContext();
  const sp = await sctx.newPage();
  await login(sp, s.email, s.password);
  await expect(sp.locator("header").getByRole("link", { name: "問題管理" })).toHaveCount(0);
  await sp.goto("/play?subject=science");
  await sp.getByTestId("set-list").locator("summary").click();
  const setLink = sp.getByTestId("set-list").getByRole("link", { name: /^化学基礎 / });
  await expect(setLink).toContainText("1問");
  await sctx.close();
});

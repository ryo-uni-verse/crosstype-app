import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page, type Request } from "@playwright/test";
import type { Database } from "../../src/types/database";
import { admin, cleanup, createUser, followGuide, login, RESULT } from "./support";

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
  // 応答の中身は届いた時点で読む（あとで読むと、ページの移動があったときに読めない）
  const saveBody = page
    .waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).origin === new URL(page.url()).origin)
    // CDP が中身を先に捨てることがあるので、そのときは転送量（圧縮後でも 100KB の描き直しなら 8KB を超える）で見る
    .then(async (r) => (await r.body().catch(() => null))?.length ?? (await r.request().sizes()).responseBodySize);
  await followGuide(page);
  await expect(page.getByRole("heading", { name: RESULT })).toBeVisible();
  await expect(page.getByTestId("summary-next-review")).not.toHaveText("記録を保存しています…");
  await page.waitForTimeout(1000);
  saving.stop();
  const seen = saving.list.map((r) => `${r.method()} ${r.resourceType()} ${r.url()} rsc=${r.headers()["rsc"] ?? ""}`).join("\n");
  // ページ全体の読み込み直しもない
  expect(saving.list.filter((r) => r.resourceType() === "document"), seen).toHaveLength(0);
  expect(saving.list.filter((r) => r.method() === "POST"), seen).toHaveLength(1);
  // 保存結果だけが返る（以前は描き直したページと問題データ約 100KB が付いていた）
  expect(await saveBody).toBeLessThan(8_000);
  expect(saving.list.filter(isRsc), seen).toHaveLength(0);

  // ヘッダーの XP は保存結果からその場で増える
  await expect
    .poll(async () => Number(await page.getByRole("progressbar", { name: "次のレベルまでの経験値" }).getAttribute("aria-valuenow")))
    .toBeGreaterThan(before);

  // ほかの画面へ移ると、最新の記録が出る
  await page.locator("aside").getByRole("link", { name: "ダッシュボード" }).click();
  await expect(page.getByTestId("summary-tiles")).toContainText("プレイ回数1");
});

test("通信が切れていても記録は「保存待ち」になり、通信が戻ると自動で保存される", async ({ page, context }) => {
  const s = await createUser("student", "保存待ち さん");
  await login(page, s.email, s.password);

  await page.goto("/play/range?units=info-1.society");
  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await page.getByRole("button", { name: "5問", exact: true }).click();
  await page.getByRole("button", { name: /スタート/ }).click();
  await expect(page.locator("p:has-text('次のキー') kbd")).toBeVisible();
  // 開始の記録（保存用の ID）を受け取るまで待ってから通信を切る
  await page.waitForTimeout(1000);
  await context.setOffline(true);
  await followGuide(page);
  await expect(page.getByRole("heading", { name: RESULT })).toBeVisible();
  await expect(page.getByTestId("save-pending")).toContainText("保存待ち");
  const stored = await page.evaluate(() => localStorage.getItem("crosstype:pending-saves:v1"));
  expect(JSON.parse(stored!)).toHaveLength(1);

  // 通信が戻ると自動で保存し、結果画面の表示も切り替わる
  await context.setOffline(false);
  await expect(page.getByTestId("save-pending")).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByText(/日目・記録を保存しました/)).toBeVisible();
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem("crosstype:pending-saves:v1")))!)).toEqual([]);

  await page.locator("aside").getByRole("link", { name: "ダッシュボード" }).click();
  await expect(page.getByTestId("summary-tiles")).toContainText("プレイ回数1");
});

test("公開中の問題はサーバーにキャッシュし、seed を直接流したときは管理画面の「キャッシュを更新」ですぐ反映できる", async ({ browser }) => {
  const UNIT = "earth-basic.planet";
  const marker = `キャッシュ確認${Date.now().toString(36)}`;
  const s = await createUser("student", "キャッシュ 生徒");
  const a = await createUser("admin", "キャッシュ 管理者");
  const sp = await (await browser.newContext()).newPage();
  const ap = await (await browser.newContext()).newPage();
  await login(sp, s.email, s.password);
  await login(ap, a.email, a.password);
  const refreshCache = async () => {
    await ap.goto("/admin");
    await ap.getByRole("button", { name: "公開データのキャッシュを更新" }).click();
    await expect(ap.getByTestId("cache-refreshed")).toContainText("キャッシュを更新しました");
  };
  /** 範囲の練習画面が受け取った問題に marker が入っているか（問題データはページに埋め込まれる） */
  const served = async () => {
    const res = await sp.request.get(`/play/range?units=${UNIT}`);
    expect(res.status()).toBe(200);
    return (await res.text()).includes(marker);
  };

  await served(); // キャッシュを作る

  // seed.sql を SQL Editor で直接流したのと同じ（アプリを通らない変更）
  const { data: set } = await admin
    .from("question_sets")
    .select("id")
    .eq("is_official", true)
    .eq("is_official_test_pool", false)
    .eq("subject", "science")
    .limit(1)
    .single();
  const { data: q, error } = await admin
    .from("questions")
    .insert({
      set_id: set!.id,
      display_text: marker,
      reading_kana: "きゃっしゅ",
      input_type: "romaji",
      kind: "term",
      unit_id: UNIT,
      unit: "地学基礎 > 惑星としての地球",
      status: "published",
      key: `e2e-cache-${Date.now()}`,
    })
    .select("id")
    .single();
  expect(error).toBeNull();
  try {
    // キャッシュがあるあいだは前の内容のまま（DB に毎回問い合わせていない）
    expect(await served()).toBe(false);
    // 管理画面から更新すると、次の読み込みで新しい内容になる
    await refreshCache();
    expect(await served()).toBe(true);
  } finally {
    await admin.from("questions").delete().eq("id", q!.id);
    await refreshCache();
  }
  expect(await served()).toBe(false);
});

test("範囲を選ぶと練習画面を先読みし、押した瞬間に開く（範囲の記録は裏で送る）", async ({ page }) => {
  const s = await createUser("student", "先読み さん");
  await login(page, s.email, s.password);
  await page.goto("/play/course/info-1");
  const form = page.getByTestId("range-form");
  await expect(form).toBeVisible();

  // 選んで少し待つと、問題まで含めて先読みされる
  const prefetched = page.waitForResponse(
    (r) => r.url().includes("/play/range?units=") && r.request().headers()["next-router-prefetch"] === "2",
  );
  await form.getByRole("checkbox").first().check();
  await prefetched;
  await page.waitForTimeout(300);

  const clicking = recordAppRequests(page);
  await form.getByRole("button", { name: "選んだ範囲で練習" }).click();
  await expect(page.getByRole("button", { name: /スタート/ })).toBeVisible();
  await page.waitForTimeout(500);
  clicking.stop();
  // 押したあとはページを取りに行かず、範囲の記録（前回の範囲）だけを送る
  expect(clicking.list.filter((r) => isRsc(r) && !r.headers()["next-router-prefetch"])).toHaveLength(0);
  expect(clicking.list.filter((r) => r.method() === "POST").map((r) => new URL(r.url()).pathname)).toEqual(["/play/range/record"]);

  await page.goto("/play/course/info-1");
  await expect(page.getByTestId("continue-last-range")).toBeVisible();
});

test("教科の絞り込みはブラウザだけで切り替わり、URL に残る（戻るで元に戻る）", async ({ page }) => {
  const s = await createUser("student", "絞り込み さん");
  await login(page, s.email, s.password);
  await page.goto("/play");
  await expect(page.getByTestId("courses-info")).toBeVisible();
  await expect(page.getByTestId("courses-science")).toBeVisible();

  const filtering = recordAppRequests(page);
  await page.getByRole("link", { name: "情報", exact: true }).click();
  await expect(page).toHaveURL(/\/play\?subject=info$/);
  await expect(page.getByTestId("courses-info")).toBeVisible();
  await expect(page.getByTestId("courses-science")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "情報", exact: true })).toHaveAttribute("aria-current", "page");
  await page.waitForTimeout(500);
  filtering.stop();
  // ページを作り直す問い合わせなし（以前は押すたびにサーバーでページを作り直していた）。
  // 新しく見えたリンクの先読み（next-router-prefetch）は絞り込みとは関係ないので除く
  expect(filtering.list.filter((r) => !r.headers()["next-router-prefetch"]).map((r) => r.url())).toEqual([]);

  await page.goBack();
  await expect(page).toHaveURL(/\/play$/);
  await expect(page.getByTestId("courses-science")).toBeVisible();

  // URL で開いても同じ表示（共有・再読み込み）
  await page.goto("/play?subject=science");
  await expect(page.getByTestId("courses-science")).toBeVisible();
  await expect(page.getByTestId("courses-info")).toHaveCount(0);
});

test("未ログインで読めるのは有効な科目・単元の名前と並びだけ（問題・成績は読めない）", async () => {
  const anon = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const courses = await anon.from("courses").select("id, subject, name, sort_order").eq("is_active", true);
  expect(courses.error).toBeNull();
  expect(courses.data!.length).toBeGreaterThan(10);
  const units = await anon.from("units").select("id, course_id, parent_id, name, sort_order");
  expect(units.data!.length).toBeGreaterThan(10);
  // 列を絞っている（作成日時などは読めない）
  expect((await anon.from("courses").select("created_at")).error).not.toBeNull();
  // 問題・記録・集計は従来どおりログイン必須
  expect((await anon.from("questions").select("id").limit(1)).data ?? []).toEqual([]);
  expect((await anon.from("play_sessions").select("id").limit(1)).data ?? []).toEqual([]);
  expect((await anon.rpc("get_unit_question_totals", {})).error).not.toBeNull();
  expect((await anon.rpc("get_my_unit_stats", {})).error).not.toBeNull();
});

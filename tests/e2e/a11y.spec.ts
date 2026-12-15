import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { admin, cleanup, createUser, login, RESULT } from "./support";

/**
 * アクセシビリティの自動点検（axe-core）。WCAG 2.1 A / AA の規則で各画面を検査し、違反が 1 件でもあれば失敗する。
 * 色のコントラスト・ラベルのないフォーム・見出しやランドマークの誤りなどを検出する（人の確認を置き換えるものではない）。
 */
test.afterAll(() => cleanup());

async function expectNoViolations(page: Page, label: string) {
  await page.waitForLoadState("networkidle");
  // 出題の切り替えなどの短いアニメーション（opacity 0.6 から始まる）の途中だと、色のコントラストを薄い状態で測ってしまう。
  // 終わりのあるアニメーションが止まるのを待つ（点滅するカーソルなど無限に続くものは待たない）
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getComputedTiming().iterations === Infinity),
  );
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const summary = violations.map(
    (v) => `${v.id}（${v.impact}）: ${v.help}\n  ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join("\n  ")}`,
  );
  expect.soft(summary, `${label} のアクセシビリティ違反`).toEqual([]);
}

test("ログイン前の画面", async ({ page }) => {
  for (const path of ["/login", "/forgot-password"]) {
    await page.goto(path);
    await expectNoViolations(page, path);
  }
});

test("生徒の画面（ホーム〜プレイ・結果・評価テスト・ダッシュボード）", async ({ page }) => {
  const s = await createUser("student", "点検 生徒");
  await login(page, s.email, s.password);
  const { data: set } = await admin.from("question_sets").select("id").like("title", "情報I 用語（情報デザイン%").single();

  for (const path of ["/home", "/play", "/play/course/phys-basic", "/play/range?units=phys-basic.motion", "/play/review", "/play/weakness", "/test", "/dashboard", "/ranking", "/sets", "/profile"]) {
    await page.goto(path);
    await expectNoViolations(page, path);
  }

  // 設定画面 → プレイ中 → 結果
  await page.goto(`/play/practice?set=${set!.id}`);
  await expectNoViolations(page, "練習の設定");
  await page.getByRole("button", { name: /エンドレス/ }).click();
  await page.getByRole("button", { name: /スタート/ }).click();
  await expect(page.locator("p:has-text('次のキー') kbd")).toBeVisible();
  await expectNoViolations(page, "プレイ中");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: RESULT })).toBeVisible();
  await expectNoViolations(page, "結果");
  // プレイ記録があるダッシュボード（グラフ・ヒートマップ）
  await page.goto("/dashboard");
  await expectNoViolations(page, "記録があるダッシュボード");
});

test("教員・管理者の画面", async ({ page }) => {
  const t = await createUser("admin", "点検 管理者");
  await admin.from("classes").insert({ name: "点検クラス", teacher_id: t.id });
  await login(page, t.email, t.password);
  for (const path of [
    "/classes",
    "/ranking/review",
    "/admin",
    "/sets",
    "/questions",
    "/questions/review?scope=unreviewed&course=info-1",
    "/questions/import",
  ]) {
    await page.goto(path);
    await expectNoViolations(page, path);
  }
});

test("表示の設定: 文字の大きさ・アニメーションを保存して全画面に反映する", async ({ page }) => {
  const s = await createUser("student", "表示 生徒");
  await login(page, s.email, s.password);
  await page.goto("/profile");
  const settings = page.getByTestId("display-settings");
  await settings.getByText("特大", { exact: true }).click();
  await settings.getByText("減らす", { exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-font", "xlarge");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  const size = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  expect(size).toBe("20px");

  // 再読み込み・別の画面でも、最初の描画から反映されている
  await page.goto("/home");
  await expect(page.locator("html")).toHaveAttribute("data-font", "xlarge");
  await expectNoViolations(page, "特大の文字でのホーム");
  await page.goto("/profile");
  await page.getByTestId("display-settings").getByText("標準", { exact: true }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-font", /.+/);
});

test("読み上げ: 出題・答え合わせ・（設定で）ミスしたキーをライブリージョンで伝える", async ({ page }) => {
  const s = await createUser("student", "読み上げ 生徒");
  await login(page, s.email, s.password);
  await page.goto("/profile");
  await page.getByText("読み上げでミスと次に打つキーも伝える").click();

  const { data: set } = await admin.from("question_sets").select("id").like("title", "情報I 用語（情報デザイン%").single();
  await page.goto(`/play/practice?set=${set!.id}`);
  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await page.getByRole("button", { name: "5問" }).click();
  await page.getByRole("button", { name: /スタート/ }).click();

  const announcer = page.getByTestId("typing-announcer");
  await expect(announcer.getByRole("status").filter({ hasText: /第1問、全5問。/ })).toHaveCount(1);
  await page.keyboard.type("q"); // わざとミス
  await expect(announcer.getByRole("alert").filter({ hasText: /^ミス。次は [A-Z]/ })).toHaveCount(1);
  // 1 問目を打ち終えるまでガイドどおりに打つ（全問を打つと結果画面に移るので 1 打ずつ確かめる）
  const second = announcer.getByRole("status").filter({ hasText: /^完了。第2問、全5問。/ });
  for (let i = 0; i < 60 && (await second.count()) === 0; i++) {
    const key = await page.locator("p:has-text('次のキー') kbd").textContent();
    await page.keyboard.type(key === "スペース" ? " " : key!);
    await page.waitForTimeout(60);
  }
  await expect(second).toHaveCount(1);
});

test("セキュリティヘッダー", async ({ request }) => {
  const res = await request.get("/login");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("object-src 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["x-powered-by"]).toBeUndefined();
});

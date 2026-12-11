import { expect, test } from "@playwright/test";
import { admin, cleanup, createUser, login, RESULT } from "./support";

test.afterAll(() => cleanup());

test("範囲練習: 教科 › 科目 › 単元を選ぶ → 名前を付けて保存 → 練習（スペースで開始・集中表示）→ 続きから", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const s = await createUser("student", "範囲 練習");
  await login(page, s.email, s.password);

  // ホーム: まだプレイしていなければ「単元を選ぶ」
  await expect(page.getByTestId("home-continue")).toHaveText("単元を選ぶ");

  // 教科 › 科目
  await page.goto("/play?subject=science");
  const course = page.getByTestId("courses-science").getByRole("link", { name: /物理基礎/ });
  await expect(course).toContainText("定着 0%");
  await expect(course).toContainText("未学習 18語");
  await course.click();
  await expect(page).toHaveURL("/play/course/phys-basic");
  await expect(page.getByRole("heading", { level: 1, name: "物理基礎" })).toBeVisible();

  // 単元: 親を選ぶと子の単元も含まれる
  const form = page.getByTestId("range-form");
  await expect(form.getByRole("button", { name: "選んだ範囲で練習" })).toBeDisabled();
  await form.getByLabel(/様々な物理現象とエネルギーの利用/).check();
  await expect(form.getByLabel(/^電気/)).toBeChecked();
  await expect(form.getByLabel(/^電気/)).toBeDisabled();
  await expect(page.getByTestId("range-count")).toHaveText("7");
  await form.getByLabel(/物体の運動とエネルギー/).check();
  await expect(page.getByTestId("range-count")).toHaveText("18");

  // 名前を付けて保存
  await form.getByText("名前を付けて保存").click();
  await form.getByLabel("範囲の名前").fill("1学期期末");
  await form.getByRole("button", { name: "保存", exact: true }).click();
  await expect(form.getByText("「1学期期末」を保存しました。")).toBeVisible();
  await expect(page.getByRole("button", { name: /学期期末 物体の運動/ })).toBeVisible();

  // 練習: 選んだ単元の問題だけが出る
  await form.getByRole("button", { name: "選んだ範囲で練習" }).click();
  await expect(page).toHaveURL(/\/play\/range\?units=/);
  await expect(page.getByRole("heading", { level: 1, name: "2 単元をまとめて練習" })).toBeVisible();
  await expect(page.getByTestId("range-units")).toHaveText("物体の運動とエネルギー・様々な物理現象とエネルギーの利用");

  // マウスで押したボタンにフォーカスが残っていても、スペースキーで開始できる
  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await page.getByRole("button", { name: "5問" }).click();
  await page.keyboard.press(" ");
  await expect(page.locator("p:has-text('次のキー') kbd")).toBeVisible();
  // プレイ中は見出しとメニューを隠し、出題を上に出す
  await expect(page.locator("html")).toHaveAttribute("data-playing", "true");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(0);
  await expect(page.locator("aside")).toBeHidden();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: RESULT })).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-playing");
  await expect(page.getByTestId("result-summary")).toBeVisible();
  await expect(page.getByTestId("summary-next-review")).not.toHaveText("記録を保存しています…");

  // 前回の範囲が DB に残り、ホームの「続きから」と科目の画面から再開できる
  const { data: ranges } = await admin.from("practice_ranges").select("name, unit_ids").eq("user_id", s.id).order("name");
  expect(ranges).toEqual([
    { name: "1学期期末", unit_ids: ["phys-basic.motion", "phys-basic.phenomena"] },
    { name: null, unit_ids: ["phys-basic.motion", "phys-basic.phenomena"] },
  ]);
  await page.goto("/home");
  await expect(page.getByTestId("home-continue-label")).toHaveText("物理基礎：物体の運動とエネルギー ほか 1 単元");
  await page.getByTestId("home-continue").click();
  await expect(page).toHaveURL(/\/play\/range\?units=phys-basic\.motion,phys-basic\.phenomena/);

  await page.goto("/play/course/phys-basic");
  await expect(page.getByTestId("range-count")).toHaveText("18"); // 前回の範囲が選ばれた状態
  await page.getByRole("button", { name: "保存した範囲「1学期期末」を削除" }).click();
  await expect(page.getByRole("button", { name: /学期期末/ })).toHaveCount(0);
  await page.getByTestId("continue-last-range").click();
  await expect(page).toHaveURL(/\/play\/range\?units=/);

  expect(errors).toEqual([]);
});

test("範囲練習: マスタにない単元・形のおかしい指定は「見つかりません」", async ({ page }) => {
  const s = await createUser("student", "範囲 不正");
  await login(page, s.email, s.password);
  for (const path of ["/play/range?units=bogus.unit", "/play/range", "/play/course/no-such-course"]) {
    await page.goto(path);
    await expect(page.getByText(/見つかりません/).first(), path).toBeVisible();
  }
});

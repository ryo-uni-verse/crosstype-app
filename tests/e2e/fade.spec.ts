import { expect, test } from "@playwright/test";
import { buildGraph, DEFAULT_PREFS } from "../../src/lib/typing";
import { admin, cleanup, createUser, login } from "./support";

test.afterAll(() => cleanup());

const UNIT = "bio-basic.eco";
const jstDate = (days = 0) => new Date(Date.now() + 9 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10);

test("段階的フェードアウト: 学習形式で段階に合わせて隠す → 1 文字ずつめくる → サーバーが段階から判定", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const s = await createUser("student", "フェード 花子");

  const { data: qs } = await admin
    .from("questions")
    .select("id, display_text, reading_kana, prompt_hint, kind, input_type, question_sets!inner(is_official, is_official_test_pool)")
    .eq("unit_id", UNIT)
    .eq("status", "published")
    .eq("question_sets.is_official", true)
    .eq("question_sets.is_official_test_pool", false);
  expect(qs).toHaveLength(4);
  const by = (text: string) => qs!.find((q) => q.display_text === text)!;
  const [initial, graduate, hinted, fresh] = [by("植生"), by("遷移"), by("バイオーム"), by("生態系")];
  const today = jstDate();
  const { error } = await admin.from("user_question_stats").insert([
    // 段階 1 → 頭文字だけ
    { user_id: s.id, question_id: initial.id, attempts: 2, srs_stage: 1, srs_due_on: today, clean_streak: 0 },
    // 段階 3（前回の復習日もヒントなし・ミスなし）→ お題だけ。今回もめくらずに打てば卒業
    { user_id: s.id, question_id: graduate.id, attempts: 4, srs_stage: 3, srs_due_on: today, clean_streak: 1 },
    // 段階 3 → お題だけ。1 文字めくってから打つ
    { user_id: s.id, question_id: hinted.id, attempts: 4, srs_stage: 3, srs_due_on: today, clean_streak: 0 },
  ]);
  if (error) throw error;
  const keys = new Map(qs!.map((q) => [q.id, buildGraph(q.reading_kana!, "romaji").preferredFrom(0, DEFAULT_PREFS)]));

  await login(page, s.email, s.password);
  await page.goto(`/play/range?units=${UNIT}&mode=precision`);
  await expect(page.getByText(/学習（表示打ち）/).first()).toBeVisible();
  await page.getByRole("button", { name: /スタート/ }).click();

  const seen: string[] = [];
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(200);
    const faded = (await page.getByTestId("fade-label").count()) > 0;
    let q;
    if (faded) {
      const hint = (await page.getByTestId("quiz-label").locator("xpath=following-sibling::p[1]").textContent())?.trim();
      q = qs!.find((x) => x.prompt_hint === hint)!;
      // 読みとローマ字の打鍵ガイドは出さない
      await expect(page.locator('[aria-label^="読み: "]')).toHaveCount(0);
      await expect(page.getByText("答えを隠している問題では")).toBeVisible();
    } else {
      const label = await page.locator('[aria-label^="読み: "]').getAttribute("aria-label");
      q = qs!.find((x) => x.reading_kana === label!.slice(4))!;
    }
    seen.push(q.display_text);
    const answer = page.locator('[aria-label="答えの文字数とヒント"]');
    if (q.id === initial.id) {
      await expect(page.getByTestId("fade-label")).toHaveAttribute("data-fade", "1");
      await expect(answer).toHaveText("し○○○○"); // しょくせい: 頭文字＋伏せ字
    } else if (q.id === graduate.id) {
      await expect(page.getByTestId("fade-label")).toHaveAttribute("data-fade", "2");
      await expect(answer).toHaveText("○○○"); // せんい: お題・解説だけ
    } else if (q.id === hinted.id) {
      await expect(page.getByTestId("fade-label")).toHaveAttribute("data-fade", "2");
      await page.keyboard.press("Enter");
      await expect(answer).toHaveText("ば○○○○");
      await expect(page.getByTestId("fade-status")).toContainText("1 文字めくりました");
    } else {
      expect(faded).toBe(false); // 未学習は全部見せる
    }
    for (const k of keys.get(q.id)!) {
      await page.waitForTimeout(90);
      await page.keyboard.type(k);
    }
  }
  expect(seen.sort()).toEqual(["バイオーム", "植生", "生態系", "遷移"].sort());

  await expect(page.getByRole("heading", { name: "完走しました" })).toBeVisible();
  const review = page.getByTestId("term-review");
  await expect(review.getByTestId("srs-badge")).toHaveCount(4);
  await expect(review.getByText("卒業しました（定着済み）")).toHaveCount(1);
  await expect(review.getByText("△ ヒント・ミスあり")).toHaveCount(1);

  const { data: stats } = await admin.from("user_question_stats").select("question_id, srs_stage, srs_due_on, clean_streak").eq("user_id", s.id);
  const st = new Map(stats!.map((r) => [r.question_id, r]));
  // 頭文字を見てめくらずミスなし → 1 段階上がる（卒業の連続には数えない）
  expect(st.get(initial.id)).toMatchObject({ srs_stage: 2, srs_due_on: jstDate(3), clean_streak: 0 });
  // お題だけでめくらずミスなし（2 回目）→ 卒業
  expect(st.get(graduate.id)).toMatchObject({ srs_stage: 5, srs_due_on: null });
  // 1 文字めくった → ヒントあり正答: 段階据え置き・翌日もう一度
  expect(st.get(hinted.id)).toMatchObject({ srs_stage: 3, srs_due_on: jstDate(1), clean_streak: 0 });
  // 未学習（全部見せた）→ 覚えはじめ
  expect(st.get(fresh.id)).toMatchObject({ srs_stage: 1, srs_due_on: jstDate(1) });
  expect(errors).toEqual([]);
});

test("計測モードでは段階があっても隠さない", async ({ page }) => {
  const s = await createUser("student", "フェード 太郎");
  const { data: qs } = await admin.from("questions").select("id").eq("unit_id", UNIT).eq("status", "published");
  await admin.from("user_question_stats").insert(qs!.map((q) => ({ user_id: s.id, question_id: q.id, attempts: 3, srs_stage: 4, srs_due_on: jstDate() })));
  await login(page, s.email, s.password);
  await page.goto(`/play/range?units=${UNIT}&mode=score_attack`);
  await page.getByRole("button", { name: /スタート/ }).click();
  await expect(page.locator('[aria-label^="読み: "]')).toBeVisible();
  await expect(page.getByTestId("fade-label")).toHaveCount(0);
});

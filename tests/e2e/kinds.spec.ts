import { expect, test, type Page } from "@playwright/test";
import { parseYear, splitCloze } from "../../src/lib/questions/kinds";
import { buildGraph, DEFAULT_PREFS } from "../../src/lib/typing";
import { admin, cleanup, createUser, login, refreshPublicCache, RESULT } from "./support";

/**
 * 7-D の出題形式（年代・化学式・並べ替え・穴埋め・説明文）。
 * seed の AI 下書き（確認待ち）をこのテストの間だけ公開して、生徒の画面で解く。
 */
const DRAFT_SETS = ["化学基礎 化学式（AI 下書き）", "英文法 穴埋め・並べ替え（AI 下書き）", "説明テンプレート（AI 下書き）"];

async function draftSetIds(): Promise<Map<string, string>> {
  const { data, error } = await admin.from("question_sets").select("id, title").in("title", DRAFT_SETS);
  if (error) throw error;
  return new Map(data.map((s) => [s.title, s.id]));
}

test.beforeAll(async ({ browser }) => {
  const ids = [...(await draftSetIds()).values()];
  expect(ids).toHaveLength(3);
  await admin.from("questions").update({ status: "published" }).in("set_id", ids);
  // DB を直接変えたので、公開データのキャッシュを作り直す（seed を直接流したときと同じ）
  await refreshPublicCache(browser);
});

test.afterAll(async ({ browser }) => {
  const ids = [...(await draftSetIds()).values()];
  await admin.from("questions").update({ status: "review" }).in("set_id", ids);
  await refreshPublicCache(browser);
  await cleanup();
});

type Q = { display_text: string; reading_kana: string | null; prompt_hint: string | null; input_type: string };

const romajiKeys = (kana: string) => buildGraph(kana, "romaji").preferredFrom(0, DEFAULT_PREFS);

async function typeKeys(page: Page, keys: string) {
  for (const k of keys) {
    await page.waitForTimeout(90);
    await page.keyboard.type(k);
  }
}

/** 設定画面: 丁寧モード・クイズ・ライフ 5・全問 */
async function startQuiz(page: Page, count: number) {
  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await page.getByRole("button", { name: "クイズ（想起打ち）" }).click();
  await page.getByRole("button", { name: "5", exact: true }).click();
  await page.getByRole("button", { name: `全問（${count}問）` }).click();
  await page.getByRole("button", { name: /スタート/ }).click();
}

/** 出題を読んで、形式に合わせた答えを打つ */
async function answerQuiz(page: Page, qs: Q[]) {
  const label = (await page.getByTestId("quiz-label").textContent())!.trim();
  // 穴埋めは問題文が空欄つきの文なので、お題の段落は無い
  const main =
    label === "空欄に入る語は？" ? "" : ((await page.locator("[data-testid=quiz-label] + p").textContent())?.trim() ?? "");
  let keys: string | undefined;
  if (label === "化学式は？" || label === "正しい順に並べて打とう") {
    keys = qs.find((q) => q.prompt_hint === main)?.display_text;
  } else if (label === "何年？") {
    keys = qs.map((q) => parseYear(q.display_text, q.reading_kana)).find((y) => y?.event === main)?.year;
  } else if (/^\d+年の出来事は？$/.test(label)) {
    const y = qs.filter((q) => q.prompt_hint === main).map((q) => parseYear(q.display_text, q.reading_kana))[0];
    keys = y?.eventReading ? romajiKeys(y.eventReading) : undefined;
  } else if (label === "空欄に入る語は？") {
    const sentence = (await page.getByTestId("cloze-sentence").textContent())!;
    keys = qs.find((q) => {
      const c = q.prompt_hint ? splitCloze(q.prompt_hint) : null;
      return c && sentence.startsWith(c.before) && sentence.endsWith(c.after);
    })?.display_text;
  }
  if (!keys) throw new Error(`答えが分かりません: ${label} / ${main}`);
  await typeKeys(page, keys);
}

async function playAll(page: Page, qs: Q[], count: number) {
  for (let i = 0; i < count; i++) {
    await expect(page.getByTestId("quiz-label").or(page.getByRole("heading", { name: RESULT }))).toBeVisible();
    if (await page.getByRole("heading", { name: RESULT }).isVisible()) break;
    await answerQuiz(page, qs);
  }
  await expect(page.getByRole("heading", { name: "完走しました" })).toBeVisible();
}

test("化学式: 物質名から半角で打ち、答えは下付き・上付きで表示する", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const s = await createUser("student", "化学式 さん");
  await login(page, s.email, s.password);
  const setId = (await draftSetIds()).get(DRAFT_SETS[0])!;
  const { data: qs } = await admin.from("questions").select("display_text, reading_kana, prompt_hint, input_type").eq("set_id", setId);

  // 学習形式: 化学式を下付き・上付きで見せ、半角で打つ
  await page.goto(`/play/practice?set=${setId}`);
  await page.getByRole("button", { name: /エンドレス/ }).click();
  await page.getByRole("button", { name: /スタート/ }).click();
  await expect(page.getByTestId("formula")).toBeVisible();
  // 問題集の練習でも、プレイ中は見出しを隠す
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: RESULT })).toBeVisible();

  await page.getByRole("button", { name: "モード・設定を変える" }).click();
  await startQuiz(page, 12);
  await expect(page.getByTestId("quiz-label")).toHaveText("化学式は？");
  await playAll(page, qs!, 12);
  // 振り返り: 硫酸イオンは SO₄²⁻（下付き 4・上付き 2-）
  const review = page.getByTestId("term-review");
  const ion = review.getByTestId("formula").filter({ has: page.locator("sup") }).first();
  await expect(ion).toBeVisible();
  await expect(review.getByLabel("SO 下付き4 上付き2-")).toBeVisible();
  expect(errors).toEqual([]);
});

test("英文法: 穴埋め（空欄に入る語）と並べ替え（語群）", async ({ page }) => {
  const s = await createUser("student", "英文法 さん");
  await login(page, s.email, s.password);
  const setId = (await draftSetIds()).get(DRAFT_SETS[1])!;
  const { data: qs } = await admin.from("questions").select("display_text, reading_kana, prompt_hint, input_type").eq("set_id", setId);

  await page.goto(`/play/practice?set=${setId}`);
  await startQuiz(page, 10);
  await expect(page.getByTestId("cloze-sentence").or(page.getByTestId("reorder-chips"))).toBeVisible();
  await playAll(page, qs!, 10);
  // 穴埋めの答え合わせは、空欄を埋めた文
  await expect(page.getByTestId("term-review")).toContainText("I'm looking forward to seeing you.");
});

test("年代: クイズでは「出来事 → 年」「年 → 出来事」のどちらかで出題する", async ({ page }) => {
  const s = await createUser("student", "年代 さん");
  await login(page, s.email, s.password);
  const { data: qs } = await admin.from("questions").select("display_text, reading_kana, prompt_hint, input_type").eq("unit_id", "jhist.years").eq("status", "published");
  expect(qs!.length).toBeGreaterThan(0);

  await page.goto("/play/range?units=jhist.years");
  await startQuiz(page, qs!.length);
  await expect(page.getByTestId("quiz-label")).toHaveText(/^(何年？|\d+年の出来事は？)$/);
  await playAll(page, qs!, qs!.length);
  await expect(page.getByTestId("term-review")).toContainText("1543年 鉄砲伝来");
});

test("説明文: お題と型を見て模範解答を写して打つ（定着の対象外）", async ({ page }) => {
  const s = await createUser("student", "説明 さん");
  await login(page, s.email, s.password);

  // 教科横断 › 説明テンプレート: 説明文は「説明文 ○題」と数える
  await page.goto("/play?subject=cross");
  const course = page.getByTestId("courses-cross").getByRole("link", { name: /説明テンプレート/ });
  await expect(course).toContainText("説明文 5題");
  await course.click();
  await page.getByTestId("range-form").getByLabel(/^定義する/).check();
  await page.getByRole("button", { name: "選んだ範囲で練習" }).click();

  // クイズは選べない（模範解答を写して打つ形式）
  await expect(page.getByRole("button", { name: "クイズ（想起打ち）" })).toBeDisabled();
  await page.getByRole("button", { name: /丁寧モード/ }).click();
  await page.getByRole("button", { name: /スタート/ }).click();
  const prompt = page.getByTestId("explain-prompt");
  await expect(prompt).toContainText("光合成とは何か");
  await expect(prompt.getByTestId("explain-template")).toContainText("定義する");
  // キーワードに印（「光」は「光合成」の中にも付く）
  await expect(prompt.locator("mark", { hasText: "二酸化炭素" })).toBeVisible();
  await expect(prompt.locator("mark", { hasText: "有機物" })).toBeVisible();

  // ガイドどおりに打ち切る
  for (let i = 0; i < 400; i++) {
    if (await page.getByRole("heading", { name: RESULT }).isVisible()) break;
    const label = await page.locator("p:has-text('次のキー') kbd").textContent({ timeout: 3000 }).catch(() => null);
    if (label === null) break;
    await page.waitForTimeout(60);
    await page.keyboard.type(label === "スペース" ? " " : label);
  }
  await expect(page.getByRole("heading", { name: "完走しました" })).toBeVisible();
  await expect(page.getByTestId("summary-next-review")).toHaveText("今回の用語は復習の対象ではありません");
  const { data: stats } = await admin.from("user_question_stats").select("srs_stage, attempts").eq("user_id", s.id);
  expect(stats).toEqual([{ srs_stage: 0, attempts: 1 }]);
});

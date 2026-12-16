import { expect, test, type Page } from "@playwright/test";
import { admin, cleanup, createUser, login, type TestUser } from "./support";

/**
 * 8-C 評価テストの実施回の出題の固定
 *  - 実施回を作った時点で出題（問題と順番）が決まり、受験する生徒は全員同じ
 *  - 最後まで打つと同じ順で先頭からくり返す。問題別結果は回ごとに記録（2 周目も別の行）
 *  - 担任は成績画面で出題順の一覧を見られる
 */
test.afterAll(() => cleanup());

const CURSOR = "main span.underline.bg-brand-soft";

async function classWith(teacher: TestUser, students: TestUser[], name: string) {
  const { data, error } = await admin.from("classes").insert({ name, teacher_id: teacher.id }).select("id").single();
  if (error) throw error;
  for (const s of students) await admin.from("class_members").insert({ class_id: data.id, user_id: s.id });
  return data.id;
}

/** カーソルの文字を打ち続ける。until が真になったら止める */
async function typeUntil(page: Page, until: () => Promise<boolean>, maxMs = 40_000) {
  const end = Date.now() + maxMs;
  while (Date.now() < end) {
    if (await until()) return;
    const t = await page.locator(CURSOR).first().textContent({ timeout: 2000 }).catch(() => null);
    if (t === null) return;
    await page.waitForTimeout(60);
    await page.keyboard.type(t === "␣" ? " " : t);
  }
  throw new Error("typeUntil: timed out");
}

async function startExam(page: Page, user: TestUser, title: string) {
  await login(page, user.email, user.password);
  await page.goto("/test");
  await expect(page.getByTestId("exam-option").filter({ hasText: title })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("この実施回を受ける全員で同じ問題・同じ順番")).toBeVisible();
  await page.getByLabel("注意事項を確認しました").check();
  await page.getByRole("button", { name: "テストを開始する" }).click();
  await expect(page.locator(CURSOR).first()).toBeVisible({ timeout: 10_000 });
}

async function submit(page: Page) {
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "提出する" }).click();
  await expect(page).toHaveURL(/\/test\/result\//, { timeout: 15_000 });
}

type Fixed = { id: string; display_text: string; target_length: number };

test("実施回の出題の固定: 作成時に決まり全員同じ順 → 最後まで打つと先頭からくり返す → 担任は出題順の一覧", async ({ page, browser }) => {
  const t = await createUser("teacher", "固定 先生");
  const a = await createUser("student", "固定 いちろう");
  const b = await createUser("student", "固定 じろう");
  await classWith(t, [a, b], "固定 3組");

  // 担任: 実施回を作る → 出題が固定される
  const tctx = await browser.newContext();
  const tp = await tctx.newPage();
  await login(tp, t.email, t.password);
  await tp.goto("/classes");
  const card = tp.locator("section").filter({ has: tp.getByRole("heading", { name: "固定 3組", exact: true }) });
  await card.getByText("＋ 実施回を作成").click();
  await card.getByLabel("名前").fill("固定の回");
  await card.getByLabel("教科").selectOption("info");
  await card.getByLabel("制限時間").selectOption("60");
  await card.getByRole("button", { name: "実施回を作成" }).click();
  await expect(card.getByText(/実施回「固定の回」を作成しました。出題（問題と順番）はこの時点で固定され/)).toBeVisible();

  const { data: exam } = await admin.from("evaluation_exams").select("id").eq("title", "固定の回").single();
  const { data: frozen } = await admin.from("evaluation_exam_questions").select("questions").eq("exam_id", exam!.id).single();
  const all = frozen!.questions as Fixed[];
  // 1 教科（情報）のプールは 1 分の目安（600 字）より短いので、プール全部が入る
  const { count: poolSize } = await admin
    .from("questions")
    .select("id, question_sets!inner(subject, is_official_test_pool)", { count: "exact", head: true })
    .eq("question_sets.subject", "info")
    .eq("question_sets.is_official_test_pool", true)
    .eq("status", "published");
  expect(all.length).toBe(poolSize);

  // テストを短くするため、出題を短い 2 問に差し替える（くり返しを確かめる）
  const two = [...all].sort((x, y) => x.target_length - y.target_length).slice(0, 2);
  await admin.from("evaluation_exam_questions").update({ questions: two }).eq("exam_id", exam!.id);

  // 生徒 1: 2 問を打ち終えると 3 問目（= 1 問目のくり返し）に進む
  await startExam(page, a, "固定の回");
  const hud = page.locator("dd").filter({ hasText: /問目$/ });
  await expect(hud).toHaveText("1 問目");
  await expect(page.locator("main")).toContainText(two[0].display_text);
  await typeUntil(page, async () => (await hud.textContent()) === "3 問目");
  await expect(page.locator("main")).toContainText(two[0].display_text);
  await typeUntil(page, async () => (await hud.textContent()) === "4 問目");
  await submit(page);
  await expect(page.getByTestId("question-table")).toContainText("（2 周目）");
  await expect(page.getByText("解答数（出題 2 問をくり返し）")).toBeVisible();

  // 生徒 2: 同じ出題・同じ順
  const bctx = await browser.newContext();
  const bp = await bctx.newPage();
  await startExam(bp, b, "固定の回");
  await expect(bp.locator("main")).toContainText(two[0].display_text);
  await typeUntil(bp, async () => (await bp.locator("dd").filter({ hasText: /問目$/ }).textContent()) === "2 問目");
  await expect(bp.locator("main")).toContainText(two[1].display_text);
  await submit(bp);
  await bctx.close();

  // DB: 2 人とも出題は固定したもの、問題別結果は回ごと（同じ問題が 2 回あっても 1 行ずつ）
  const { data: atts } = await admin
    .from("evaluation_attempts")
    .select("user_id, question_ids, repeats, question_results")
    .eq("exam_id", exam!.id);
  expect(atts).toHaveLength(2);
  for (const att of atts!) {
    expect(att.question_ids).toEqual(two.map((q) => q.id));
    expect(att.repeats).toBe(true);
  }
  const resultsA = atts!.find((x) => x.user_id === a.id)!.question_results as { question_id: string; round: number; correct_keys: number }[];
  expect(resultsA.slice(0, 3).map((r) => [r.question_id, r.round])).toEqual([
    [two[0].id, 1],
    [two[1].id, 1],
    [two[0].id, 2],
  ]);
  expect(resultsA[0].correct_keys).toBeGreaterThan(0);
  expect(resultsA[2].correct_keys).toBe(resultsA[0].correct_keys);

  // 担任: 成績画面の出題順の一覧（折りたたみ）
  await tp.reload();
  await card.getByRole("link", { name: "成績一覧" }).click();
  const list = tp.getByTestId("exam-questions");
  await expect(list).toContainText("出題順の一覧（2 問");
  await expect(list.getByTestId("exam-question").first()).toBeHidden();
  await list.locator("summary").click();
  await expect(list.getByTestId("exam-question")).toHaveCount(2);
  await expect(list.getByTestId("exam-question").nth(0)).toContainText(two[0].display_text);
  await expect(list.getByTestId("exam-question").nth(1)).toContainText(two[1].display_text);
  await tctx.close();
});

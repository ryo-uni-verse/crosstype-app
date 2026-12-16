import { expect, test } from "@playwright/test";
import { acceptNextDialog, admin, cleanup, createUser, login } from "./support";

/**
 * Step 2-C 名簿のメンテナンスと参加コードの停止・再発行
 *  - 別のクラスへ移動（自分の使用中のクラスだけ。番号が使われていれば新しい番号を入れる）
 *    → 元のクラスの名簿・実施回の成績一覧から外れ、学習記録は残る
 *  - クラスから外す（アカウント・記録は残る）
 *  - 参加コードの停止・再開・再発行（確認ダイアログ付き）
 *  - どれも操作記録に残る
 */
test.afterAll(() => cleanup());

test("生徒の移動・外す・参加コードの停止と再発行", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const t = await createUser("teacher", "整理 先生");
  const ids: string[] = [];
  for (const [i, name] of ["整理 1組", "整理 2組", "整理 旧組"].entries()) {
    const { data, error } = await admin
      .from("classes")
      .insert({ name, teacher_id: t.id, created_at: new Date(Date.now() - (10 - i) * 60_000).toISOString() })
      .select("id")
      .single();
    if (error) throw error;
    ids.push(data.id);
  }
  await admin.from("classes").update({ archived_at: new Date().toISOString() }).eq("id", ids[2]);
  const a = await createUser("student", "いどう えー");
  const b = await createUser("student", "いどう びー");
  const c = await createUser("student", "はずす しー");
  const d = await createUser("student", "にくみ でぃー");
  await admin.from("class_members").insert([
    { class_id: ids[0], user_id: a.id, attendance_no: 1 },
    { class_id: ids[0], user_id: b.id, attendance_no: 2 },
    { class_id: ids[0], user_id: c.id, attendance_no: 3 },
    { class_id: ids[1], user_id: d.id, attendance_no: 2 },
  ]);
  // 学習記録（移動しても残ることを確かめる）と、1組の実施回
  const now = Date.now();
  const { data: exam, error: ee } = await admin
    .from("evaluation_exams")
    .insert({
      class_id: ids[0],
      title: "整理の回",
      subject: "info",
      time_limit_sec: 180,
      opens_at: new Date(now - 60_000).toISOString(),
      closes_at: new Date(now + 3600_000).toISOString(),
    })
    .select("id")
    .single();
  if (ee) throw ee;
  const { error: pe } = await admin.from("play_sessions").insert({
    user_id: b.id, mode: "endless", format: "learning", wpm: 40, effective_wpm: 38, accuracy: 95, correct_keys: 300, miss_count: 10, duration_sec: 120,
  });
  if (pe) throw pe;

  await login(page, t.email, t.password);
  await page.goto(`/classes?class=${ids[0]}`);
  const rows = page.getByTestId("class-student");
  await expect(rows).toHaveCount(3);

  // 移動先は使用中のほかのクラスだけ（アーカイブした旧組は出ない）
  const rowA = rows.filter({ hasText: "いどう えー" });
  await rowA.getByText("操作 ▾").click();
  await rowA.getByRole("button", { name: "別のクラスへ移動" }).click();
  const select = page.getByLabel("いどう えー さんの移動先のクラス");
  await expect(select.locator("option")).toHaveText(["整理 2組"]);
  // 番号 1 は 2組で空いている → そのまま引き継ぐ
  await page.getByTestId("move-student").getByRole("button", { name: "移動", exact: true }).click();
  await expect(page.getByText("生徒を「整理 2組」へ移動しました（出席番号 1）。")).toBeVisible();
  await expect(rows).toHaveCount(2);

  // 番号 2 は 2組で使われている → 新しい番号を入れて移動
  const rowB = rows.filter({ hasText: "いどう びー" });
  await rowB.getByText("操作 ▾").click();
  await rowB.getByRole("button", { name: "別のクラスへ移動" }).click();
  await page.getByTestId("move-student").getByRole("button", { name: "移動", exact: true }).click();
  await expect(page.getByTestId("move-student").getByText("「整理 2組」では出席番号 2 がすでに使われています。")).toBeVisible();
  await page.getByLabel("移動先での いどう びー さんの出席番号").fill("1");
  await page.getByTestId("move-student").getByRole("button", { name: "移動", exact: true }).click();
  await expect(page.getByTestId("move-student").getByText("「整理 2組」では出席番号 1 がすでに使われています。")).toBeVisible();
  await page.getByLabel("移動先での いどう びー さんの出席番号").fill("15");
  await page.getByTestId("move-student").getByRole("button", { name: "移動", exact: true }).click();
  await expect(page.getByText("生徒を「整理 2組」へ移動しました（出席番号 15）。")).toBeVisible();
  await expect(rows).toHaveCount(1);

  // クラスから外す（アカウント・記録は残る）
  const rowC = rows.filter({ hasText: "はずす しー" });
  await rowC.getByText("操作 ▾").click();
  acceptNextDialog(page);
  await rowC.getByRole("button", { name: "クラスから外す" }).click();
  await expect(rows).toHaveCount(0);
  const { data: cProfile } = await admin.from("profiles").select("id").eq("id", c.id).single();
  expect(cProfile?.id).toBe(c.id);

  // 元のクラスの実施回の成績一覧から外れる
  await page.goto(`/classes/${ids[0]}/exams/${exam.id}`);
  await expect(page.getByTestId("exam-result")).toHaveCount(0);

  // 移動先の名簿（出席番号順）
  await page.goto(`/classes?class=${ids[1]}`);
  await expect(rows.getByTestId("attendance-no")).toHaveText(["1", "2", "15"]);
  await expect(rows.nth(0)).toContainText("いどう えー");
  await expect(rows.nth(2)).toContainText("いどう びー");
  // 学習記録はそのまま
  const { count } = await admin.from("play_sessions").select("id", { count: "exact", head: true }).eq("user_id", b.id);
  expect(count).toBe(1);

  // 参加コードの停止 → 参加できない → 再開 → 再発行（古いコードは使えない）
  await page.goto(`/classes?class=${ids[0]}`);
  const oldCode = (await page.getByTestId("join-code").textContent())!.trim();
  acceptNextDialog(page);
  await page.getByRole("button", { name: "受付を停止" }).click();
  await expect(page.getByText("参加コードの受付を停止しました。")).toBeVisible();
  await expect(page.getByTestId("join-code-disabled")).toHaveText("受付停止中");

  const joiner = await createUser("student", "あとから さん");
  const sctx = await browser.newContext();
  const sp = await sctx.newPage();
  await login(sp, joiner.email, joiner.password);
  await sp.goto("/classes");
  const join = async (code: string) => {
    await sp.getByLabel("参加コード").fill(code);
    await sp.getByLabel("出席番号").fill("8");
    await sp.getByRole("button", { name: "参加する" }).click();
  };
  await join(oldCode);
  await expect(sp.getByText("この参加コードは現在使えません（受付停止中）。")).toBeVisible();

  acceptNextDialog(page);
  await page.getByRole("button", { name: "受付を再開" }).click();
  await expect(page.getByText("参加コードの受付を再開しました。")).toBeVisible();
  await expect(page.getByTestId("join-code")).toHaveText(oldCode);

  acceptNextDialog(page);
  await page.getByRole("button", { name: "コードを再発行" }).click();
  await expect(page.getByText("新しい参加コードに切り替えました。")).toBeVisible();
  const newCode = (await page.getByTestId("join-code").textContent())!.trim();
  expect(newCode).toMatch(/^[0-9A-F]{8}$/);
  expect(newCode).not.toBe(oldCode);

  await join(oldCode);
  await expect(sp.getByText("参加コードに一致するクラスが見つかりません。")).toBeVisible();
  await join(newCode);
  await expect(sp.getByText("クラスに参加しました。")).toBeVisible();
  await sctx.close();

  // 操作記録
  const { data: logs } = await admin.from("audit_logs").select("action").eq("actor_id", t.id);
  const actions = (logs ?? []).map((l) => l.action).sort();
  expect(actions).toEqual(
    ["disable_join_code", "enable_join_code", "move_member", "move_member", "reissue_join_code", "remove_member"].sort(),
  );
  expect(errors).toEqual([]);
});

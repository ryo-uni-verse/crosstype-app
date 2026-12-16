import { expect, test } from "@playwright/test";
import { admin, cleanup, createUser, login, runId } from "./support";

/**
 * Step 2-B 出席番号＋ニックネームの名簿
 *  - 一括発行した生徒は、ログインIDの番号が出席番号になる
 *  - 参加コードで参加するときに 1 回だけ出席番号を入れる（使われている番号は断る）
 *  - 名簿・CSV・実施回の成績は出席番号順で「出席番号・ニックネーム・ログインID」
 *  - 出席番号は担任だけが変更できる。ニックネームは担任も変更できる
 */
const prefix = `e2b${runId().slice(-5)}`;
test.afterAll(() => cleanup([prefix]));

test("出席番号の自動設定・参加時の入力・担任の変更・出席番号順の名簿", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const t = await createUser("teacher", "名簿 先生");
  const { data: cls, error } = await admin
    .from("classes")
    .insert({ name: "名簿 1組", teacher_id: t.id, login_prefix: prefix })
    .select("id, join_code")
    .single();
  if (error) throw error;

  // 一括発行と同じ形（app_metadata）で 2 人を作る → ログインIDの番号が出席番号
  const issued: Record<number, string> = {};
  for (const n of [12, 3]) {
    const loginId = `${prefix}-${String(n).padStart(2, "0")}`;
    const { data, error: e } = await admin.auth.admin.createUser({
      email: `${loginId}@students.invalid`,
      password: "pass1234x",
      email_confirm: true,
      app_metadata: { login_id: loginId, issued_class_id: cls.id },
    });
    if (e || !data.user) throw e;
    issued[n] = data.user.id;
  }
  await admin.from("profiles").update({ display_name: "じゅうに" }).eq("id", issued[12]);
  await admin.from("profiles").update({ display_name: "さん" }).eq("id", issued[3]);
  const { data: members } = await admin.from("class_members").select("user_id, attendance_no").eq("class_id", cls.id);
  expect(Object.fromEntries(members!.map((m) => [m.user_id, m.attendance_no]))).toEqual({ [issued[12]]: 12, [issued[3]]: 3 });

  // 参加コードで参加: 使われている番号は断られ、空いている番号なら参加できる
  const joiner = await createUser("student", "さんかしゃ");
  const sctx = await browser.newContext();
  const sp = await sctx.newPage();
  await login(sp, joiner.email, joiner.password);
  await sp.goto("/classes");
  await sp.getByLabel("参加コード").fill(cls.join_code);
  await sp.getByRole("button", { name: "参加する" }).click();
  await expect(sp.getByText("出席番号を入力してください")).toBeVisible();
  await sp.getByLabel("出席番号").fill("12");
  await sp.getByRole("button", { name: "参加する" }).click();
  await expect(sp.getByText("この出席番号はクラスのほかの人が使っています。")).toBeVisible();
  await sp.getByLabel("出席番号").fill("７");
  await sp.getByRole("button", { name: "参加する" }).click();
  await expect(sp.getByText("クラスに参加しました。")).toBeVisible();
  // 生徒は自分の出席番号を書き換えられない（更新の権限がない）
  const { data: row } = await admin.from("class_members").select("attendance_no").eq("class_id", cls.id).eq("user_id", joiner.id).single();
  expect(row!.attendance_no).toBe(7);
  await sctx.close();

  // 担任の名簿: 出席番号順で、番号・ニックネーム・ログインID
  await login(page, t.email, t.password);
  await page.goto(`/classes?class=${cls.id}`);
  const rows = page.getByTestId("class-student");
  await expect(rows).toHaveCount(3);
  await expect(rows.getByTestId("attendance-no")).toHaveText(["3", "7", "12"]);
  await expect(rows.nth(0)).toContainText("さん");
  await expect(rows.nth(0)).toContainText(`${prefix}-03`);
  await expect(page.getByTestId("class-overview")).not.toContainText("@");

  // 担任: 出席番号の変更（使われている番号は断る → 空いている番号に変える）
  const joinerRow = rows.filter({ hasText: "さんかしゃ" });
  await joinerRow.getByText("操作 ▾").click();
  await joinerRow.getByRole("button", { name: "出席番号を変更" }).click();
  const noInput = joinerRow.getByLabel("さんかしゃ さんの出席番号");
  await noInput.fill("3");
  await joinerRow.getByRole("button", { name: "保存" }).click();
  await expect(joinerRow.getByText("出席番号 3 はクラスのほかの生徒が使っています。")).toBeVisible();
  await noInput.fill("20");
  await joinerRow.getByRole("button", { name: "保存" }).click();
  await expect(page.getByText("出席番号を 20 にしました。")).toBeVisible();
  await expect(rows.getByTestId("attendance-no")).toHaveText(["3", "12", "20"]);

  // 担任: ニックネームの変更（本人と同じ決まり: 数字だけ・ログインID入りは不可）
  const r12 = rows.filter({ hasText: `${prefix}-12` });
  await r12.getByText("操作 ▾").click();
  await r12.getByRole("button", { name: "ニックネームを変更" }).click();
  const nameInput = r12.getByLabel("じゅうに さんのニックネーム");
  await nameInput.fill("1234");
  await r12.getByRole("button", { name: "保存" }).click();
  await expect(r12.getByText("数字だけのニックネームは使えません")).toBeVisible();
  await nameInput.fill("とうふ");
  await r12.getByRole("button", { name: "保存" }).click();
  await expect(page.getByText("ニックネームを「とうふ」にしました。")).toBeVisible();
  await expect(rows.nth(1)).toContainText("とうふ");

  // CSV: 出席番号・ニックネーム・ログインID（出席番号順）
  const res = await page.request.get(`/classes/${cls.id}/export`);
  expect(res.status()).toBe(200);
  const csv = (await res.text()).replace(/^﻿/, "").trim().split("\r\n");
  expect(csv[0].startsWith("出席番号,ニックネーム,ログインID,")).toBe(true);
  expect(csv.slice(1).map((l) => l.split(",").slice(0, 3).join(","))).toEqual([
    `3,さん,${prefix}-03`,
    `12,とうふ,${prefix}-12`,
    `20,さんかしゃ,`,
  ]);

  // 実施回の成績一覧も出席番号順
  const now = Date.now();
  const { data: exam, error: ee } = await admin
    .from("evaluation_exams")
    .insert({
      class_id: cls.id,
      title: "名簿の回",
      subject: "info",
      time_limit_sec: 180,
      opens_at: new Date(now - 60_000).toISOString(),
      closes_at: new Date(now + 3600_000).toISOString(),
    })
    .select("id")
    .single();
  if (ee) throw ee;
  await page.goto(`/classes/${cls.id}/exams/${exam.id}`);
  const results = page.getByTestId("exam-result");
  await expect(results).toHaveCount(3);
  await expect(results.nth(0)).toContainText("さん");
  await expect(results.nth(1)).toContainText("とうふ");
  await expect(results.nth(2)).toContainText("さんかしゃ");
  const exRes = await page.request.get(`/classes/${cls.id}/exams/${exam.id}/export`);
  expect(exRes.status()).toBe(200);
  expect(await exRes.text()).toContain(`\r\n3,さん,${prefix}-03,`);
  expect(errors).toEqual([]);
});

import { expect, test } from "@playwright/test";
import { admin, cleanup, createUser, login } from "./support";

/**
 * Step 2-D 期間を指定した集計＋CSV
 *  - 開始日〜終了日（日本時間）で、生徒ごとの 合計打鍵数・学習日数・新しく卒業した問題数・評価テスト（実施回）の最高
 *  - 出席番号順（未設定は最後）。CSV の先頭は 出席番号・ニックネーム・ログインID
 */
test.afterAll(() => cleanup());

/** 日本時間の YYYY-MM-DD の hh:mm を ISO に */
const jst = (date: string, time = "12:00") => new Date(`${date}T${time}:00+09:00`).toISOString();

test("期間の集計: 打鍵数・学習日数・卒業・評価テストの最高、CSV", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const t = await createUser("teacher", "集計 先生");
  const { data: cls, error } = await admin.from("classes").insert({ name: "集計 1組", teacher_id: t.id }).select("id").single();
  if (error) throw error;
  const a = await createUser("student", "しゅうけい えー");
  const b = await createUser("student", "しゅうけい びー");
  const c = await createUser("student", "しゅうけい しー");
  await admin.from("class_members").insert([
    { class_id: cls.id, user_id: a.id, attendance_no: 5 },
    { class_id: cls.id, user_id: b.id, attendance_no: 2 },
    { class_id: cls.id, user_id: c.id, attendance_no: null },
  ]);

  const base = { mode: "endless" as const, format: "learning" as const, duration_sec: 60, miss_count: 0, wpm: 40, accuracy: 100, effective_wpm: 40 };
  const { error: pe } = await admin.from("play_sessions").insert([
    // a: 期間（2026-11-01〜2026-11-30）の中に 2 日。19 打鍵のプレイ・期間の外は数えない
    { ...base, user_id: a.id, correct_keys: 300, created_at: jst("2026-11-01", "00:05") },
    { ...base, user_id: a.id, correct_keys: 200, created_at: jst("2026-11-01", "20:00") },
    { ...base, user_id: a.id, correct_keys: 100, created_at: jst("2026-11-30", "23:59") },
    { ...base, user_id: a.id, correct_keys: 19, created_at: jst("2026-11-15") },
    { ...base, user_id: a.id, correct_keys: 900, created_at: jst("2026-12-01", "00:00") },
    { ...base, user_id: a.id, correct_keys: 800, created_at: jst("2026-10-31", "23:59") },
    // b: 1 日
    { ...base, user_id: b.id, correct_keys: 50, created_at: jst("2026-11-20") },
  ]);
  if (pe) throw pe;

  // 卒業: a は期間内に 2 問・期間外に 1 問
  const { data: qs } = await admin.from("questions").select("id").limit(3);
  const q = qs!.map((x) => x.id);
  const { error: se } = await admin.from("user_question_stats").insert(q.map((id) => ({ user_id: a.id, question_id: id, srs_stage: 5 })));
  if (se) throw se;
  await admin.from("user_question_stats").update({ graduated_at: jst("2026-11-10") }).eq("user_id", a.id).in("question_id", [q[0], q[1]]);
  await admin.from("user_question_stats").update({ graduated_at: jst("2026-12-05") }).eq("user_id", a.id).eq("question_id", q[2]);

  // 評価テスト: b は実施回で 2 回提出（最高の実効 WPM の回を出す）
  const { data: exam, error: ee } = await admin
    .from("evaluation_exams")
    .insert({ class_id: cls.id, title: "11月の回", subject: "info", time_limit_sec: 180, opens_at: jst("2026-11-01"), closes_at: jst("2026-11-30") })
    .select("id")
    .single();
  if (ee) throw ee;
  for (const [eff, wpm, acc, day] of [
    [42.5, 45, 97.5, "2026-11-11"],
    [51.2, 55, 94.2, "2026-11-12"],
  ] as const) {
    const { data: s, error: e1 } = await admin
      .from("play_sessions")
      .insert({ ...base, user_id: b.id, correct_keys: 10, wpm, effective_wpm: eff, accuracy: acc, created_at: jst(day) })
      .select("id")
      .single();
    if (e1) throw e1;
    const { error: e2 } = await admin.from("evaluation_attempts").insert({
      user_id: b.id, exam_id: exam.id, question_ids: [], time_limit_sec: 180, status: "submitted", submitted_at: jst(day), play_session_id: s.id,
    });
    if (e2) throw e2;
  }

  await login(page, t.email, t.password);
  await page.goto(`/classes?class=${cls.id}`);
  await page.getByTestId("open-period-summary").click();
  await expect(page).toHaveURL(`/classes/${cls.id}/summary`);
  await expect(page.getByTestId("period-row")).toHaveCount(3);

  await page.getByLabel("開始日").fill("2026-11-01");
  await page.getByLabel("終了日").fill("2026-11-30");
  await page.getByRole("button", { name: "集計する" }).click();
  await expect(page).toHaveURL(`/classes/${cls.id}/summary?from=2026-11-01&to=2026-11-30`);
  await expect(page.getByTestId("period-label")).toContainText("2026/11/01 〜 2026/11/30");
  await expect(page.getByTestId("period-label")).toContainText("30 日間・学習した生徒 2 / 3 人");

  const rows = page.getByTestId("period-row");
  // 出席番号順（未設定は最後）
  await expect(rows.nth(0)).toContainText("しゅうけい びー");
  await expect(rows.nth(1)).toContainText("しゅうけい えー");
  await expect(rows.nth(2)).toContainText("しゅうけい しー");
  const cells = async (i: number) => (await rows.nth(i).locator("td").allTextContents()).map((s) => s.trim());
  const [, , , keysA, daysA, gradA, examA] = await cells(1);
  expect([keysA, daysA, gradA]).toEqual(["600", "2 日", "2 問"]);
  expect(examA).toBe("受験なし");
  const [, , , keysB, daysB, , examB] = await cells(0);
  expect([keysB, daysB]).toEqual(["50", "1 日"]);
  expect(examB).toContain("51.2");
  expect(examB).toContain("WPM 55.0・正確率 94.2%");
  expect(examB).toContain("11月の回");

  // CSV
  const res = await page.request.get(`/classes/${cls.id}/summary/export?from=2026-11-01&to=2026-11-30`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-disposition"]).toContain("20261101-20261130");
  const lines = (await res.text()).replace(/^\uFEFF/, "").trim().split("\r\n");
  expect(lines[0].startsWith("出席番号,ニックネーム,ログインID,合計打鍵数,学習日数,新しく卒業した問題数,")).toBe(true);
  expect(lines[1].startsWith("2,しゅうけい びー,,50,1,0,51.2,55.0,94.2,11月の回,2026/11/12 12:00,")).toBe(true);
  expect(lines[2].startsWith("5,しゅうけい えー,,600,2,2,,,,,,")).toBe(true);
  expect(lines[3].startsWith(",しゅうけい しー,,0,0,0,")).toBe(true);
  expect(lines.join("\n")).not.toContain("@");

  // 不正な期間
  await page.goto(`/classes/${cls.id}/summary?from=2026-11-30&to=2026-11-01`);
  await expect(page.getByText("終了日は開始日と同じか、それより後にしてください。")).toBeVisible();
  expect((await page.request.get(`/classes/${cls.id}/summary/export?from=2026-11-30&to=2026-11-01`)).status()).toBe(400);

  // ほかの先生は開けない
  const other = await createUser("teacher", "ほかの 先生");
  const ctx = await page.context().browser()!.newContext();
  const op = await ctx.newPage();
  await login(op, other.email, other.password);
  expect((await op.request.get(`/classes/${cls.id}/summary/export?from=2026-11-01&to=2026-11-30`)).status()).toBe(404);
  await ctx.close();
  expect(errors).toEqual([]);
});

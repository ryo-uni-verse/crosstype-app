import { expect, test } from "@playwright/test";
import { admin, cleanup, createUser, login } from "./support";

test.afterAll(() => cleanup());

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
/** 日本時間で days 日前の正午（UTC で 3:00） */
const jstNoon = (days: number) => {
  const d = new Date(Date.now() + 9 * 3_600_000 - days * 86_400_000);
  return { iso: `${d.toISOString().slice(0, 10)}T03:00:00Z`, label: `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${WEEKDAYS[d.getUTCDay()]}）` };
};

test("ホームの日々の積み重ね: 16 週間の日ごとの打鍵数を 5 段階の濃さで出し、押すと日付と打鍵数が出る", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const s = await createUser("student", "草 花子");
  const today = jstNoon(0);
  const before = jstNoon(3);
  const old = jstNoon(200); // 16 週間より前は数えない
  const base = { user_id: s.id, mode: "endless" as const, format: "learning" as const, duration_sec: 120, miss_count: 0, wpm: 40, accuracy: 100, effective_wpm: 40 };
  const { error } = await admin.from("play_sessions").insert([
    { ...base, correct_keys: 700, created_at: today.iso },
    { ...base, correct_keys: 500, created_at: today.iso },
    { ...base, correct_keys: 250, created_at: before.iso },
    { ...base, correct_keys: 900, created_at: old.iso },
  ]);
  if (error) throw error;

  await login(page, s.email, s.password);
  const cal = page.getByTestId("study-calendar");
  await expect(cal).toBeVisible();
  const cells = cal.getByRole("button");
  const n = await cells.count();
  expect(n).toBeGreaterThanOrEqual(106);
  expect(n).toBeLessThanOrEqual(112);
  await expect(page.getByTestId("study-calendar-summary")).toContainText("学習した日 2 日・打鍵数 1,450");

  // 今日（最後のマス）は 1,200 打鍵で最も濃い段階。最初は今日が選ばれている
  await expect(cells.last()).toHaveAttribute("data-level", "4");
  await expect(page.getByTestId("study-calendar-detail")).toHaveText(`${today.label}打鍵数 1,200`);

  // 3 日前を押すと、その日の打鍵数が出る（200〜499 の段階）
  const cell = cal.getByRole("button", { name: `${before.label} 打鍵数 250` });
  await expect(cell).toHaveAttribute("data-level", "2");
  await cell.click();
  await expect(page.getByTestId("study-calendar-detail")).toHaveText(`${before.label}打鍵数 250`);

  // 矢印キーで日を移動できる（下 = 翌日）
  await cell.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByTestId("study-calendar-detail")).toContainText("打鍵数 0");
  await expect(cal.locator("[data-level='0']").first()).toBeVisible();
  expect(errors).toEqual([]);
});

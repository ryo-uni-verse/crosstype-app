import { createClient } from "@supabase/supabase-js";
import { expect, type Browser, type Page } from "@playwright/test";
import type { Database } from "../../src/types/database";

/** テスト用のアカウントを直接作る（秘密鍵を使う。アプリの UI を通さない下準備だけに使う） */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  throw new Error("e2e には NEXT_PUBLIC_SUPABASE_URL と SUPABASE_SECRET_KEY（または SUPABASE_SERVICE_ROLE_KEY）が必要です");
}

export const admin = createClient<Database>(url, secret, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** 実行ごとに変わる短い識別子（同じ DB で何度実行してもぶつからないように） */
export const runId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export type TestUser = { id: string; email: string; password: string; name: string };
const created: string[] = [];

export async function createUser(role: "student" | "teacher" | "admin", name: string): Promise<TestUser> {
  const email = `${role}-${runId()}@example.com`;
  const password = "pass1234";
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: name },
  });
  if (error || !data.user) throw error ?? new Error("createUser failed");
  created.push(data.user.id);
  if (role !== "student") {
    const { error: e } = await admin.from("profiles").update({ role }).eq("id", data.user.id);
    if (e) throw e;
  }
  return { id: data.user.id, email, password, name };
}

/** テストで作ったアカウントを消す（発行した生徒は login_id の頭で探して消す） */
export async function cleanup(loginPrefixes: string[] = []) {
  for (const prefix of loginPrefixes) {
    const { data } = await admin.from("profiles").select("id").like("login_id", `${prefix}-%`);
    for (const p of data ?? []) created.push(p.id);
  }
  for (const id of created.splice(0)) await admin.auth.admin.deleteUser(id).catch(() => undefined);
}

export async function login(page: Page, identifier: string, password: string, expectPath: string | RegExp = "/home") {
  await page.goto("/login");
  await page.getByLabel("ログインID（教員はメールアドレス）").fill(identifier);
  await page.getByLabel("パスワード").fill(password);
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page).toHaveURL(typeof expectPath === "string" ? new RegExp(`${expectPath.replace(/[?]/g, "\\?")}$`) : expectPath);
}

/**
 * 公開データのキャッシュを作り直す（管理画面のボタンを押す）。
 * テストの下準備で DB の問題を直接変えたとき（seed を直接流したのと同じ）に呼ぶ。Phase 8-A からキャッシュしているため。
 */
export async function refreshPublicCache(browser: Browser) {
  const a = await createUser("admin", "キャッシュ更新");
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await login(page, a.email, a.password);
    await page.goto("/admin");
    await page.getByRole("button", { name: "公開データのキャッシュを更新" }).click();
    await expect(page.getByTestId("cache-refreshed")).toContainText("キャッシュを更新しました");
  } finally {
    await context.close();
  }
}

/** 画面のガイド（次のキー）を読んで押し、結果画面が出るまで打つ */
export const RESULT = /完走しました|途中で終了しました|ライフがなくなりました|タイムアップ/;
/**
 * 人が打つくらいの間隔（既定 110ms ≒ 実効WPM 100 前後）を空ける。
 * 1 秒未満のプレイは保存されず、実効WPM 150 超は「要確認」になってランキングに載らないため。
 */
export async function followGuide(page: Page, { delay = 110, maxKeys = 3000 } = {}) {
  for (let i = 0; i < maxKeys; i++) {
    if (delay) await page.waitForTimeout(delay);
    if (await page.getByRole("heading", { name: RESULT }).isVisible()) return;
    const label = await page
      .locator("p:has-text('次のキー') kbd")
      .textContent({ timeout: 3000 })
      .catch(() => null);
    if (label === null) return;
    if (label === "Enter" || label === "Tab") await page.keyboard.press(label);
    else await page.keyboard.type(label === "スペース" ? " " : label);
  }
}

/** window.confirm を承認する（1 回分） */
export const acceptNextDialog = (page: Page) => page.once("dialog", (d) => d.accept());

/** プレイ画面の「問題集から選ぶ」を開いて、問題集を選ぶ */
export async function openPracticeSet(page: Page, title: RegExp | string, path = "/play") {
  await page.goto(path);
  await page.getByTestId("set-list").locator("summary").click();
  await page.getByTestId("set-list").getByRole("link", { name: title }).click();
  await expect(page).toHaveURL(/\/play\/practice\?set=/);
}

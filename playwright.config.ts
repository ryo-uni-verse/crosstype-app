import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/**
 * e2e テスト（Playwright）。
 *   ローカル: Supabase（supabase start）を起動し、.env.local と SUPABASE_SECRET_KEY を用意してから
 *            npm run build && npm run test:e2e
 *   CI: .github/workflows/ci.yml が Supabase CLI でテスト用の DB を立てて実行します。
 * 既に起動しているサーバーに当てるときは E2E_BASE_URL を指定します（webServer を起動しません）。
 */
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "tests/e2e",
  // 同じ DB を使うので、順番に 1 本ずつ実行する
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 860 } },
      testIgnore: /(mobile|tablet)\.spec/,
    },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec/ },
    // iPad（第 7 世代・横向き）＋外付けキーボードを想定。ブラウザは CI と同じ Chromium でタッチ端末を模擬する
    { name: "tablet", use: { ...devices["iPad (gen 7) landscape"], browserName: "chromium" }, testMatch: /tablet\.spec/ },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "npm run start", url: baseURL, reuseExistingServer: !process.env.CI, timeout: 120_000 },
});

import { defineConfig, devices } from "@playwright/test";
import { testDatabaseUrl } from "./tests/globalSetup";

const port = 3200;
const database = new URL(testDatabaseUrl());

database.pathname += "_browser";

export default defineConfig({
  testDir: "tests/browser",
  testMatch: "**/*.spec.ts",
  outputDir: ".next/browser-results",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${String(port)}`,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: `tsx tests/browser/prepare.ts && tsx scripts/seed/seed.ts && next dev -p ${String(port)}`,
    url: `http://localhost:${String(port)}/robots.txt`,
    timeout: 180_000,
    env: {
      NEXT_DIST_DIR: ".next/browser",
      SITE_URL: `http://localhost:${String(port)}`,
      DATABASE_URL: database.href,
      AUTH_DRIVER: "seed",
      STORAGE_DRIVER: "memory",
      FREEIPA_SERVER: "ipa.test.invalid",
      SESSION_SECRET: "browser-session-secret-that-is-at-least-32-characters",
      SESSION_COOKIE_NAME: "proliige_browser_session",
      NEXTCLOUD_WEBDAV_URL: "",
      NEXTCLOUD_USERNAME: "",
      NEXTCLOUD_PASSWORD: "",
      NEXT_PUBLIC_VAPID_PUBLIC_KEY: "",
      VAPID_PRIVATE_KEY: "",
      VAPID_SUBJECT: "",
      LOG_FILE: ".next/browser.log",
    },
  },
});

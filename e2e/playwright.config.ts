import { defineConfig } from "@playwright/test";
import { WEB_PORT } from "./app";

export default defineConfig({
  testDir: ".",
  // A test.only left behind would skip all the others and still pass.
  forbidOnly: true,
  outputDir: "../test-results",
  // One app and one database, so one test at a time.
  workers: 1,
  fullyParallel: false,
  // In CI, also a report to download when a run fails. It holds the traces of the failed tests.
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: "../playwright-report" }]]
    : [["list"]],
  timeout: 45_000,
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
});

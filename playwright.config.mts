// This file tells Playwright how to open the built app for browser tests.

// `defineConfig` checks that the settings use names Playwright understands.
import { defineConfig } from "@playwright/test";

// `export default` gives Playwright the settings to use when running tests.
export default defineConfig({
  // Playwright opens the browser tests here. Deno runs tests/unit separately.
  testDir: "./tests/browser",
  testMatch: "**/*.test.ts",
  // Start both local websites for all tests before Chrome opens the calculator.
  globalSetup: "./tests/browser/start-server.mts",
  use: {
    channel: "chrome",
    baseURL:
      new URL(process.env.PAGES_BASE || "/", "http://127.0.0.1:4174").href,
  },
});

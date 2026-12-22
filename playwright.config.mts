// This file tells Playwright how to open the built app for browser tests.

// `defineConfig` checks that the settings use names Playwright understands.
import { defineConfig } from "@playwright/test";

// Use a separate local port so the tests can run while Vite is open for edits.
const testPort = 4174;
const testAddress = `http://127.0.0.1:${testPort}`;

// `export default` gives Playwright the settings to use when running tests.
export default defineConfig({
  testDir: "./tests",
  use: { baseURL: testAddress, channel: "chrome" },
  // Build the app, serve it on this computer, and close the server after tests.
  webServer: {
    command:
      `npm run build && node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${testPort} --strictPort`,
    url: testAddress,
  },
});

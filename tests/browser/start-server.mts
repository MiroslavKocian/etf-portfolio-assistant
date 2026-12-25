// Vite's `preview` serves the website that npm built before the browser tests.
import { createServer, preview } from "vite";
// Load React directly so the test site never reads the real proxy settings.
import react from "@vitejs/plugin-react";

// Playwright runs this once and calls the returned function after the tests.
export default async function startServer() {
  // `await` waits for Vite to start. Fail if another app uses the test port.
  // Start development first so preview's production settings cannot disable AI.
  // Ignore the real Vite proxy. A missed interception stays on this computer.
  const demo = await createServer({
    configFile: false,
    plugins: [react()],
    mode: "ai",
    server: { host: "127.0.0.1", port: 4175, strictPort: true },
  });
  try {
    await demo.listen();
    // Prepare the React dependencies before Chrome starts its first timer.
    await demo.transformRequest("/src/main.tsx");
    const server = await preview({
      base: process.env.PAGES_BASE || "/",
      preview: { host: "127.0.0.1", port: 4174, strictPort: true },
    });

    // Wait for both ports to close before the next test run.
    return async () => {
      await Promise.all([demo.close(), server.close()]);
    };
  } catch (error) {
    console.error("Could not start the browser test sites", error);
    await demo.close();
    throw error;
  }
}

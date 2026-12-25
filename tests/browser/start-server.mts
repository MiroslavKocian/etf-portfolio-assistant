// Vite's `preview` serves the website that npm built before the browser tests.
import { preview } from "vite";

// Playwright runs this once and calls the returned function after the tests.
export default async function startServer() {
  // `await` waits for Vite to start. Fail if another app uses the test port.
  const server = await preview({
    preview: { host: "127.0.0.1", port: 4174, strictPort: true },
  });

  // Close this server directly so Windows can release the test port.
  return () => server.close();
}

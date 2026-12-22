// Let Deno's checker recognize browser features such as `document`.
/// <reference lib="dom" />

// `createRoot` connects React to the box named `root` in `index.html`.
import { createRoot } from "react-dom/client";

// `document` is the current web page. Look for its box named `root`.
const rootElement = document.getElementById("root");

// `!` checks for a missing box. Stop and explain what is missing.
if (!rootElement) {
  throw new Error('index.html is missing the element with id="root".');
}

// `render` displays what we give it. `<h1>...</h1>` makes the main heading.
createRoot(rootElement).render(<h1>ETF Portfolio Assistant</h1>);

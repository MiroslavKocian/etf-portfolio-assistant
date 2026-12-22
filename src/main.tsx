// This file starts React and shows the app inside the page from index.html.

// Let Deno's checker recognize browser features such as `document`.
/// <reference lib="dom" />

// `useState` lets React remember the selected number of years.
import { useState } from "react";
// `createRoot` connects React to the box named `root` in `index.html`.
import { createRoot } from "react-dom/client";
// Reuse the calculation in `allocation.ts` for every slider value.
import { calculateAllocationForHorizon } from "./allocation.ts";

// `AllocationPage` describes the part of the page that React can update.
function AllocationPage() {
  // The brackets name the current value and the way to change it. Start at 0.
  const [yearsUntilNeeded, setYearsUntilNeeded] = useState(0);
  // `?` picks "year" for exactly 1 and "years" for every other number.
  const yearLabel = yearsUntilNeeded === 1 ? "year" : "years";

  // Calculate the result again each time React shows a new slider value.
  const result = calculateAllocationForHorizon(yearsUntilNeeded);

  // `<main>` groups the content, and `<h1>` marks the main heading.
  // `htmlFor` links the question and the displayed number to this slider.
  // `type="range"` makes a slider. It moves in whole years from 0 through 100.
  // `onChange` runs after each move and saves the slider's `valueAsNumber`.
  // `{...}` puts the saved value into the slider and the number beside it.
  // `{/* ... */}` adds a comment inside the page markup.
  return (
    <main>
      <h1>ETF Portfolio Assistant</h1>
      <p>
        <label htmlFor="years-until-needed">
          How many years until you first need this money?
        </label>
      </p>
      <input
        id="years-until-needed"
        type="range"
        min={0}
        max={100}
        step={1}
        value={yearsUntilNeeded}
        onChange={(event) =>
          setYearsUntilNeeded(event.currentTarget.valueAsNumber)}
      />
      <output htmlFor="years-until-needed">
        {yearsUntilNeeded} {yearLabel}
      </output>
      {/* `kind` tells us whether to show the reserve label or the bar. */}
      {result.kind === "short-term-reserve"
        ? <p>Short-term reserve</p>
        : (
          <section className="allocation-result" aria-label="Model allocation">
            {/* `className` applies the matching color from allocation.css. */}
            <p>
              <span className="allocation-stocks-label">
                {result.stocksPercent}% stocks
              </span>
              {", "}
              <span className="allocation-bonds-label">
                {result.bondsPercent}% bonds
              </span>
            </p>
            {/* `aria-hidden` lets screen readers use the text labels instead. */}
            <div className="allocation-bar" aria-hidden="true">
              {/* `style` sets each width. `${...}` inserts its number. */}
              <div
                className="allocation-stocks"
                style={{ width: `${result.stocksPercent}%` }}
              />
              <div
                className="allocation-bonds"
                style={{ width: `${result.bondsPercent}%` }}
              />
            </div>
          </section>
        )}
    </main>
  );
}

// `document` is the current web page. Look for its box named `root`.
const rootElement = document.getElementById("root");

// `!` checks for a missing box. Stop and explain what is missing.
if (!rootElement) {
  throw new Error('index.html is missing the element with id="root".');
}

// `render` displays the page described by `<AllocationPage />`.
createRoot(rootElement).render(<AllocationPage />);

// This file starts React and shows the app inside the page from index.html.

// Let Deno's checker recognize browser features such as `document`.
/// <reference lib="dom" />

// `useState` lets React remember whether the calculator is open.
import { useState } from "react";
// `createRoot` connects React to the box named `root` in `index.html`.
import { createRoot } from "react-dom/client";
// Show the slider, questions, and result after the visitor confirms the list.
import { AllocationCalculator } from "./AllocationCalculator.tsx";
// Show the six checks and the button that opens the calculator.
import { InvestmentChecklist } from "./InvestmentChecklist.tsx";

// `AllocationPage` keeps the checklist visible above the calculator.
function AllocationPage() {
  // Keep the calculator closed until the visitor confirms the checklist.
  const [calculatorOpen, setCalculatorOpen] = useState(false);

  // `<main>` groups the content, and `<h1>` marks the main heading.
  // `{/* ... */}` adds a comment inside the page markup.
  return (
    <main>
      <h1>ETF Portfolio Assistant</h1>
      <p>
        I built this free demo to showcase my programming skills. I’m sharing
        how I review my own finances and how I use a simple model to explore a
        stock-and-bond split. I’m sharing both for educational purposes only.
      </p>
      {/* Let the checklist ask the page to open or close the calculator. */}
      <InvestmentChecklist
        calculatorOpen={calculatorOpen}
        onOpenChange={setCalculatorOpen}
      />
      {/* Keep the checklist above the calculator when it opens. */}
      {calculatorOpen && <AllocationCalculator />}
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

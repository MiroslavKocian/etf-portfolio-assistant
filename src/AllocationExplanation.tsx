// Show a sample explanation of the result already calculated on the page.

// React's `useState` remembers whether the visitor clicked the button.
import { useState } from "react";
// Read which details the calculator provides without running it again.
import type { calculateQuestionnaireAllocation } from "./allocation-questionnaire.ts";

// `ReturnType` uses the calculator's own description of its possible results.
type Result = ReturnType<typeof calculateQuestionnaireAllocation>;

// `{ result }` takes the current result from the information the page sends.
export function AllocationExplanation({ result }: { result: Result }) {
  // Start with the sample hidden. Clicking the button makes it visible.
  const [showExplanation, setShowExplanation] = useState(false);

  // The empty status area lets screen readers announce the sample when it opens.
  return (
    <>
      <button type="button" onClick={() => setShowExplanation(true)}>
        Explain my result
      </button>
      <div role="status">
        {showExplanation && (
          <p>
            <strong>Sample explanation.</strong> {result.kind === "allocation"
              ? (
                <>
                  My time horizon gives me a starting point of{" "}
                  {result.startingStocksPercent}% stocks. After applying the
                  adjustments shown above, my example puts{" "}
                  {result.stocksPercent}% in stocks and{" "}
                  {result.bondsPercent}% in bonds.
                </>
              )
              : (
                <>
                  I may need this money soon. The model shows savings because a
                  market drop could leave me short when I need the money.
                </>
              )}
          </p>
        )}
      </div>
    </>
  );
}

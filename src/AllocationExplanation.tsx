// Vite tells us whether the visitor started the local AI demo.
/// <reference types="vite/client" />

// React's `useState` remembers what to show after the visitor clicks.
import { useState } from "react";
// Use the calculator's answers and result for this slider position.
import {
  type ExplanationInputs,
  explanationReasons,
  selectedAnswers,
  validChoice,
} from "./allocation-explanation.ts";

// Only a configured build or the local AI command can contact the Worker.
const endpoint = import.meta.env.PROD
  ? import.meta.env.VITE_EXPLANATION_URL
  : import.meta.env.MODE === "ai"
  ? "/api/explain"
  : undefined;

// The Worker needs the slider number and answer codes to repeat the calculation.
type Inputs = Pick<ExplanationInputs, "answers" | "result"> & {
  yearsUntilNeeded: number;
};

export function AllocationExplanation(
  { yearsUntilNeeded, answers, result }: Inputs,
) {
  // Keep the sample available when the local server or free AI is unavailable.
  const [showSample, setShowSample] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paragraph, setParagraph] = useState("");
  // Use the original dropdown text for both the live and sample explanations.
  const selections = selectedAnswers(answers);

  // Only a button click can start a request. Each click gets one attempt.
  async function explain() {
    if (!endpoint) {
      setShowSample(true);
      return;
    }

    setLoading(true);
    setShowSample(false);
    setParagraph("");
    try {
      // Send only the slider and answers. Stop waiting after 30 seconds.
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ years: yearsUntilNeeded, answers }),
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error(`Worker returned ${response.status}`);

      // Build the paragraph locally. Even a forged reply can only pick a reason.
      const reply = await response.json();
      const reasons = explanationReasons({ answers, result });
      if (!validChoice(reply?.choice, reasons.length)) {
        throw new Error("Invalid reason number");
      }
      const [first] = reasons.splice(reply.choice - 1, 1);
      setParagraph([first, ...reasons].join(" "));
    } catch (error) {
      console.error("Could not load the AI explanation", error);
      setShowSample(true);
    } finally {
      // Allow another click after either a reply or an error.
      setLoading(false);
    }
  }

  // The empty status area lets screen readers announce the result when it opens.
  return (
    <>
      {endpoint && (
        <p>
          Explain my result sends the time horizon and answer codes to the
          Worker. Cloudflare AI uses the calculated result and rules to choose
          the first reason. The demo supplies the wording.
        </p>
      )}
      <button
        type="button"
        disabled={loading}
        onClick={explain}
      >
        Explain my result
      </button>
      <div role="status">
        {/* Only the calculator supplies these words, including zero-point choices. */}
        {(loading || paragraph || showSample) && selections.length > 0 && (
          <section aria-label="My answers">
            <strong>My answers</strong>
            <ul>
              {selections.map((item) => <li key={item.id}>{item.label}</li>)}
            </ul>
          </section>
        )}
        {loading && <p>Preparing my explanation…</p>}
        {paragraph && (
          <p>
            <strong>AI chose the first reason.</strong> {paragraph}
          </p>
        )}
        {showSample && endpoint && <p>AI is unavailable right now.</p>}
        {showSample && (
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
                  I may need this money soon. The demo shows{" "}
                  {result.kind === "short-term-savings"
                    ? "short-term savings"
                    : "a short-term reserve"}{" "}
                  because a market drop could leave me short when I need it.
                </>
              )}
          </p>
        )}
      </div>
    </>
  );
}

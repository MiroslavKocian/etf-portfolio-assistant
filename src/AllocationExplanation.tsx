// Vite tells us whether the visitor started the local AI demo.
/// <reference types="vite/client" />

// React's `useState` remembers what to show after the visitor clicks.
import { useState } from "react";
// Use the calculator's answers and result for this slider position.
import {
  type ExplanationInputs,
  selectedAnswers,
} from "./allocation-explanation.ts";

// Only `npm run dev:ai` enables Cloudflare. Published builds use the sample.
const useCloudflare = import.meta.env.DEV && import.meta.env.MODE === "ai";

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
    if (!useCloudflare) {
      setShowSample(true);
      return;
    }

    setLoading(true);
    setShowSample(false);
    setParagraph("");
    try {
      // Send only the slider and answers. Stop waiting after 30 seconds.
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ years: yearsUntilNeeded, answers }),
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error(`Worker returned ${response.status}`);

      // Check the reply before showing it as plain text on the page.
      const reply = await response.json();
      if (typeof reply?.explanation !== "string" || !reply.explanation.trim()) {
        throw new Error("Missing explanation text");
      }
      setParagraph(reply.explanation);
    } catch (error) {
      console.error("Could not load the AI explanation", error);
      setShowSample(true);
    } finally {
      // Allow another click after either a reply or an error.
      setLoading(false);
    }
  }

  // The empty status area lets screen readers announce the sample when it opens.
  return (
    <>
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
              {selections.map((item) => <li key={item.title}>{item.label}</li>)}
            </ul>
          </section>
        )}
        {loading && <p>Preparing my explanation…</p>}
        {paragraph && (
          <p>
            <strong>AI explanation.</strong> {paragraph}
          </p>
        )}
        {showSample && useCloudflare && <p>AI is unavailable right now.</p>}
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

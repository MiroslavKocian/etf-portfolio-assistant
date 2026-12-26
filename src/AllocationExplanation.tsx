// Vite tells us whether the visitor started the local AI demo.
/// <reference types="vite/client" />

// React's `useState` remembers what to show after the visitor clicks.
import { describeHorizon } from "./allocation.ts";
import { useState } from "react";
// Use the calculator's answers and result for this slider position.
import {
  checkedReasons,
  createExplanationRequest,
  type ExplanationInputs,
  selectedAnswers,
  stockLimitExplanation,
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
  const [mixed, setMixed] = useState(false);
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
    setMixed(false);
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

      // React displays the generated paragraph as plain text.
      const reply = await response.json();
      // Only the calculator sets the order, labels and figures.
      const { details } = createExplanationRequest({
        horizonLabel: describeHorizon(yearsUntilNeeded),
        answers,
        result,
      });
      const keys = Object.keys(details.topics);
      const reasons = checkedReasons(reply?.reasons, keys);
      if (!reasons) throw new Error("Invalid explanation");
      if (result.kind !== "allocation") {
        setParagraph(reasons.horizon);
        return;
      }
      // Fill only missing topics. Keep every accepted sentence in its place.
      // A long wait before an expense does not make its payment date flexible.
      // Keep the deadline and its deduction consistent even with an older Worker.
      const fixedExpense = answers.goal === "fixed-date";
      setMixed(fixedExpense || Object.keys(reasons).length < keys.length);
      const horizon = fixedExpense
        ? `The starting share uses the time left until the fixed expense in ${
          describeHorizon(yearsUntilNeeded)
        }.`
        : reasons.horizon ??
          "The demo uses the time horizon to set the starting stock share.";
      const lines = [
        `Starting stocks: ${result.startingStocksPercent}%. ${horizon}`,
      ];
      for (const item of result.adjustments) {
        // A selected baseline has a specific reason. A blank has none.
        const selection = selections.find((entry) => entry.id === item.id);
        if (!selection) continue;
        const reason = fixedExpense && item.id === "goal"
          ? selection.reason
          : reasons[item.id] ?? selection.reason;
        const sign = item.points > 0 ? "+" : "";
        lines.push(
          `${item.title}: ${sign}${item.points} points. ${reason}`,
        );
      }
      const correction = stockLimitExplanation(result);
      if (correction) lines.push(correction);
      lines.push(
        `Final split: ${result.stocksPercent}% stocks, ${result.bondsPercent}% bonds.`,
      );
      if (result.bondsPercent > 0) {
        lines.push(reasons.bonds ?? "Bonds can also lose value.");
      }
      setParagraph(lines.join("\n"));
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
          Cloudflare AI uses the time horizon, result and selected rules to
          explain the split. AI can make mistakes.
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
          <section aria-label="Explanation">
            <strong>AI explanation.</strong>
            {mixed && <p>The calculator supplied some reasons.</p>}
            <ul>
              {paragraph.split("\n").map((line) => <li key={line}>{line}</li>)}
            </ul>
          </section>
        )}
        {showSample && endpoint && <p>The AI reply could not be used.</p>}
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

// React's `useState` remembers the slider position and questionnaire answers.
import { useState } from "react";
// Load the questions and the rules that add their points to the slider result.
import {
  allocationQuestions,
  calculateQuestionnaireAllocation,
} from "./allocation-questionnaire.ts";
// Share the slider's labels and maximum with the explanation and calculation.
import { describeHorizon, maximumHorizonYears } from "./allocation.ts";
// Show the explanation button below the calculated result.
import { AllocationExplanation } from "./AllocationExplanation.tsx";

// `AllocationCalculator` updates the result as the visitor changes an answer.
export function AllocationCalculator() {
  // The brackets name the current value and the way to change it. Start at 0.
  const [yearsUntilNeeded, setYearsUntilNeeded] = useState(0);
  // `Record<string, string>` stores each selected answer under its question ID.
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // The last slider position represents money I do not expect to withdraw.
  const horizonLabel = describeHorizon(yearsUntilNeeded);

  // Use the latest slider value and answers to calculate the split.
  const result = calculateQuestionnaireAllocation(yearsUntilNeeded, answers);

  // `htmlFor` links the question and the displayed number to this slider.
  // `type="range"` makes a slider. It moves in whole years from 0 through 50.
  // `onChange` runs after each move and saves the slider's `valueAsNumber`.
  // `{...}` puts the saved value into the slider and the number beside it.
  return (
    <section aria-label="Allocation calculator">
      <p>
        <label htmlFor="years-until-needed">
          How many years until I first need this money?
        </label>
      </p>
      <p>
        I move the slider to see how the example stock-and-bond split changes
        with the number of years I select.
      </p>
      {/* `autoFocus` focuses the slider. `aria-valuetext` reads its label aloud. */}
      <input
        id="years-until-needed"
        type="range"
        autoFocus
        min={0}
        max={maximumHorizonYears}
        step={1}
        value={yearsUntilNeeded}
        aria-valuetext={horizonLabel}
        onChange={(event) => {
          setYearsUntilNeeded(event.currentTarget.valueAsNumber);
        }}
      />
      <output htmlFor="years-until-needed">
        {horizonLabel}
      </output>
      <div className="allocation-questions">
        {allocationQuestions.map((question) => (
          <div key={question.id}>
            <label htmlFor={question.id}>{question.question}</label>
            {/* `in` checks whether this question has a scenario to read. */}
            {"example" in question && (
              <p id="risk-example">{question.example}</p>
            )}
            {/* A blank option adds zero points for this question. */}
            <select
              id={question.id}
              aria-describedby={"example" in question
                ? "risk-example"
                : undefined}
              value={answers[question.id] ?? ""}
              onChange={(event) => {
                const answer = event.currentTarget.value;
                // `...` copies the other answers. Save this one by question ID.
                setAnswers((previousAnswers) => ({
                  ...previousAnswers,
                  [question.id]: answer,
                }));
              }}
            >
              <option value="">Choose an answer</option>
              {question.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <small className="selected-answer">
              {question.options.find((option) =>
                option.value === answers[question.id]
              )?.label}
            </small>
          </div>
        ))}
      </div>
      {yearsUntilNeeded === maximumHorizonYears &&
        answers.goal === "fixed-date" && (
        <p role="alert">
          A fixed date conflicts with never needing the money. Change the slider
          or the goal before requesting an explanation.
        </p>
      )}
      <h2>My illustrative allocation</h2>
      {/* Only split results have stock and bond percentages to show. */}
      {result.kind === "allocation"
        ? (
          <section
            className="allocation-result"
            aria-label="Model allocation"
            aria-live="polite"
          >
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
            <ul aria-label="Stock percentage breakdown">
              <li>Starting stocks: {result.startingStocksPercent}%</li>
              {result.adjustments.map((adjustment) => (
                <li key={adjustment.id}>
                  {adjustment.title}: {adjustment.points > 0 ? "+" : ""}
                  {adjustment.points} points
                </li>
              ))}
              {/* Show any change needed to keep the result within 0–100%. */}
              {result.limitAdjustment !== 0 && (
                <li>
                  Stock limit: {result.limitAdjustment > 0 ? "+" : ""}
                  {result.limitAdjustment} points
                </li>
              )}
            </ul>
          </section>
        )
        : (
          <p aria-live="polite">
            {result.kind === "short-term-savings"
              ? "Short-term savings"
              : "Short-term reserve"}
          </p>
        )}
      {/* A new `key` starts with the explanation hidden after any change. */}
      {!(yearsUntilNeeded === maximumHorizonYears &&
        answers.goal === "fixed-date") && (
        <AllocationExplanation
          key={JSON.stringify([yearsUntilNeeded, answers])}
          yearsUntilNeeded={yearsUntilNeeded}
          answers={answers}
          result={result}
        />
      )}
    </section>
  );
}

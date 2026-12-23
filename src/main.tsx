// This file starts React and shows the app inside the page from index.html.

// Let Deno's checker recognize browser features such as `document`.
/// <reference lib="dom" />

// `useState` lets React remember checkmarks and the selected number of years.
import { useState } from "react";
// `createRoot` connects React to the box named `root` in `index.html`.
import { createRoot } from "react-dom/client";
// Load the questions and the rules that add their points to the slider result.
import {
  allocationQuestions,
  calculateQuestionnaireAllocation,
} from "./allocation-questionnaire.ts";
// Use the same maximum for the slider and the allocation calculation.
import { maximumHorizonYears } from "./allocation.ts";

// Each row supplies a heading and explanation for one checkbox.
const checklistItems = [
  {
    title: "Insurance",
    description:
      "I review what my insurance covers and look for gaps that matter to me.",
  },
  {
    title: "Retirement savings",
    description:
      "I review how much I’m saving for retirement and whether my employer contributes.",
  },
  {
    title: "Net worth and budget",
    description:
      "I subtract what I owe from what I own. I also compare my monthly take-home income with my spending, including bills that come up irregularly.",
  },
  {
    title: "Emergency fund",
    description:
      "I aim to keep about six months of essential expenses in savings I can access quickly.",
  },
  {
    title: "Debt",
    description:
      "I list my debts and their interest rates. I prioritise paying down debt that charges more than 6% a year.",
  },
  {
    title: "Live below my means",
    description:
      "I aim to spend less than I earn. I set aside money I’ll need soon and invest what I can leave invested for the long term.",
  },
];

// `AllocationPage` keeps the checklist visible above the calculator.
function AllocationPage() {
  // The brackets name the current values and the functions that change them.
  // `map` gives every item the same starting value of `false`, or unchecked.
  const [checkedItems, setCheckedItems] = useState(
    () => checklistItems.map(() => false),
  );
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  // `every` gives `true` only when each item is checked.
  const allItemsChecked = checkedItems.every((isChecked) => isChecked);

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
      <fieldset className="investment-checklist">
        {/* `legend` gives the group of checkboxes a name. */}
        <legend>What I review before I invest</legend>
        {checklistItems.map((item, itemIndex) => (
          // `key` tells React which row this is. The label is clickable.
          <label key={item.title}>
            <input
              type="checkbox"
              checked={checkedItems[itemIndex]}
              onChange={(event) => {
                // Save this checkmark and keep the others as they were.
                const isChecked = event.currentTarget.checked;
                setCheckedItems((previousItems) =>
                  previousItems.map((previousValue, previousIndex) =>
                    previousIndex === itemIndex ? isChecked : previousValue
                  )
                );
                // Close the calculator when the checklist changes.
                setCalculatorOpen(false);
              }}
            />
            <span>
              <strong>{item.title}.</strong> {item.description}
            </span>
          </label>
        ))}
        {/* `&&` requires all boxes checked and the calculator still closed. */}
        {allItemsChecked && !calculatorOpen && (
          <button
            type="button"
            onClick={() => setCalculatorOpen(true)}
          >
            I’ve read the checklist. Show me the calculator.
          </button>
        )}
      </fieldset>
      {/* Keep the checklist above the calculator when it opens. */}
      {calculatorOpen && <AllocationCalculator />}
    </main>
  );
}

// `AllocationCalculator` updates the result as the visitor changes an answer.
function AllocationCalculator() {
  // The brackets name the current value and the way to change it. Start at 0.
  const [yearsUntilNeeded, setYearsUntilNeeded] = useState(0);
  // `Record<string, string>` stores each selected answer under its question ID.
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // `?` picks "year" for exactly 1 and "years" for every other number.
  const yearLabel = yearsUntilNeeded === 1 ? "year" : "years";
  // The final position represents money I do not expect to withdraw.
  const horizonLabel = yearsUntilNeeded === maximumHorizonYears
    ? "I would never need them"
    : `${yearsUntilNeeded} ${yearLabel}`;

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
        onChange={(event) =>
          setYearsUntilNeeded(event.currentTarget.valueAsNumber)}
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
          </div>
        ))}
      </div>
      <h2>My illustrative allocation</h2>
      {/* Only split results have stock and bond percentages to show. */}
      {result.kind === "allocation"
        ? (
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
            <ul aria-label="Stock percentage breakdown">
              <li>Starting stocks: {result.startingStocksPercent}%</li>
              {result.adjustments.map((adjustment) => (
                <li key={adjustment.title}>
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
          <p>
            {result.kind === "short-term-savings"
              ? "Short-term savings"
              : "Short-term reserve"}
          </p>
        )}
    </section>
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

// Node's `deepStrictEqual` checks all details. `match` checks required wording.
// `doesNotMatch` checks that irrelevant instructions are absent.
import { deepStrictEqual, doesNotMatch, match } from "node:assert/strict";
// Calculate the result as the page does, then prepare the explanation locally.
import {
  calculateQuestionnaireAllocation,
} from "../../src/allocation-questionnaire.ts";
import { createExplanationRequest } from "../../src/allocation-explanation.ts";

Deno.test("requests reasons for the four-year example and its bond risk", () => {
  const answers = {
    goal: "fixed-date",
    experience: "no-downturn",
    risk: "unsure",
  };
  const result = calculateQuestionnaireAllocation(4, answers);
  const { instructions, details } = createExplanationRequest({
    horizonLabel: "4 years",
    answers,
    result,
  });

  // Check the example independently of the calculator's own answer.
  deepStrictEqual(details.timeHorizon, "4 years");
  // Match each reason to its adjustment, including the zero-point selection.
  if (details.result.kind !== "allocation") throw new Error("Expected a split");
  const adjustments = details.result.adjustments;
  deepStrictEqual(details.result.startingStocksPercent, 30);
  deepStrictEqual(adjustments.map((item) => item.points), [-20, 0, -10]);
  match(details.reasons[1].text, /fixed deadline/);
  match(details.reasons[2].text, /neutral experience/);
  match(details.reasons[3].text, /easier to tolerate/);
  deepStrictEqual(details.result.stocksPercent, 0);
  deepStrictEqual(details.result.bondsPercent, 100);

  // The model receives general reasons without the visitor's original wording.
  doesNotMatch(JSON.stringify(details), /questionnaire|I’ve invested|I’m/);
  match(instructions, /only its number/);
  match(JSON.stringify(details.reasons), /Bonds can also lose value/);
  doesNotMatch(JSON.stringify(details.reasons), /keep stocks at/);
});

Deno.test("without answers the model gets no questionnaire adjustments", () => {
  const result = calculateQuestionnaireAllocation(10, {});
  const { details } = createExplanationRequest({
    horizonLabel: "10 years",
    answers: {},
    result,
  });
  deepStrictEqual(details.result, { ...result, adjustments: [] });
});

Deno.test("clearing experience leaves the four-year result unchanged", () => {
  // The experience answer and a blank both add zero, but only one is missing.
  const answers = { goal: "fixed-date", experience: "", risk: "unsure" };
  const result = calculateQuestionnaireAllocation(4, answers);
  const { details } = createExplanationRequest({
    horizonLabel: "4 years",
    answers,
    result,
  });
  // The blank middle choice must not shift the risk reason onto experience.
  if (details.result.kind !== "allocation") throw new Error("Expected a split");
  const adjustments = details.result.adjustments;
  deepStrictEqual(adjustments.map((item) => item.points), [-20, -10]);
  match(details.reasons[2].text, /easier to tolerate/);
  doesNotMatch(JSON.stringify(details), /Unanswered|Investment experience/);
  const completed = { ...answers, experience: "no-downturn" };
  deepStrictEqual(result, calculateQuestionnaireAllocation(4, completed));
});

Deno.test("keeps the final slider label and the stock limit adjustment", () => {
  // At the last position, growth adds ten points to an already full stock share.
  const answers = { goal: "growth", experience: "no-downturn", risk: "hold" };
  const result = calculateQuestionnaireAllocation(50, answers);
  const { instructions, details } = createExplanationRequest({
    horizonLabel: "I would never need this money",
    answers,
    result,
  });

  // These two answers add zero points even though the visitor answered both.
  deepStrictEqual(details.timeHorizon, "I would never need this money");
  if (details.result.kind !== "allocation") throw new Error("Expected a split");
  deepStrictEqual(details.result.adjustments.length, 3);
  deepStrictEqual(details.result.limitAdjustment, -10);
  match(instructions, /limit correction/);
  match(JSON.stringify(details.reasons), /removes 10 points/);
});

Deno.test("explains the lower limit only when it changes the split", () => {
  // Selling takes the example below zero, so the demo adds ten points back.
  const answers = { goal: "fixed-date", risk: "sell" };
  const result = calculateQuestionnaireAllocation(4, answers);
  const { details } = createExplanationRequest({
    horizonLabel: "4 years",
    answers,
    result,
  });
  match(JSON.stringify(details.reasons), /adds 10 points/);
});

Deno.test("keeps both short-term results without adding percentages", () => {
  // At two years a fixed expense takes priority over the usual split.
  for (const years of [0, 2]) {
    const answers = years === 2 ? { goal: "fixed-date" } : { goal: "" };
    const result = calculateQuestionnaireAllocation(years, answers);
    const { instructions, details } = createExplanationRequest({
      horizonLabel: `${years} years`,
      answers,
      result,
    });
    deepStrictEqual(details.result, {
      kind: years === 2 ? "short-term-savings" : "short-term-reserve",
    });
    // Ask for the correct short-term outcome without inventing a split.
    const outcome = years === 2 ? /short-term savings/ : /short-term reserve/;
    match(details.reasons[0].text, outcome);
    doesNotMatch(JSON.stringify(details), /Percent|adjustments/);
    match(instructions, /only its number/);
  }
});

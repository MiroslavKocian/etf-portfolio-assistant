// Node's `deepStrictEqual` checks all details. `match` checks required wording.
// `doesNotMatch` checks that irrelevant instructions are absent.
import { deepStrictEqual, doesNotMatch, match } from "node:assert/strict";
// Calculate the result as the page does, then prepare the explanation locally.
import {
  calculateQuestionnaireAllocation,
} from "../../src/allocation-questionnaire.ts";
import {
  checkedReasons,
  createExplanationRequest,
  stockLimitExplanation,
} from "../../src/allocation-explanation.ts";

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
  match(adjustments[0].reason, /fixed deadline/);
  match(adjustments[1].reason, /baseline/);
  match(adjustments[2].reason, /easier to tolerate/);
  deepStrictEqual(details.result.stocksPercent, 0);
  deepStrictEqual(details.result.bondsPercent, 100);

  // The model receives general reasons without the visitor's original wording.
  doesNotMatch(JSON.stringify(details), /questionnaire|I’ve invested|I’m/);
  match(instructions, /JSON object/);
  match(details.topics.bonds, /lose value/);
  deepStrictEqual(details.topics.limit, undefined);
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
  match(adjustments[1].reason, /easier to tolerate/);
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
  deepStrictEqual(details.topics.limit, undefined);
  match(instructions, /No numbers/);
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
  if (details.result.kind !== "allocation") throw new Error("Expected a split");
  deepStrictEqual(details.result.limitAdjustment, 10);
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
    match(details.topics.horizon, /expense|withdrawal/);
    doesNotMatch(JSON.stringify(details), /Percent|adjustments/);
    match(instructions, /JSON object/);
  }
});

Deno.test("checks every selected rule in the 55/45 example", () => {
  const answers = { goal: "fixed-date", experience: "new", risk: "unsure" };
  const result = calculateQuestionnaireAllocation(17, answers);
  const { details } = createExplanationRequest({
    horizonLabel: "17 years",
    answers,
    result,
  });
  if (result.kind !== "allocation") throw new Error("Expected a split");
  deepStrictEqual([result.stocksPercent, result.bondsPercent], [55, 45]);
  const keys = Object.keys(details.topics);
  deepStrictEqual(keys, ["horizon", "goal", "risk", "bonds"]);
  const reasons = {
    horizon: "More years can allow time for recovery.",
    goal: "A shorter deadline can restrict recovery time.",
    risk: "Smaller swings may be easier to tolerate.",
    bonds: "Higher interest rates can lower bond prices.",
  };
  deepStrictEqual(
    checkedReasons({ ...reasons, goal: reasons.horizon }, keys)?.goal,
    undefined,
  );
  deepStrictEqual(checkedReasons(reasons, keys), reasons);
  const { goal: original, ...remaining } = reasons;
  match(original, /recovery/);
  for (
    const goal of [
      "No points are awarded for missing answers.",
      "The demo chooses an investment goal.",
      "The final stock share becomes 80%.",
    ]
  ) {
    deepStrictEqual(checkedReasons({ ...reasons, goal }, keys), remaining);
  }
  deepStrictEqual(checkedReasons(remaining, keys), remaining);
  deepStrictEqual(
    checkedReasons({ ...reasons, extra: reasons.goal }, keys),
    reasons,
  );
});

Deno.test("explains signed stock corrections only beyond the limits", () => {
  for (
    const [stocksPercent, limitAdjustment, expected] of [
      [0, 5, /\+5 points.*-5%.*minimum of 0%/],
      [0, 10, /\+10 points.*-10%.*minimum of 0%/],
      [100, -15, /-15 points.*115%.*maximum of 100%/],
      [0, 0, /^$/],
      [100, 0, /^$/],
    ] as const
  ) {
    match(stockLimitExplanation({ stocksPercent, limitAdjustment }), expected);
  }
});

Deno.test("distinguishes short horizons from the cause of volatility", () => {
  for (const year of [2, 3, 4, 6]) {
    const { details } = createExplanationRequest({
      horizonLabel: year + " years",
      answers: {},
      result: calculateQuestionnaireAllocation(year, {}),
    });
    match(details.topics.horizon, /Short horizon/);
  }
  deepStrictEqual(
    checkedReasons({
      horizon:
        "Short timeframes may cause volatility that could impact savings.",
    }, ["horizon"]),
    null,
  );
});

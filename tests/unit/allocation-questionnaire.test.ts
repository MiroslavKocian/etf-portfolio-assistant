// Check the questionnaire rules using examples with known percentages.

// Node's checks run in Deno. `equal` compares values and `deepStrictEqual`
// compares whole answers, including each item in a list.
import { deepStrictEqual, equal } from "node:assert/strict";
// Use the same calculation as the page so both use the same rules.
import {
  calculateQuestionnaireAllocation,
} from "../../src/allocation-questionnaire.ts";

// Fail with a clear message if a test expects percentages but gets a reserve.
function getSplit(years: number, answers: Record<string, string | undefined>) {
  const result = calculateQuestionnaireAllocation(years, answers);
  if (result.kind !== "allocation") {
    throw new Error(`Expected a stock and bond split at ${years} years.`);
  }
  return result;
}

Deno.test("uses the fixed-date goal's year limits", () => {
  const answers = { goal: "fixed-date" };
  for (const years of [0, 1, 2, 3.99]) {
    equal(
      calculateQuestionnaireAllocation(years, answers).kind,
      "short-term-savings",
    );
  }

  // Check both sides of each change to the goal's deduction.
  const cases = [
    { years: 4, stocks: 10 },
    { years: 6.99, stocks: 10 },
    { years: 7, stocks: 35 },
    { years: 14.99, stocks: 45 },
    { years: 15, stocks: 70 },
    { years: 19.99, stocks: 70 },
    { years: 20, stocks: 85 },
    { years: 50, stocks: 95 },
  ];
  for (const { years, stocks } of cases) {
    equal(getSplit(years, answers).stocksPercent, stocks);
  }
});

Deno.test("applies each answer to the starting stock percentage", () => {
  // At ten years the starting split is 60% stocks and 40% bonds.
  const cases = [
    { answers: { goal: "gradual-withdrawals" }, stocks: 50 },
    { answers: { goal: "growth" }, stocks: 70 },
    { answers: { experience: "new" }, stocks: 55 },
    { answers: { experience: "no-downturn" }, stocks: 60 },
    { answers: { experience: "through-downturn" }, stocks: 65 },
    { answers: { risk: "sell" }, stocks: 40 },
    { answers: { risk: "hold" }, stocks: 60 },
    { answers: { risk: "unsure" }, stocks: 50 },
    { answers: { risk: "unknown-answer" }, stocks: 60 },
    { answers: {}, stocks: 60 },
  ];
  for (const { answers, stocks } of cases) {
    const result = getSplit(10, answers);
    equal(result.stocksPercent, stocks);
    equal(result.stocksPercent + result.bondsPercent, 100);
  }
});

Deno.test("combines the answers and reports each change", () => {
  const result = getSplit(10, {
    goal: "fixed-date",
    experience: "new",
    risk: "unsure",
  });
  equal(result.startingStocksPercent, 60);
  deepStrictEqual(result.adjustments, [
    { id: "goal", title: "Investment goal", points: -15 },
    { id: "experience", title: "Investment experience", points: -5 },
    { id: "risk", title: "Risk tolerance", points: -10 },
  ]);
  equal(result.stocksPercent, 30);
  equal(result.bondsPercent, 70);
});

Deno.test("preserves reserves and limits stocks to zero through one hundred", () => {
  const growth = {
    goal: "growth",
    experience: "through-downturn",
    risk: "hold",
  };
  equal(calculateQuestionnaireAllocation(1, growth).kind, "short-term-reserve");
  equal(
    calculateQuestionnaireAllocation(3, { ...growth, goal: "fixed-date" }).kind,
    "short-term-savings",
  );

  const maximum = getSplit(50, growth);
  equal(maximum.stocksPercent, 100);
  equal(maximum.bondsPercent, 0);
  equal(maximum.limitAdjustment, -15);

  const minimum = getSplit(2, { goal: "gradual-withdrawals", risk: "sell" });
  equal(minimum.stocksPercent, 0);
  equal(minimum.bondsPercent, 100);
  equal(minimum.limitAdjustment, 15);
});

Deno.test("checks every slider and answer combination against the published rules", () => {
  // Include a blank alongside each question's three choices.
  let cases = 0;
  for (let year = 0; year <= 50; year++) {
    const start = [
      15,
      30,
      50,
      60,
      80,
      90,
      100,
    ][[4, 7, 10, 15, 20, 25, 51].findIndex((end) => year < end)];
    const deadline = year < 7 ? -20 : year < 15 ? -15 : year < 20 ? -10 : -5;
    for (
      const [goal, g] of Object.entries({
        "": 0,
        "fixed-date": deadline,
        "gradual-withdrawals": -10,
        growth: 10,
      })
    ) {
      for (
        const [experience, e] of Object.entries({
          "": 0,
          new: -5,
          "no-downturn": 0,
          "through-downturn": 5,
        })
      ) {
        for (
          const [risk, r] of Object.entries({
            "": 0,
            sell: -20,
            hold: 0,
            unsure: -10,
          })
        ) {
          cases++;
          const answers = { goal, experience, risk };
          const result = calculateQuestionnaireAllocation(year, answers);
          const context = JSON.stringify({ year, answers });
          if (year < 4 && goal === "fixed-date") {
            equal(result.kind, "short-term-savings", context);
          } else if (year < 2) {
            equal(result.kind, "short-term-reserve", context);
          } else {
            // Check each contribution even if the limit masks a mistake.
            const raw = start + g + e + r;
            const stocks = Math.max(0, Math.min(100, raw));
            if (result.kind !== "allocation") throw Error(context);
            deepStrictEqual(result.adjustments.map((item) => item.points), [
              g,
              e,
              r,
            ], context);
            equal(result.stocksPercent, stocks, context);
            equal(result.bondsPercent, 100 - stocks, context);
            equal(result.limitAdjustment, stocks - raw, context);
          }
        }
      }
    }
  }
  equal(cases, 3264);
});

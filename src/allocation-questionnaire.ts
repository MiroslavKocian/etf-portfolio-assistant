// This file lists the demo questions and applies their stock percentage changes.

// Reuse the year ranges to get the starting split or short-term reserve.
import { calculateAllocationForHorizon } from "./allocation.ts";

// The fixed-date choice uses a different deduction at each time range.
const fixedDate = "fixed-date";

// Each answer changes stocks by the stated number of percentage points.
// Give AI a reason for the rule while keeping the exact label on the page.
export const allocationQuestions = [
  {
    id: "goal",
    title: "Investment goal",
    question: "What am I investing for?",
    options: [
      {
        value: fixedDate,
        reason: "A fixed deadline can leave little time to recover a loss.",
        label: "I’ll need this amount for a one-time expense on a fixed date.",
        stockPoints: fixedDate,
      },
      {
        value: "gradual-withdrawals",
        reason: "Withdrawals during a downturn can lock in losses.",
        label: "I’ll withdraw money gradually, for example in retirement.",
        stockPoints: -10,
      },
      {
        value: "growth",
        reason: "Flexible timing can allow more time for recovery.",
        label: "I’m investing for long-term growth without a fixed date.",
        stockPoints: 10,
      },
    ],
  },
  {
    id: "experience",
    title: "Investment experience",
    question: "What investing experience do I have?",
    options: [
      {
        value: "new",
        reason: "The demo takes a smaller first step into stock market risk.",
        label: "I’m new to investing in stocks.",
        stockPoints: -5,
      },
      {
        value: "no-downturn",
        reason:
          "Stock investing without a major downturn is the baseline here, so the stock share stays unchanged.",
        label: "I’ve invested in stocks but haven’t seen a major downturn.",
        stockPoints: 0,
      },
      {
        value: "through-downturn",
        reason: "Staying invested can avoid locking in losses.",
        label: "I’ve stayed invested through a major downturn.",
        stockPoints: 5,
      },
    ],
  },
  {
    id: "risk",
    title: "Risk tolerance",
    question: "What would I do if my investment fell?",
    example:
      "If my portfolio dropped from €10,000 to €7,000 in one year and I didn’t need to withdraw that year, what would I do?",
    options: [
      {
        value: "sell",
        reason: "Selling after a drop can lock in losses.",
        label: "I’d sell some or all of my investments.",
        stockPoints: -20,
      },
      {
        value: "hold",
        reason:
          "Sticking to the plan means holding through the drop, so the demo makes no further cut for selling risk.",
        label: "I’d keep my investments and stick to my plan.",
        stockPoints: 0,
      },
      {
        value: "unsure",
        label: "I’m unsure how I’d react.",
        reason: "A smaller stock share can make a downturn easier to tolerate.",
        stockPoints: -10,
      },
    ],
  },
] as const;

// Each limit stops just before the stated year.
const fixedDateAdjustments = [
  { untilYearsExcluded: 7, stockPoints: -20 },
  { untilYearsExcluded: 15, stockPoints: -15 },
  { untilYearsExcluded: 20, stockPoints: -10 },
] as const;

// Each answer is stored by its question name. A question may have no answer yet.
export function calculateQuestionnaireAllocation(
  yearsUntilNeeded: number,
  answers: Readonly<Record<string, string | undefined>>,
) {
  // Validate the years and find the starting result before applying any answers.
  const startingResult = calculateAllocationForHorizon(yearsUntilNeeded);
  // Fixed-date spending through year three takes priority over all adjustments.
  if (answers.goal === fixedDate && yearsUntilNeeded < 4) {
    return { kind: "short-term-savings" } as const;
  }
  if (startingResult.kind === "short-term-reserve") return startingResult;

  // `find` takes the first match. From 20 years onward, use -5 points.
  const fixedDatePoints =
    fixedDateAdjustments.find((band) =>
      yearsUntilNeeded < band.untilYearsExcluded
    )?.stockPoints ?? -5;
  const adjustments = allocationQuestions.map((question) => {
    const option = question.options.find((item) =>
      item.value === answers[question.id]
    );
    // `?.` allows a missing answer, and `?? 0` gives it zero points.
    const points = option?.stockPoints ?? 0;
    return {
      id: question.id,
      title: question.title,
      points: points === fixedDate ? fixedDatePoints : points,
    };
  });

  // `reduce` adds each answer's points to the starting stock percentage.
  const startingStocksPercent = startingResult.stocksPercent;
  const adjustedStocks = adjustments.reduce(
    (stocks, adjustment) => stocks + adjustment.points,
    startingStocksPercent,
  );
  // Keep the result between 0 and 100. Bonds make up the rest.
  const stocksPercent = Math.min(100, Math.max(0, adjustedStocks));
  return {
    kind: "allocation" as const,
    startingStocksPercent,
    adjustments,
    limitAdjustment: stocksPercent - adjustedStocks,
    stocksPercent,
    bondsPercent: 100 - stocksPercent,
  };
}

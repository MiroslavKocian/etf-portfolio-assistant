// `export type` lets other files use this description of an allocation answer.
// `|` lists two possible answers: a short-term reserve or a stock and bond split.
// `readonly` makes TypeScript flag attempts to change a field in the answer.
export type AllocationResult =
  // A short-term reserve has no stock or bond percentages.
  | { readonly kind: "short-term-reserve" }
  | {
    // This `kind` value marks the result that includes both percentages.
    readonly kind: "allocation";
    // Share assigned to stocks, out of 100.
    readonly stocksPercent: number;
    // Share assigned to bonds, out of 100.
    readonly bondsPercent: number;
  };

// The calculation and the slider both stop at 50 years.
export const maximumHorizonYears = 50;

// Share the slider wording with the explanation so 50 means no withdrawal.
export function describeHorizon(years: number) {
  if (years === maximumHorizonYears) return "I would never need this money";
  // Use the singular for exactly one year.
  return `${years} ${years === 1 ? "year" : "years"}`;
}

// Both bounds include the stated number of completed whole years.
// The first row covers 2 or 3 completed years. A value of 3.99 counts as 3.
// `[...]` lists the rows. `const` keeps this name tied to that list.
const allocationBands = [
  { fromYearsIncluded: 2, untilYearsIncluded: 3, stocksPercent: 15 },
  { fromYearsIncluded: 4, untilYearsIncluded: 6, stocksPercent: 30 },
  { fromYearsIncluded: 7, untilYearsIncluded: 9, stocksPercent: 50 },
  { fromYearsIncluded: 10, untilYearsIncluded: 14, stocksPercent: 60 },
  { fromYearsIncluded: 15, untilYearsIncluded: 19, stocksPercent: 80 },
  { fromYearsIncluded: 20, untilYearsIncluded: 24, stocksPercent: 90 },
  {
    fromYearsIncluded: 25,
    untilYearsIncluded: maximumHorizonYears,
    stocksPercent: 100,
  },
] as const; // TypeScript reports attempts to change the list or its rows.

// `export function` lets other files ask for an allocation.
// `: AllocationResult` tells TypeScript to check that the answer fits either case.
export function calculateAllocationForHorizon(
  // `: number` expects a number of years. Fractions of a year are allowed.
  yearsUntilNeeded: number,
): AllocationResult {
  // Accept years from zero through the maximum, including both ends.
  // `!Number.isFinite(...)` catches infinity and values that are not numbers.
  // `||` means any of these checks is enough to reject the input.
  if (
    !Number.isFinite(yearsUntilNeeded) || yearsUntilNeeded < 0 ||
    yearsUntilNeeded > maximumHorizonYears
  ) {
    // `throw` stops the calculation and reports that the input is out of range.
    throw new RangeError(
      `Investment horizon must be a number from 0 to ${maximumHorizonYears} years.`,
    );
  }

  // `Math.floor` rounds down to the number of completed whole years.
  const completedYears = Math.floor(yearsUntilNeeded);

  // `for...of` checks the rows one at a time until a range matches.
  for (const band of allocationBands) {
    // `>=` and `<=` include both ends. `&&` requires both checks to pass.
    if (
      completedYears >= band.fromYearsIncluded &&
      completedYears <= band.untilYearsIncluded
    ) {
      // `return` ends the search as soon as the years fit a range.
      return {
        kind: "allocation",
        stocksPercent: band.stocksPercent,
        // Assign the rest to bonds so the two percentages add up to 100.
        bondsPercent: 100 - band.stocksPercent,
      };
    }
  }

  // Below two years, no row matches and the money goes into a reserve.
  return { kind: "short-term-reserve" };
}

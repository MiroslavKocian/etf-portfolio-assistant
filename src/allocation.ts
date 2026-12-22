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

// A row covers years from `fromYearsIncluded` up to `untilYearsExcluded`.
// The first row covers every value from 2 years up to, but excluding, 4 years.
// `[...]` lists the rows. `const` keeps this name tied to that list.
const allocationBands = [
  { fromYearsIncluded: 2, untilYearsExcluded: 4, stocksPercent: 15 },
  { fromYearsIncluded: 4, untilYearsExcluded: 7, stocksPercent: 30 },
  { fromYearsIncluded: 7, untilYearsExcluded: 10, stocksPercent: 50 },
  { fromYearsIncluded: 10, untilYearsExcluded: 15, stocksPercent: 60 },
  { fromYearsIncluded: 15, untilYearsExcluded: 20, stocksPercent: 80 },
  { fromYearsIncluded: 20, untilYearsExcluded: 25, stocksPercent: 90 },
  // `Infinity` lets this row cover every allowed value from 25 through 100.
  { fromYearsIncluded: 25, untilYearsExcluded: Infinity, stocksPercent: 100 },
] as const; // TypeScript reports attempts to change the list or its rows.

// `export function` lets other files ask for an allocation.
// `: AllocationResult` tells TypeScript to check that the answer fits either case.
export function calculateAllocationForHorizon(
  // `: number` expects a number of years. Fractions of a year are allowed.
  yearsUntilNeeded: number,
): AllocationResult {
  // Accept years from 0 through 100, including 0 and 100.
  // `!Number.isFinite(...)` catches infinity and values that are not numbers.
  // `||` means any of these checks is enough to reject the input.
  if (
    !Number.isFinite(yearsUntilNeeded) || yearsUntilNeeded < 0 ||
    yearsUntilNeeded > 100
  ) {
    // `throw` stops the calculation and reports that the input is out of range.
    throw new RangeError(
      "Investment horizon must be a number from 0 to 100 years.",
    );
  }

  // `for...of` checks the rows one at a time until a range matches.
  for (const band of allocationBands) {
    // `&&` means the input must meet both the lower and upper limits.
    if (
      yearsUntilNeeded >= band.fromYearsIncluded &&
      yearsUntilNeeded < band.untilYearsExcluded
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

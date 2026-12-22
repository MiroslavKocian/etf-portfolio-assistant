// `export type` lets other files use the rules below to check a result.
// `|` means the result can be either of the two kinds listed below.
// `readonly` tells TypeScript to report attempts to change a result field.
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

// Each row gives the stock percentage starting at the stated number of years.
// `[...]` lists the rows. `const` keeps this name tied to that list.
const allocationBands = [
  { minimumYears: 2, stocksPercent: 15 },
  { minimumYears: 4, stocksPercent: 30 },
  { minimumYears: 7, stocksPercent: 50 },
  { minimumYears: 10, stocksPercent: 60 },
  { minimumYears: 15, stocksPercent: 80 },
  { minimumYears: 20, stocksPercent: 90 },
  { minimumYears: 25, stocksPercent: 100 },
] as const; // TypeScript reports attempts to change the list or its rows.

// `export function` lets other files ask for an allocation.
// `: AllocationResult` tells TypeScript to check the answer against those rules.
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

  // `let` lets us replace the best match as we check more rows.
  // `(typeof allocationBands)[number]` means a row from the list above.
  // `undefined` means we have not found a match yet.
  let bestBand: (typeof allocationBands)[number] | undefined;
  // `for...of` checks each row in the list once.
  for (const band of allocationBands) {
    if (
      // `>=` includes the exact starting year. `&&` requires both checks to pass.
      yearsUntilNeeded >= band.minimumYears &&
      // Take the first match or one that starts at a later year.
      // With no match yet, `||` skips the comparison with the previous match.
      (!bestBand || band.minimumYears > bestBand.minimumYears)
    ) {
      // Keep the matching row with the latest starting year so far.
      bestBand = band;
    }
  }

  // Below two years, no row matches and the money goes into a reserve.
  if (!bestBand) {
    return { kind: "short-term-reserve" };
  }

  // A matching row gives a stock and bond split.
  return {
    kind: "allocation",
    // Use the stock percentage from the matching row.
    stocksPercent: bestBand.stocksPercent,
    // Assign the rest to bonds so the two percentages add up to 100.
    bondsPercent: 100 - bestBand.stocksPercent,
  };
}

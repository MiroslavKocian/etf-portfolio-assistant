// `export type` shares the result's shape with other files for type checking.
// `|` means either shape is allowed. `kind` tells callers which one they got.
// `readonly` tells TypeScript to reject changes to these properties.
export type AllocationResult =
  // A short-term reserve has no stock or bond percentages.
  | { readonly kind: "short-term-reserve" }
  | {
    // This label identifies a result that includes percentages.
    readonly kind: "allocation";
    // Share assigned to stocks, out of 100.
    readonly stocksPercent: number;
    // Share assigned to bonds, out of 100.
    readonly bondsPercent: number;
  };

// Each band gives the stock percentage starting at its minimum number of years.
// The `[...]` holds a list of objects. `const` keeps the name tied to that list.
const allocationBands = [
  { minimumYears: 2, stocksPercent: 15 },
  { minimumYears: 4, stocksPercent: 30 },
  { minimumYears: 7, stocksPercent: 50 },
  { minimumYears: 10, stocksPercent: 60 },
  { minimumYears: 15, stocksPercent: 80 },
  { minimumYears: 20, stocksPercent: 90 },
  { minimumYears: 25, stocksPercent: 100 },
] as const; // TypeScript treats the table and its entries as read-only.

// `export function` lets other files call this function. The `: AllocationResult`
// after the input list declares the type of the returned value.
export function calculateAllocationForHorizon(
  // `: number` means the input is numeric. Fractional years are allowed.
  yearsUntilNeeded: number,
): AllocationResult {
  // Accept only finite numbers from 0 through 100, including both endpoints.
  // `!` reverses the finite-number check. `||` means any one check can be true.
  if (
    !Number.isFinite(yearsUntilNeeded) || yearsUntilNeeded < 0 ||
    yearsUntilNeeded > 100
  ) {
    // `throw` stops the call. `RangeError` is the kind of error the caller sees.
    throw new RangeError(
      "Investment horizon must be a number from 0 to 100 years.",
    );
  }

  // `let` allows us to update the best match as we check more rows.
  // `(typeof allocationBands)[number]` means the type of one table entry.
  // `undefined` means no entry has been selected yet.
  let bestBand: (typeof allocationBands)[number] | undefined;
  // `for...of` reads one row at a time, so we can compare every candidate.
  for (const band of allocationBands) {
    if (
      // `>=` includes the minimum. `&&` requires both conditions to pass.
      yearsUntilNeeded >= band.minimumYears &&
      // Use this band if it is the first match or has a higher minimum.
      // When `!bestBand` is true, `||` skips the comparison on the right.
      (!bestBand || band.minimumYears > bestBand.minimumYears)
    ) {
      // Remember the highest qualifying band seen so far.
      bestBand = band;
    }
  }

  // With valid input, no band qualifies below the lowest threshold of 2 years.
  if (!bestBand) {
    return { kind: "short-term-reserve" };
  }

  // A matching band produces a stock and bond split.
  return {
    kind: "allocation",
    // Use the stock percentage from the selected band.
    stocksPercent: bestBand.stocksPercent,
    // Assign the rest to bonds so the two percentages add up to 100.
    bondsPercent: 100 - bestBand.stocksPercent,
  };
}

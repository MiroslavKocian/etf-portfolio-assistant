export type AllocationResult =
  | { readonly kind: "short-term-reserve" }
  | {
    readonly kind: "allocation";
    readonly stocksPercent: number;
    readonly bondsPercent: number;
  };

const allocationBands = [
  { minimumYears: 2, stocksPercent: 15 },
  { minimumYears: 4, stocksPercent: 30 },
  { minimumYears: 7, stocksPercent: 50 },
  { minimumYears: 10, stocksPercent: 60 },
  { minimumYears: 15, stocksPercent: 80 },
  { minimumYears: 20, stocksPercent: 90 },
  { minimumYears: 25, stocksPercent: 100 },
] as const;

export function calculateAllocationForHorizon(
  yearsUntilNeeded: number,
): AllocationResult {
  if (
    !Number.isFinite(yearsUntilNeeded) || yearsUntilNeeded < 0 ||
    yearsUntilNeeded > 100
  ) {
    throw new RangeError(
      "Investment horizon must be a number from 0 to 100 years.",
    );
  }

  let bestBand: (typeof allocationBands)[number] | undefined;
  for (const band of allocationBands) {
    if (
      yearsUntilNeeded >= band.minimumYears &&
      (!bestBand || band.minimumYears > bestBand.minimumYears)
    ) {
      bestBand = band;
    }
  }

  if (!bestBand) {
    return { kind: "short-term-reserve" };
  }

  return {
    kind: "allocation",
    stocksPercent: bestBand.stocksPercent,
    bondsPercent: 100 - bestBand.stocksPercent,
  };
}

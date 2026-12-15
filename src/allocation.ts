export type AllocationResult =
  | { readonly kind: "short-term-reserve" }
  | {
    readonly kind: "allocation";
    readonly stocksPercent: number;
    readonly bondsPercent: number;
  };

const allocationBands = [
  { minimumYears: 25, stocksPercent: 100 },
  { minimumYears: 20, stocksPercent: 90 },
  { minimumYears: 15, stocksPercent: 80 },
  { minimumYears: 10, stocksPercent: 60 },
  { minimumYears: 7, stocksPercent: 50 },
  { minimumYears: 4, stocksPercent: 30 },
  { minimumYears: 2, stocksPercent: 15 },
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

  const band = allocationBands.find(({ minimumYears }) =>
    yearsUntilNeeded >= minimumYears
  );
  if (!band) {
    return { kind: "short-term-reserve" };
  }

  return {
    kind: "allocation",
    stocksPercent: band.stocksPercent,
    bondsPercent: 100 - band.stocksPercent,
  };
}

import { deepStrictEqual, equal, throws } from "node:assert/strict";
import { calculateAllocationForHorizon } from "./allocation.ts";

for (const years of [0, 0.5, 1, 1.99]) {
  Deno.test(`${years}-year horizon returns the short-term reserve`, () => {
    deepStrictEqual(calculateAllocationForHorizon(years), {
      kind: "short-term-reserve",
    });
  });
}

const allocationCases = [
  { years: [2, 3, 3.99], stocks: 15, bonds: 85 },
  { years: [4, 6, 6.99], stocks: 30, bonds: 70 },
  { years: [7, 9, 9.99], stocks: 50, bonds: 50 },
  { years: [10, 14, 14.99], stocks: 60, bonds: 40 },
  { years: [15, 19, 19.99], stocks: 80, bonds: 20 },
  { years: [20, 24, 24.99], stocks: 90, bonds: 10 },
  { years: [25, 50, 50.5, 99.99, 100], stocks: 100, bonds: 0 },
];

for (const { years, stocks, bonds } of allocationCases) {
  const allocation = `${stocks}% stocks and ${bonds}% bonds`;
  for (const horizon of years) {
    Deno.test(`${horizon}-year horizon returns ${allocation}`, () => {
      deepStrictEqual(calculateAllocationForHorizon(horizon), {
        kind: "allocation",
        stocksPercent: stocks,
        bondsPercent: bonds,
      });
    });
  }
}

Deno.test("accepts every whole-year horizon from zero to one hundred", () => {
  for (let years = 0; years <= 100; years++) {
    const result = calculateAllocationForHorizon(years);
    if (result.kind === "allocation") {
      equal(result.stocksPercent + result.bondsPercent, 100);
    } else {
      equal(years < 2, true);
    }
  }
});

Deno.test("rejects negative values and values above one hundred", () => {
  for (const years of [-1, -0.01, 100.01, 101]) {
    throws(() => calculateAllocationForHorizon(years), RangeError);
  }
});

Deno.test("rejects NaN and infinite horizons", () => {
  for (const years of [NaN, Infinity, -Infinity]) {
    throws(() => calculateAllocationForHorizon(years), RangeError);
  }
});

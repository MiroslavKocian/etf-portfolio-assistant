// Deno loads these checks from Node.js through `node:assert/strict`.
// `deepStrictEqual` checks every field in the answer and catches extra fields.
// `equal` compares two values, such as the percentage total and 100.
// `throws` runs the calculation and checks that it stops with `RangeError`.
import { deepStrictEqual, equal, throws } from "node:assert/strict";
// `./` means `allocation.ts` is in the same folder as this test file.
import { calculateAllocationForHorizon } from "./allocation.ts";

// `for...of` sets up one test for each time below the two-year cutoff.
for (const yearsUntilNeeded of [0, 0.5, 1, 1.99]) {
  // `Deno.test` takes a test name and the steps to run with `deno test`.
  // Within backticks, `${yearsUntilNeeded}` puts the number in the test name.
  // `() => { ... }` gives Deno the steps to run for this test.
  Deno.test(`${yearsUntilNeeded}-year horizon returns the short-term reserve`, () => {
    // A reserve answer has only the `kind` field, with no stock or bond split.
    deepStrictEqual(calculateAllocationForHorizon(yearsUntilNeeded), {
      kind: "short-term-reserve",
    });
  });
}

// Each row lists inputs and the stock and bond split expected for all of them.
const allocationCases = [
  { horizons: [2, 3, 3.99], stocksPercent: 15, bondsPercent: 85 },
  { horizons: [4, 6, 6.99], stocksPercent: 30, bondsPercent: 70 },
  { horizons: [7, 9, 9.99], stocksPercent: 50, bondsPercent: 50 },
  { horizons: [10, 14, 14.99], stocksPercent: 60, bondsPercent: 40 },
  { horizons: [15, 19, 19.99], stocksPercent: 80, bondsPercent: 20 },
  { horizons: [20, 24, 24.99], stocksPercent: 90, bondsPercent: 10 },
  { horizons: [25, 50, 50.5, 99.99, 100], stocksPercent: 100, bondsPercent: 0 },
];

// The braces give each value from the row its own name for use in the test.
for (const { horizons, stocksPercent, bondsPercent } of allocationCases) {
  // Put the expected split in the test name.
  const expectedSplitLabel =
    `${stocksPercent}% stocks and ${bondsPercent}% bonds`;
  // Give each number of years in this row its own test.
  for (const yearsUntilNeeded of horizons) {
    Deno.test(`${yearsUntilNeeded}-year horizon returns ${expectedSplitLabel}`, () => {
      // Check the allocation label and both percentages for this input.
      deepStrictEqual(calculateAllocationForHorizon(yearsUntilNeeded), {
        kind: "allocation",
        // A name by itself uses the value with that name from the row above.
        stocksPercent,
        bondsPercent,
      });
    });
  }
}

// Check the result kind and allocation total for every allowed whole year.
Deno.test("returns the right result kind and total for every whole year", () => {
  // Start at zero, continue through 100, and add one with `++` after each pass.
  for (let yearsUntilNeeded = 0; yearsUntilNeeded <= 100; yearsUntilNeeded++) {
    const result = calculateAllocationForHorizon(yearsUntilNeeded);
    // `===` checks for the exact label. Only years below two should say reserve.
    equal(result.kind === "short-term-reserve", yearsUntilNeeded < 2);

    if (result.kind === "allocation") {
      // Every stock and bond split must add up to 100 percent.
      equal(result.stocksPercent + result.bondsPercent, 100);
    }
  }
});

Deno.test("rejects negative values and values above one hundred", () => {
  // Try whole and fractional values beyond both ends of the valid range.
  for (const yearsUntilNeeded of [-1, -0.01, 100.01, 101]) {
    // `() =>` lets `throws` run the calculation and check for `RangeError`.
    throws(() => calculateAllocationForHorizon(yearsUntilNeeded), RangeError);
  }
});

Deno.test("rejects NaN and infinite horizons", () => {
  // `NaN` means "Not a Number". Try both positive and negative infinity too.
  for (const yearsUntilNeeded of [NaN, Infinity, -Infinity]) {
    // These values should raise the same RangeError as out-of-range numbers.
    throws(() => calculateAllocationForHorizon(yearsUntilNeeded), RangeError);
  }
});

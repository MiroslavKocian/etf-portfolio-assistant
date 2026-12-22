// The names in braces bring in three Node.js checks that also work in Deno.
// These checks compare whole results, compare single values, or check errors.
import { deepStrictEqual, equal, throws } from "node:assert/strict";
// `./` looks in this folder for the allocation calculation we want to test.
import { calculateAllocationForHorizon } from "./allocation.ts";

// `for...of` runs the following steps once for each number in the list.
// These inputs include zero, fractional years, and a value just below two.
for (const yearsUntilNeeded of [0, 0.5, 1, 1.99]) {
  // `Deno.test` names a check that runs when you enter `deno test`.
  // Within backticks, `${...}` inserts a value into the name.
  // `() => { ... }` gives Deno the steps to run for that check.
  Deno.test(`${yearsUntilNeeded}-year horizon returns the short-term reserve`, () => {
    // Check that the entire result is the reserve label by itself.
    deepStrictEqual(calculateAllocationForHorizon(yearsUntilNeeded), {
      kind: "short-term-reserve",
    });
  });
}

// Each row lists time periods that should give the same stock and bond split.
const allocationCases = [
  { horizons: [2, 3, 3.99], stocksPercent: 15, bondsPercent: 85 },
  { horizons: [4, 6, 6.99], stocksPercent: 30, bondsPercent: 70 },
  { horizons: [7, 9, 9.99], stocksPercent: 50, bondsPercent: 50 },
  { horizons: [10, 14, 14.99], stocksPercent: 60, bondsPercent: 40 },
  { horizons: [15, 19, 19.99], stocksPercent: 80, bondsPercent: 20 },
  { horizons: [20, 24, 24.99], stocksPercent: 90, bondsPercent: 10 },
  { horizons: [25, 50, 50.5, 99.99, 100], stocksPercent: 100, bondsPercent: 0 },
];

// The braces let us use each named value from the row on its own.
for (const { horizons, stocksPercent, bondsPercent } of allocationCases) {
  // Put the expected split in the test name.
  const expectedSplitLabel =
    `${stocksPercent}% stocks and ${bondsPercent}% bonds`;
  // Give each number of years in this row its own test.
  for (const yearsUntilNeeded of horizons) {
    Deno.test(`${yearsUntilNeeded}-year horizon returns ${expectedSplitLabel}`, () => {
      // Compare the full result, including its label and both percentages.
      deepStrictEqual(calculateAllocationForHorizon(yearsUntilNeeded), {
        kind: "allocation",
        // Each percentage name here uses the value taken from the row above.
        stocksPercent,
        bondsPercent,
      });
    });
  }
}

// Check the full range of whole years as well as the specific cases above.
Deno.test("accepts every whole-year horizon from zero to one hundred", () => {
  // Start at zero, continue through 100, and add one with `++` after each pass.
  for (let yearsUntilNeeded = 0; yearsUntilNeeded <= 100; yearsUntilNeeded++) {
    // Every whole year in this range should give an answer without an error.
    const result = calculateAllocationForHorizon(yearsUntilNeeded);
    // `===` checks whether the result says it contains an allocation.
    if (result.kind === "allocation") {
      // Every stock and bond split must add up to 100 percent.
      equal(result.stocksPercent + result.bondsPercent, 100);
    } else {
      // A reserve result is only valid below two years.
      equal(yearsUntilNeeded < 2, true);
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

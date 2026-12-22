// An `import` with names in braces brings in specific exports.
// Deno supports this Node.js module for comparing results and checking errors.
import { deepStrictEqual, equal, throws } from "node:assert/strict";
// `./` means the same folder. Import the function from the neighboring file.
import { calculateAllocationForHorizon } from "./allocation.ts";

// `for...of` takes one input from the list at a time.
// These inputs include zero, fractional years, and a value just below two.
for (const yearsUntilNeeded of [0, 0.5, 1, 1.99]) {
  // Deno runs this TypeScript project and provides the Deno.test function.
  // The function registers a named test that runs when you enter `deno test`.
  // Backticks create a string that inserts each value inside `${...}`.
  // `() => { ... }` defines a function with no inputs for Deno to run later.
  Deno.test(`${yearsUntilNeeded}-year horizon returns the short-term reserve`, () => {
    // Compare the entire result with the reserve marker.
    deepStrictEqual(calculateAllocationForHorizon(yearsUntilNeeded), {
      kind: "short-term-reserve",
    });
  });
}

// Each row groups horizons that should return the same stock and bond split.
const allocationCases = [
  { horizons: [2, 3, 3.99], stocksPercent: 15, bondsPercent: 85 },
  { horizons: [4, 6, 6.99], stocksPercent: 30, bondsPercent: 70 },
  { horizons: [7, 9, 9.99], stocksPercent: 50, bondsPercent: 50 },
  { horizons: [10, 14, 14.99], stocksPercent: 60, bondsPercent: 40 },
  { horizons: [15, 19, 19.99], stocksPercent: 80, bondsPercent: 20 },
  { horizons: [20, 24, 24.99], stocksPercent: 90, bondsPercent: 10 },
  { horizons: [25, 50, 50.5, 99.99, 100], stocksPercent: 100, bondsPercent: 0 },
];

// The braces pull named properties from each row into matching variable names.
for (const { horizons, stocksPercent, bondsPercent } of allocationCases) {
  // Put the expected split in the test name.
  const expectedSplitLabel =
    `${stocksPercent}% stocks and ${bondsPercent}% bonds`;
  // Register a separate test for each horizon in this row.
  for (const yearsUntilNeeded of horizons) {
    Deno.test(`${yearsUntilNeeded}-year horizon returns ${expectedSplitLabel}`, () => {
      // Compare the full result, including its label and both percentages.
      deepStrictEqual(calculateAllocationForHorizon(yearsUntilNeeded), {
        kind: "allocation",
        // A bare property name uses the value of the variable with that name.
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
    // A thrown error here would fail the test for an otherwise valid input.
    const result = calculateAllocationForHorizon(yearsUntilNeeded);
    // `===` checks for an exact match without converting either value.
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
    // `() =>` lets `throws` run the call and check which error it raises.
    throws(() => calculateAllocationForHorizon(yearsUntilNeeded), RangeError);
  }
});

Deno.test("rejects NaN and infinite horizons", () => {
  // `NaN` means "Not a Number". `Infinity` can be positive or negative.
  for (const yearsUntilNeeded of [NaN, Infinity, -Infinity]) {
    // These values should raise the same RangeError as out-of-range numbers.
    throws(() => calculateAllocationForHorizon(yearsUntilNeeded), RangeError);
  }
});

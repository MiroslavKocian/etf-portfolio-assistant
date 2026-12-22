// These tests move the slider in Chrome and check what the page displays.

// `test` runs each check in a browser tab. `expect` checks what the tab shows.
import { expect, test } from "@playwright/test";
// Use the calculation covered by the unit tests to find the expected split.
import { calculateAllocationForHorizon } from "../src/allocation.ts";

// Find the slider by the question that labels it for the user.
const sliderLabel = "How many years until you first need this money?";

// `{ page }` gives the test the browser tab supplied by Playwright.
test("shows the correct text and bar at every whole-year value", async ({ page }) => {
  // `await` waits for the page to open before we look for the slider.
  await page.goto("/");
  const slider = page.getByRole("slider", { name: sliderLabel });
  const bar = page.locator(".allocation-bar");
  const stocks = bar.locator(".allocation-stocks");
  const bonds = bar.locator(".allocation-bonds");

  // Start at zero and use the keyboard to move one year at a time through 100.
  for (let years = 0; years <= 100; years++) {
    const result = calculateAllocationForHorizon(years);
    // Inside backticks, `${...}` inserts each percentage into the expected text.
    const expectedText = result.kind === "short-term-reserve"
      ? "Short-term reserve"
      : `${result.stocksPercent}% stocks, ${result.bondsPercent}% bonds`;

    // Check both the slider's value and the answer a visitor can see.
    await expect(slider).toHaveValue(String(years));
    await expect(page.locator("output")).toHaveText(
      `${years} ${years === 1 ? "year" : "years"}`,
    );
    await expect(page.getByText(expectedText, { exact: true })).toBeVisible();

    if (result.kind === "short-term-reserve") {
      // The reserve has no stock or bond split to show.
      await expect(bar).toHaveCount(0);
    } else {
      await expect(bar).toBeVisible();
      // `evaluate` measures the width Chrome drew, including a zero-width part.
      const barWidth = await bar.evaluate((element) =>
        element.getBoundingClientRect().width
      );
      const stocksWidth = await stocks.evaluate((element) =>
        element.getBoundingClientRect().width
      );
      const bondsWidth = await bonds.evaluate((element) =>
        element.getBoundingClientRect().width
      );
      // Compare to one decimal place because Chrome can draw part of a pixel.
      expect(stocksWidth, `Stock width at ${years} years`).toBeCloseTo(
        barWidth * result.stocksPercent / 100,
        1,
      );
      expect(bondsWidth, `Bond width at ${years} years`).toBeCloseTo(
        barWidth * result.bondsPercent / 100,
        1,
      );
    }

    if (years < 100) {
      await slider.press("ArrowRight");
    }
  }
});

test("keeps slider input within zero to one hundred whole years", async ({ page }) => {
  await page.goto("/");
  const slider = page.getByRole("slider", { name: sliderLabel });

  // The browser uses min, max, and step to limit what visitors can select.
  await expect(slider).toHaveAttribute("min", "0");
  await expect(slider).toHaveAttribute("max", "100");
  await expect(slider).toHaveAttribute("step", "1");

  // Home and End go to the ends. Further arrow presses stay at those values.
  await slider.press("Home");
  await slider.press("ArrowLeft");
  await expect(slider).toHaveValue("0");
  await slider.press("End");
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("100");
});

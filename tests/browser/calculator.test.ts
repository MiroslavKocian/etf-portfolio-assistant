// Check the checklist, slider, questionnaire, and displayed results in Chrome.

// `test` runs each check in a browser tab. `expect` checks what the tab shows.
// `type Page` describes the browser tab we pass to the checklist helper.
import { expect, type Page, test } from "@playwright/test";
// Use the calculation covered by the unit tests to find the expected split.
import { calculateAllocationForHorizon } from "../../src/allocation.ts";

// Find the slider by the question that labels it for the user.
const sliderLabel = "How many years until I first need this money?";
const continueLabel = "I’ve read the checklist. Show me the calculator.";

// `beforeEach` opens a fresh copy of the page before every test.
test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

// Open the calculator through the checklist, the same way a visitor does.
async function openCalculator(page: Page) {
  const checkboxes = page.getByRole("checkbox");
  await expect(checkboxes).toHaveCount(6);
  for (const checkbox of await checkboxes.all()) {
    await checkbox.check();
  }
  await page.getByRole("button", { name: continueLabel }).click();
}

test("explains the current result only on request", async ({ page }) => {
  await openCalculator(page);
  const explain = page.getByRole("button", { name: "Explain my result" });
  const sample = page.getByText("Sample explanation.");

  // Start at zero years and ask why the model shows savings.
  await expect(sample).toBeHidden();
  await explain.click();
  await expect(page.getByText(/I may need this money soon/)).toBeVisible();

  // Moving to ten years clears the old explanation.
  const slider = page.getByRole("slider");
  for (let year = 1; year <= 10; year++) await slider.press("ArrowRight");
  await expect(sample).toBeHidden();
  await explain.click();
  await expect(page.getByText(/puts 60% in stocks and 40% in bonds/))
    .toBeVisible();

  // A fixed date reduces the stock share by 15 points at ten years.
  await page.locator("#goal").selectOption("fixed-date");
  await expect(sample).toBeHidden();
  await explain.click();
  await expect(page.getByText(/puts 45% in stocks and 55% in bonds/))
    .toBeVisible();
});

test("opens the calculator only after every item is checked and I continue", async ({ page }) => {
  const checkboxes = page.getByRole("checkbox");
  const continueButton = page.getByRole("button", { name: continueLabel });
  const slider = page.getByRole("slider", { name: sliderLabel });

  await expect(checkboxes).toHaveCount(6);
  await expect(continueButton).toHaveCount(0);
  await expect(slider).toHaveCount(0);

  // The final checkmark reveals the button, and the calculator still waits.
  for (const checkbox of await checkboxes.all()) {
    await checkbox.check();
  }
  await expect(continueButton).toBeVisible();
  await expect(slider).toHaveCount(0);

  // Each item is required. Uncheck and restore each one in turn.
  for (const checkbox of await checkboxes.all()) {
    await checkbox.uncheck();
    await expect(continueButton).toHaveCount(0);
    await checkbox.check();
    await expect(continueButton).toBeVisible();
  }

  await continueButton.click();
  await expect(slider).toBeFocused();
  // The checklist stays on the page after the calculator opens.
  await expect(checkboxes).toHaveCount(6);
  for (const checkbox of await checkboxes.all()) {
    await expect(checkbox).toBeVisible();
    await expect(checkbox).toBeChecked();
  }

  // Unchecking an item closes the calculator and requires a new confirmation.
  await checkboxes.first().uncheck();
  await expect(slider).toHaveCount(0);
  await expect(continueButton).toHaveCount(0);
  await checkboxes.first().check();
  await expect(slider).toHaveCount(0);
  await continueButton.click();
  await expect(slider).toBeVisible();
});

// `{ page }` gives the test the browser tab supplied by Playwright.
test("shows the correct text and bar at every whole-year value", async ({ page }) => {
  // `await` waits for the checklist to finish before we use the slider.
  await openCalculator(page);
  const slider = page.getByRole("slider", { name: sliderLabel });
  const bar = page.locator(".allocation-bar");
  const stocks = bar.locator(".allocation-stocks");
  const bonds = bar.locator(".allocation-bonds");

  // Start at zero and use the keyboard to move one year at a time through 50.
  for (let years = 0; years <= 50; years++) {
    const result = calculateAllocationForHorizon(years);
    // Inside backticks, `${...}` inserts each percentage into the expected text.
    const expectedText = result.kind === "short-term-reserve"
      ? "Short-term reserve"
      : `${result.stocksPercent}% stocks, ${result.bondsPercent}% bonds`;

    // Check both the slider's value and the answer a visitor can see.
    await expect(slider).toHaveValue(String(years));
    await expect(page.locator("output")).toHaveText(
      years === 50
        ? "I would never need them"
        : `${years} ${years === 1 ? "year" : "years"}`,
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

    if (years < 50) {
      await slider.press("ArrowRight");
    }
  }
});

test("keeps slider input within zero to fifty whole years", async ({ page }) => {
  await openCalculator(page);
  const slider = page.getByRole("slider", { name: sliderLabel });

  // The browser uses min, max, and step to limit what visitors can select.
  await expect(slider).toHaveAttribute("min", "0");
  await expect(slider).toHaveAttribute("max", "50");
  await expect(slider).toHaveAttribute("step", "1");

  // Home and End go to the ends. Further arrow presses stay at those values.
  await slider.press("Home");
  await slider.press("ArrowLeft");
  await expect(slider).toHaveValue("0");
  await slider.press("End");
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("50");
  await expect(slider).toHaveAttribute(
    "aria-valuetext",
    "I would never need them",
  );
});

test("updates the bar and breakdown when I answer the questionnaire", async ({ page }) => {
  await openCalculator(page);
  const slider = page.getByRole("slider", { name: sliderLabel });
  const goal = page.getByRole("combobox", { name: "What am I investing for?" });
  const experience = page.getByRole("combobox", {
    name: "What investing experience do I have?",
  });
  const risk = page.getByRole("combobox", {
    name: "What would I do if my investment fell?",
  });

  // Select all three answers, then move to year ten using the arrow keys.
  await goal.selectOption("fixed-date");
  await experience.selectOption("new");
  await risk.selectOption("unsure");
  await expect(page.getByText("Short-term savings", { exact: true }))
    .toBeVisible();
  for (let year = 1; year <= 10; year++) await slider.press("ArrowRight");

  const breakdown = page.getByRole("list", {
    name: "Stock percentage breakdown",
  });
  await expect(page.getByText("30% stocks, 70% bonds", { exact: true }))
    .toBeVisible();
  await expect(breakdown.getByRole("listitem")).toHaveText([
    "Starting stocks: 60%",
    "Investment goal: -15 points",
    "Investment experience: -5 points",
    "Risk tolerance: -10 points",
  ]);

  // Clearing an answer removes its deduction while retaining the other answers.
  await risk.selectOption("");
  await expect(page.getByText("40% stocks, 60% bonds", { exact: true }))
    .toBeVisible();
});

// Check the checklist, slider, questionnaire, and displayed results in Chrome.

// `test` runs each check in a browser tab. `expect` checks what the tab shows.
import { expect, test } from "@playwright/test";
import { continueLabel, openCalculator } from "./open-calculator.ts";
// Keep expected percentages independent of the code that draws the bar.
// Each row gives the last included year and the expected stock share.
const startingSplits = [
  [1, null],
  [3, 15],
  [6, 30],
  [9, 50],
  [14, 60],
  [19, 80],
  [24, 90],
  [50, 100],
] as const;

// Find the slider by the question that labels it for the user.
const generated =
  "A fixed deadline leaves less time for a recovery after a market drop.";

const sliderLabel = "How many years until I first need this money?";

// `beforeEach` opens a fresh copy of the page before every test.
test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

test("explains the result @pages", async ({ page }) => {
  // Intercept the published URL too. No build test may reach a real model.
  const endpoint = process.env.VITE_EXPLANATION_URL;
  let requests = 0;
  await page.route("**/api/explain", (route) => {
    requests++;
    if (endpoint && requests === 1) {
      expect(route.request().url()).toBe(endpoint);
      return route.fulfill({ json: { reasons: { horizon: generated } } });
    }
    return route.abort();
  });
  await openCalculator(page);
  const explain = page.getByRole("button", { name: "Explain my result" });
  const sample = page.getByText("Sample explanation.");

  // Start at zero years and ask why the demo shows a reserve.
  await expect(sample).toBeHidden();
  await explain.click();
  if (endpoint) {
    await expect(page.getByText("AI explanation.")).toBeVisible();
    // Simulate an unavailable public Worker on the next click.
    await explain.click();
  }
  await expect(page.getByText(/demo shows a short-term reserve/))
    .toBeVisible();

  await page.locator("#goal").selectOption("fixed-date");
  await explain.click();
  await expect(page.getByText(/demo shows short-term savings/)).toBeVisible();
  await page.locator("#goal").selectOption("");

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
  expect(requests).toBe(endpoint ? 5 : 0);
});

test("clears the four-year explanation when experience or risk changes", async ({ page }) => {
  await openCalculator(page);
  const explain = page.getByRole("button", { name: "Explain my result" });
  const sample = page.getByText("Sample explanation.");

  // At four years, the three answers change stocks by -20, 0, and -10 points.
  const slider = page.getByRole("slider");
  for (let year = 1; year <= 4; year++) await slider.press("ArrowRight");
  await page.locator("#goal").selectOption("fixed-date");
  await page.locator("#experience").selectOption("no-downturn");
  await page.locator("#risk").selectOption("unsure");
  await explain.click();
  await expect(sample).toBeVisible();
  await expect(page.getByText(/starting point of 30% stocks/)).toBeVisible();
  await expect(page.getByText(/puts 0% in stocks and 100% in bonds/))
    .toBeVisible();

  // Compare the explanation with the exact wording of each selected option.
  const answers = page.getByRole("region", { name: "My answers" });
  const labels = await page.locator("select option:checked").allTextContents();
  await expect(answers.getByRole("listitem")).toHaveText(labels);

  // Clearing a zero-point answer must remove its sentence even at the same split.
  await page.locator("#experience").selectOption("");
  await expect(answers).toBeHidden();
  await explain.click();
  await expect(answers.getByRole("listitem")).toHaveText([
    labels[0],
    labels[2],
  ]);

  // A beginner loses five more points. Stocks stay at the lower limit of 0%.
  await page.locator("#experience").selectOption("new");
  await expect(sample).toBeHidden();
  await explain.click();
  await expect(page.getByText(/puts 0% in stocks and 100% in bonds/))
    .toBeVisible();

  // Selling also leaves stocks at 0%. The previous explanation still expires.
  await page.locator("#risk").selectOption("sell");
  await expect(sample).toBeHidden();
  await explain.click();
  await expect(page.getByText(/puts 0% in stocks and 100% in bonds/))
    .toBeVisible();

  // Holding removes the risk deduction, leaving 30 minus 20 minus 5.
  await page.locator("#risk").selectOption("hold");
  await expect(sample).toBeHidden();
  await explain.click();
  await expect(page.getByText(/puts 5% in stocks and 95% in bonds/))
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
    const band = startingSplits.find(([last]) => years <= last);
    if (!band) throw new Error(`Missing expectation at year ${years}`);
    const stockShare = band[1];
    const bondShare = stockShare === null ? 0 : 100 - stockShare;
    // Inside backticks, `${...}` inserts each percentage into the expected text.
    const expectedText = stockShare === null
      ? "Short-term reserve"
      : `${stockShare}% stocks, ${bondShare}% bonds`;

    // Check both the slider's value and the answer a visitor can see.
    await expect(slider).toHaveValue(String(years));
    await expect(page.locator("output")).toHaveText(
      years === 50
        ? "I would never need this money"
        : `${years} ${years === 1 ? "year" : "years"}`,
    );
    await expect(page.getByText(expectedText, { exact: true })).toBeVisible();

    if (stockShare === null) {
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
        barWidth * stockShare / 100,
        1,
      );
      expect(bondsWidth, `Bond width at ${years} years`).toBeCloseTo(
        barWidth * bondShare / 100,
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
    "I would never need this money",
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

test("shows full answers on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await openCalculator(page);
  await page.locator("#goal").selectOption("fixed-date");
  const answer = page.locator(".selected-answer").first();
  await expect(answer).toBeVisible();
  await expect(answer).toHaveText(
    await page.locator("#goal option:checked").innerText(),
  );
  expect(await page.locator("html").evaluate((root) => root.scrollWidth))
    .toBeLessThanOrEqual(320);
});

test("warns before a checklist change resets the slider", async ({ page }) => {
  await openCalculator(page);
  await page.getByRole("slider").press("End");
  await expect(page.getByText(/Changing a check resets/)).toBeVisible();
  const first = page.getByRole("checkbox").first();
  await first.uncheck();
  await first.check();
  await page.getByRole("button", { name: continueLabel }).click();
  await expect(page.getByRole("slider")).toHaveValue("0");
});

test("marks changing allocations for polite announcements", async ({ page }) => {
  await openCalculator(page);
  const output = page.locator('[aria-live="polite"]');
  await expect(output).toContainText("Short-term reserve");
  await page.getByRole("slider").press("End");
  await expect(output).toContainText("100% stocks");
});

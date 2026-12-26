// Intercept the request in Chrome so these checks never use the AI allowance.
import { expect, test } from "@playwright/test";
import { openCalculator } from "./open-calculator.ts";

const generated =
  "A fixed deadline leaves less time for a recovery after a market drop.";

const reasons = {
  horizon: generated,
  goal: "A fixed expense may leave little time for a rebound.",
  bonds: "Interest rates can change the market price of a bond.",
  risk: "A smaller share helps reduce the size of market swings.",
};

test.beforeEach(async ({ page }) => {
  await page.goto("http://127.0.0.1:4175/", { waitUntil: "domcontentloaded" });
});

test("displays generated prose and clears late replies", async ({ page }) => {
  let calls = 0;
  // Hold the last response until the visitor has changed a blank answer.
  const pending = Promise.withResolvers<void>();
  await page.route("**/api/explain", async (route) => {
    calls++;
    if (calls === 1) return route.fulfill({ json: { reasons } });
    if (calls === 2) {
      return route.fulfill({
        json: {
          explanation:
            "My experience with stocks through minor upturns leaves my split unchanged.",
        },
      });
    }
    await pending.promise;
    await route.fulfill({ json: { reasons } });
  });
  await openCalculator(page);
  const slider = page.getByRole("slider");
  for (let year = 1; year <= 4; year++) await slider.press("ArrowRight");
  await page.locator("#goal").selectOption("fixed-date");
  const experience = page.locator("#experience");
  await experience.selectOption("no-downturn");
  await page.locator("#risk").selectOption("unsure");
  const explain = page.getByRole("button", { name: "Explain my result" });
  const status = page.locator('[role="status"]');
  expect(calls).toBe(0);
  await explain.click();
  await expect(status).toContainText("AI explanation.");
  await expect(status).toContainText(reasons.risk);
  await expect(status.locator("section:first-child li")).toHaveText(
    await page.locator("select option:checked").allTextContents(),
  );

  // A reply with invented history must fall back to the local sample.
  await explain.click();
  await expect(status).toContainText("Sample explanation.");
  await expect(status).not.toContainText("minor upturns");
  await explain.click();
  await expect(explain).toBeDisabled();
  await experience.selectOption("");
  const finished = page.waitForResponse("**/api/explain");
  pending.resolve();
  await (await finished).finished();
  await expect(status).toBeEmpty();
  expect(calls).toBe(3);
});

test("uses the sample after a failed request or timeout", async ({ page }) => {
  await openCalculator(page);
  const button = page.getByRole("button", { name: "Explain my result" });
  const sample = page.getByText("Sample explanation.");
  await page.route(
    "**/api/explain",
    (route) => route.fulfill({ status: 503 }),
  );
  await button.click();
  await expect(sample).toBeVisible();
  await expect(page.locator('[role="status"]')).toContainText("AI reply");

  // Shorten the browser's native timeout while keeping the request open.
  await page.evaluate(() => {
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    AbortSignal.timeout = (ms) => timeout(ms === 30000 ? 250 : ms);
  });
  const waiting = Promise.withResolvers<void>();
  await page.route("**/api/explain", () => waiting.promise);
  try {
    const sent = page.waitForRequest("**/api/explain");
    await button.click();
    await sent;
    await expect(button).toBeEnabled();
    await expect(sample).toBeVisible();
    await expect(page.locator('[role="status"]')).toContainText("AI reply");
  } finally {
    waiting.resolve();
  }
});

test("explains both selected zeroes at ten percent stocks", async ({ page }) => {
  const { horizon, goal, bonds } = reasons;
  await page.route(
    "**/api/explain",
    (route) => route.fulfill({ json: { reasons: { horizon, goal, bonds } } }),
  );
  await openCalculator(page);
  const slider = page.getByRole("slider");
  for (let year = 1; year <= 4; year++) await slider.press("ArrowRight");
  await page.locator("#goal").selectOption("fixed-date");
  await page.locator("#experience").selectOption("no-downturn");
  await page.locator("#risk").selectOption("hold");
  await page.getByRole("button", { name: "Explain my result" }).click();
  const lines = page.locator('[aria-label="Explanation"] li');
  await expect(lines).toHaveCount(6);
  await expect(lines.nth(2)).toContainText(/0 points.*baseline/);
  await expect(lines.nth(3)).toContainText(/0 points.*holding/);
  await expect(lines.nth(4)).toContainText("10% stocks, 90% bonds");
});

test("keeps valid AI reasons when one sentence fails", async ({ page }) => {
  await page.route(
    "**/api/explain",
    (route) =>
      route.fulfill({
        json: {
          reasons: {
            horizon: generated.slice(0, -1),
            bonds: "The result promises a guaranteed 90% return.",
          },
        },
      }),
  );
  await openCalculator(page);
  await page.getByRole("slider").press("ArrowRight");
  await page.getByRole("slider").press("ArrowRight");
  await page.getByRole("button", { name: "Explain my result" }).click();
  const status = page.locator('[role="status"]');
  await expect(status).toContainText(generated);
  await expect(status).toContainText("Bonds can also lose value.");
  await expect(status).toContainText("calculator supplied");
  await expect(status).not.toContainText("guaranteed");
});

test("explains the last position without any answers", async ({ page }) => {
  await page.route(
    "**/api/explain",
    (route) => route.fulfill({ json: { reasons: { horizon: generated } } }),
  );
  await openCalculator(page);
  await page.getByRole("slider").press("End");
  await page.getByRole("button", { name: "Explain my result" }).click();
  const status = page.locator('[role="status"]');
  await expect(status).toContainText(generated);
  await expect(status).toContainText("100% stocks, 0% bonds");
  await expect(status).not.toContainText("My answers");
  await expect(status).not.toContainText("Sample explanation");
});

test("resolves a fixed deadline before explaining the last position", async ({ page }) => {
  await openCalculator(page);
  const slider = page.getByRole("slider");
  const explain = page.getByRole("button", { name: "Explain my result" });
  await slider.press("End");
  await page.locator("#goal").selectOption("fixed-date");
  await expect(page.getByRole("alert")).toContainText("fixed date");
  await expect(explain).toBeHidden();
  await slider.press("ArrowLeft");
  await expect(explain).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("keeps a fixed expense at year 49 even if AI denies the deadline", async ({ page }) => {
  const wrong = "Flexible timing could allow waiting without a set date.";
  await page.route(
    "**/api/explain",
    (route) =>
      route.fulfill({
        json: {
          reasons: { horizon: wrong, goal: wrong, bonds: reasons.bonds },
        },
      }),
  );
  await openCalculator(page);
  const slider = page.getByRole("slider");
  await slider.press("End");
  await slider.press("ArrowLeft");
  await page.locator("#goal").selectOption("fixed-date");
  await page.getByRole("button", { name: "Explain my result" }).click();
  const status = page.locator('[role="status"]');
  await expect(status).toContainText("fixed expense in 49 years");
  await expect(status).toContainText("95% stocks, 5% bonds");
  await expect(status).not.toContainText("without a set date");
  await slider.press("End");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(status).toHaveCount(0);
});

// Playwright's Page describes the tab used to confirm the checklist.
import { expect, type Page } from "@playwright/test";

export const continueLabel = "I’ve read the checklist. Show me the calculator.";

// Open the calculator through the checklist, the same way a visitor does.
export async function openCalculator(page: Page) {
  const checkboxes = page.getByRole("checkbox");
  await expect(checkboxes).toHaveCount(6);
  for (const checkbox of await checkboxes.all()) {
    await checkbox.check();
  }
  await page.getByRole("button", { name: continueLabel }).click();
}

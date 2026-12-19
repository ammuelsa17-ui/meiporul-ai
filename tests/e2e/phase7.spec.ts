import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Phase 7 AI Insights & NL Claim Validator E2E", () => {
  test("AI Insights: Suggested question -> Evidence -> Tamil switch -> Clear conversation -> axe-core", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/insights");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Explainable AI Insights"
    );

    await page
      .getByRole("button", {
        name: "Why does a district have more registered cases but a lower rate?",
      })
      .click();

    await expect(page.getByText(/reversal/i).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText("Evidence & Provenance")).toBeVisible();

    await page.screenshot({
      path: "artifacts/screenshots/insights-desktop.png",
      fullPage: true,
    });

    const insightsAxe = await new AxeBuilder({ page }).analyze();
    expect(insightsAxe.violations).toEqual([]);

    // Clear conversation
    await page.getByRole("button", { name: "Clear Conversation" }).click();
    await expect(page.getByText("Ask a Statistical Question", { exact: true })).toBeVisible();

    // Switch to Tamil
    await page.getByRole("link", { name: /தமிழ்/ }).click();
    await page.waitForURL("**/ta/insights**");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "விளக்கமளிக்கும் AI நுண்ணறிவு"
    );
  });

  test("Cross-module: Claim Validator NL extraction & Mobile 375px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/validate");

    await page
      .locator("#val-nl-input")
      .fill("Chennai has more registered cases than Karur in 2024");
    await page.getByRole("button", { name: "Extract & Validate" }).click();
    await expect(page.getByText("MISLEADING", { exact: true })).toBeVisible();

    // Mobile 375px zero horizontal overflow
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/en/insights");
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
    await page.screenshot({
      path: "artifacts/screenshots/insights-mobile.png",
    });
  });
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Phase 6 Comparison Lab & Claim Validator E2E", () => {
  test("Journeys 1, 2, 3, 6: Explorer -> Comparison Lab -> Reversal & Scenarios -> Tamil", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Journey 1: Explorer -> Comparison Lab
    await page.goto("/en/explorer");
    await page.getByRole("link", { name: "Comparison Lab →" }).click();
    await page.waitForURL("**/en/compare**");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Comparison Lab"
    );

    // Journey 2: Fictional ranking reversal scenario + evidence inspection
    await page.getByRole("button", { name: "Scenario A: Ranking Reversal" }).click();
    await expect(page.getByText("Ranking Reversal Detected", { exact: true })).toBeVisible();
    await page.getByText("Inspect Calculation Inputs & Limitations").click();
    await expect(page.getByText("Calculation Inputs:")).toBeVisible();

    // Journey 3: Change district and year -> verify API update
    await page.getByRole("button", { name: "Reset" }).click();
    await page.locator("#cmp-year-a").selectOption("2023");
    await expect(page).toHaveURL(/year=2023/);

    await page.screenshot({
      path: "artifacts/screenshots/compare-desktop.png",
      fullPage: true,
    });

    const compareAxe = await new AxeBuilder({ page }).analyze();
    expect(compareAxe.violations).toEqual([]);

    // Journey 6: Switch English to Tamil -> preserve view
    await page.getByRole("link", { name: /தமிழ்/ }).click();
    await page.waitForURL("**/ta/compare**");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "ஒப்பீட்டு ஆய்வகம்"
    );
  });

  test("Journeys 4 & 5: Claim Validator -> All 5 Verdicts -> Open Supporting Comparison", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/validate");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Statistical Claim Validator"
    );

    const examples = [
      { btn: "1. Supported (Raw Count)", verdict: "SUPPORTED" },
      { btn: "2. Contradicted (Rate)", verdict: "CONTRADICTED" },
      { btn: "3. Misleading (Omits Pop.)", verdict: "MISLEADING" },
      { btn: "4. Insufficient Evidence", verdict: "INSUFFICIENT_EVIDENCE" },
      { btn: "5. Not Verifiable (Safety)", verdict: "NOT_VERIFIABLE" },
    ];

    for (const ex of examples) {
      await Promise.all([
        page.waitForResponse(
          (r) =>
            r.url().includes("/api/v1/validate-claim") &&
            r.request().method() === "POST"
        ),
        page.getByRole("button", { name: ex.btn }).click(),
      ]);
      await expect(page.getByText(ex.verdict, { exact: true })).toBeVisible();
    }

    await page.screenshot({
      path: "artifacts/screenshots/validate-desktop.png",
      fullPage: true,
    });

    const validateAxe = await new AxeBuilder({ page }).analyze();
    expect(validateAxe.violations).toEqual([]);

    // Journey 5: Open supporting comparison
    await page.getByRole("button", { name: "3. Misleading (Omits Pop.)" }).click();
    await page.getByRole("link", { name: "Open Supporting Comparison" }).click();
    await page.waitForURL("**/en/compare**");
  });

  test("Journey 7: Responsive behaviour at 375px, 768px, 1024px, 1440px", async ({
    page,
  }) => {
    for (const route of ["/en/compare", "/en/validate"]) {
      for (const width of [375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(route);
        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(hasOverflow).toBe(false);
      }
    }

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/en/compare");
    await page.screenshot({
      path: "artifacts/screenshots/compare-mobile.png",
    });
  });
});

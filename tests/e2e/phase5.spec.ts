import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Phase 5 Browser Journeys & Accessibility", () => {
  test("Journey 1 & 4: Landing -> Dashboard -> Filter updates -> Switch to Tamil", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    await expect(
      page.getByRole("heading", { level: 1 })
    ).toContainText("More registered crimes does not necessarily mean more danger.");

    const landingAxe = await new AxeBuilder({ page }).analyze();
    expect(landingAxe.violations).toEqual([]);

    await page.getByRole("link", { name: "Enter Intelligence Workspace" }).click();
    await page.waitForURL("**/en/dashboard**");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Intelligence Dashboard"
    );

    // Change year and verify URL & content update
    await page.locator("#dash-year").selectOption("2023");
    await expect(page).toHaveURL(/year=2023/);

    await page.screenshot({
      path: "artifacts/screenshots/dashboard-desktop.png",
      fullPage: true,
    });

    const dashAxe = await new AxeBuilder({ page }).analyze();
    expect(dashAxe.violations).toEqual([]);

    // Switch to Tamil and verify Tamil heading
    await page.getByRole("link", { name: /தமிழ்/ }).click();
    await page.waitForURL("**/ta/dashboard**");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "நுண்ணறிவுப் பலகை"
    );
  });

  test("Journey 2 & 3: District Explorer -> Search -> Table/Map & Profile Panel", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/explorer");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "GIS District Explorer"
    );

    // Wait for GeoJSON leaflet paths to render
    await page.waitForSelector("svg.leaflet-zoom-animated path", {
      timeout: 15_000,
    });
    await page.screenshot({
      path: "artifacts/screenshots/explorer-desktop.png",
      fullPage: true,
    });

    // Search for Chennai and verify District Information Panel updates
    await page.locator("#exp-search").fill("Chennai");
    await expect(page.getByText("TN-INT-03")).toBeVisible();

    // Switch metric to Registered Cases
    await page.locator("#exp-metric").selectOption("cases");

    const expAxe = await new AxeBuilder({ page }).analyze();
    expect(expAxe.violations).toEqual([]);

    // Switch to Tamil
    await page.getByRole("link", { name: /தமிழ்/ }).click();
    await page.waitForURL("**/ta/explorer**");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "மாவட்ட புவியியல் ஆய்வு"
    );
    await page.screenshot({
      path: "artifacts/screenshots/explorer-tamil.png",
      fullPage: true,
    });
  });

  test("Journey 5: Mobile 375px viewport navigation and zero horizontal overflow", async ({
    page,
  }) => {
    for (const width of [375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/en/dashboard");
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasOverflow).toBe(false);
    }

    await page.setViewportSize({ width: 375, height: 800 });
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.screenshot({
      path: "artifacts/screenshots/dashboard-mobile.png",
    });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});

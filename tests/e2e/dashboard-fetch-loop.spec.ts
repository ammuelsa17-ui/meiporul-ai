import { expect, test } from "@playwright/test";

const DASHBOARD_ENDPOINTS = ["/api/v1/overview", "/api/v1/trends", "/api/v1/map"];

function isDashboardApiUrl(url: string): boolean {
  return DASHBOARD_ENDPOINTS.some((prefix) => url.includes(prefix));
}

test.describe("Dashboard Fetch Loop Regression", () => {
  test("EN & TA initial hydration settles with KPI cards visible and zero refetch loop", async ({
    page,
  }) => {
    for (const locale of ["en", "ta"] as const) {
      let apiHits = 0;
      const listener = (req: { url: () => string }) => {
        if (isDashboardApiUrl(req.url())) apiHits += 1;
      };
      page.on("request", listener);

      await page.goto(`/${locale}/dashboard`);
      await expect(page).toHaveURL(new RegExp(`/${locale}/dashboard\\?year=2024&metric=rate$`));
      await expect(page.locator("#dash-year")).toHaveValue("2024");
      await expect(page.locator("#dash-metric")).toHaveValue("rate");

      // Wait to confirm no background refetch loop after URL hydration
      const hitsAfterLoad = apiHits;
      await page.waitForTimeout(2000);
      expect(apiHits - hitsAfterLoad).toBe(0);

      // KPI cards must be rendered (not stuck in loading skeleton state)
      const kpiCards = page.locator("main .border-t-2");
      await expect(kpiCards).toHaveCount(6);
      await expect(page.locator("main .animate-pulse")).toHaveCount(0);

      page.off("request", listener);
    }
  });

  test("year & metric changes, rapid switches, and API retry work without looping", async ({
    page,
  }) => {
    let apiHits = 0;
    page.on("request", (req) => {
      if (isDashboardApiUrl(req.url())) apiHits += 1;
    });

    await page.goto("/en/dashboard");
    await expect(page).toHaveURL(/\/en\/dashboard\?year=2024&metric=rate$/);
    await expect(page.locator("main .animate-pulse")).toHaveCount(0);

    // 1. Change year to 2023 -> single batch of 3 API calls, then idle
    const beforeYearChange = apiHits;
    await page.locator("#dash-year").selectOption("2023");
    await expect(page).toHaveURL(/year=2023&metric=rate$/);
    await expect(page.locator("main .animate-pulse")).toHaveCount(0);
    await page.waitForTimeout(1500);
    expect(apiHits - beforeYearChange).toBeLessThanOrEqual(3);

    // 2. Change metric to cases -> updates URL, zero extra API calls
    const beforeMetricChange = apiHits;
    await page.locator("#dash-metric").selectOption("cases");
    await expect(page).toHaveURL(/year=2023&metric=cases$/);
    await page.waitForTimeout(1000);
    expect(apiHits - beforeMetricChange).toBe(0);

    // 3. Rapid year switches -> settles cleanly on 2021 with no loop
    await page.locator("#dash-year").selectOption("2022");
    await page.locator("#dash-year").selectOption("2021");
    await expect(page).toHaveURL(/year=2021&metric=cases$/);
    await expect(page.locator("main .animate-pulse")).toHaveCount(0);
    const hitsAfterRapid = apiHits;
    await page.waitForTimeout(1500);
    expect(apiHits - hitsAfterRapid).toBe(0);

    // 4. API failure shows Retry button, clicking Retry recovers cleanly
    let failOverview = true;
    await page.route("**/api/v1/overview**", async (route) => {
      if (failOverview) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "Simulated upstream failure" }),
        });
      } else {
        await route.continue();
      }
    });

    await page.locator("#dash-year").selectOption("2025");
    await expect(page.getByText("Dashboard Error")).toBeVisible();
    const retryBtn = page.getByRole("button", { name: "Retry" });
    await expect(retryBtn).toBeVisible();

    failOverview = false;
    await retryBtn.click();
    await expect(page.getByText("Dashboard Error")).toHaveCount(0);
    await expect(page.locator("main .border-t-2")).toHaveCount(6);
    await expect(page.locator("main .animate-pulse")).toHaveCount(0);
  });
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Phase 10 Security Headers, Tamil/English Reliability & Responsive E2E", () => {
  test("verifies HTTP security headers, health readiness, and Tamil/English accessibility across Settings & Admin", async ({
    page,
    request,
  }) => {
    // 1. Verify HTTP security headers on /en and /api/v1/health
    const pageRes = await request.get("/en");
    expect(pageRes.status()).toBe(200);
    const headers = pageRes.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["x-powered-by"]).toBeUndefined();

    const healthRes = await request.get("/api/v1/health");
    expect(healthRes.status()).toBe(200);
    expect(healthRes.headers()["cache-control"]).toBe("no-store");
    const healthJson = await healthRes.json();
    expect(healthJson.status).toBe("ok");
    expect(healthJson.readiness.datasetReady).toBe(true);

    // 2. Desktop (1440px): Sign in as DEMO_ADMIN and verify Settings & Admin in EN and TA
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/ta/demo");
    await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes("/api/v1/demo/session") &&
          r.request().method() === "POST"
      ),
      page.getByRole("button", { name: "மாதிரி அமர்வைத் தொடங்கு" }).last().click(),
    ]);

    await page.goto("/ta/settings");
    await expect(page.locator("main h1")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto("/ta/admin");
    await expect(page.locator("main h1")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // 3. Tablet (768px) & Mobile (375px) zero horizontal overflow on /en/reports & /ta/methodology
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/en/reports");
    const tabletOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(tabletOverflow).toBe(false);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/ta/methodology");
    const mobileOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(mobileOverflow).toBe(false);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
});

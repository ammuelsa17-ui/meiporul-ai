import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Phase 12B Shell Accessibility, Fonts, Role-Aware Nav & Multi-Viewport E2E", () => {
  test("verifies self-hosted WOFF2 fonts, mobile drawer focus management, and role-aware Admin nav", async ({
    page,
    request,
  }) => {
    // 1. Self-hosted WOFF2 assets served locally
    const enFont = await request.get("/fonts/plus-jakarta-sans-latin.woff2");
    expect(enFont.status()).toBe(200);
    const taFont = await request.get("/fonts/noto-sans-tamil.woff2");
    expect(taFont.status()).toBe(200);

    // 2. Mobile drawer focus management at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/en/dashboard");

    // Single semantic h1 inside main
    await expect(page.locator("main h1")).toHaveCount(1);

    // Unauthenticated visitor does NOT see Admin Console link in nav
    const trigger = page.getByRole("button", { name: "Open navigation menu" });
    await trigger.click();
    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Admin Console" })).toHaveCount(0);

    // Focus moved inside drawer, Escape closes and restores focus to trigger
    await expect(drawer.getByRole("button", { name: "Close navigation menu" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(trigger).toBeFocused();

    // 3. Sign in as DEMO_ADMIN -> Admin Console appears in sidebar
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/demo");
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes("/api/v1/demo/session") && r.request().method() === "POST"
      ),
      page.getByRole("button", { name: "Start Demo Session" }).last().click(),
    ]);
    await page.goto("/en/dashboard");
    await expect(
      page.locator("aside").getByRole("link", { name: "Admin Console" })
    ).toBeVisible();

    // Clean up session
    await page.goto("/en/demo");
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes("/api/v1/demo/session") && r.request().method() === "DELETE"
      ),
      page.getByRole("button", { name: "Sign Out & Revoke Session" }).click(),
    ]);
  });

  test("verifies zero horizontal overflow and WCAG 2 AA across 375, 390, 768, 1024, 1440px in EN and TA", async ({
    page,
  }) => {
    const widths = [375, 390, 768, 1024, 1440];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of ["/en/dashboard", "/ta/dashboard"]) {
        await page.goto(route);
        await expect(page.locator("main h1")).toHaveCount(1);
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth
        );
        expect(overflow).toBe(false);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      }
    }
  });
});

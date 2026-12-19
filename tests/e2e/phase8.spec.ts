import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Phase 8 Demo Auth, Workspace, Notifications & Admin E2E", () => {
  test("Journeys 1-6, 9, 10: Persona sign-in -> Save Comparison/Claim -> Notifications -> Admin RBAC -> Logout", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Demo Persona Sign-In as Citizen
    await page.goto("/en/demo");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Demo Access & Fictional Personas"
    );
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes("/api/v1/demo/session") && r.request().method() === "POST"
      ),
      page.getByRole("button", { name: "Start Demo Session" }).first().click(),
    ]);
    await expect(page.getByText("Active Session").first()).toBeVisible();
    await page.screenshot({
      path: "artifacts/screenshots/demo-desktop.png",
      fullPage: true,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // 2. Citizen denied Admin Console
    await page.goto("/en/admin");
    await expect(page.getByText("Administrator Access Restricted")).toBeVisible();

    // 3. Save Comparison & Reopen from Workspace
    await page.goto("/en/compare");
    await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes("/api/v1/workspace/comparisons") &&
          r.request().method() === "POST"
      ),
      page.getByRole("button", { name: "Save Comparison" }).click(),
    ]);
    await expect(
      page.getByText("Saved to Workspace", { exact: true })
    ).toBeVisible();

    // 4. Save Claim
    await page.goto("/en/validate");
    await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes("/api/v1/workspace/claims") &&
          r.request().method() === "POST"
      ),
      page.getByRole("button", { name: "Save Claim" }).click(),
    ]);
    await expect(
      page.getByText("Saved to Workspace", { exact: true })
    ).toBeVisible();

    // 5. Inspect Workspace
    await page.goto("/en/workspace");
    await expect(page.getByText("Chennai vs Karur (2024)")).toBeVisible();
    await page.screenshot({
      path: "artifacts/screenshots/workspace-desktop.png",
      fullPage: true,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // 6. Notifications -> Mark All Read
    await page.goto("/en/notifications");
    await page.getByRole("button", { name: "Mark All Read" }).click();
    await expect(page.getByText("Unread: 0")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // 7. Switch to DEMO_ADMIN -> Simulate Notification -> Reset
    await page.goto("/en/demo");
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes("/api/v1/demo/session") && r.request().method() === "POST"
      ),
      page.getByRole("button", { name: "Start Demo Session" }).last().click(),
    ]);
    await page.goto("/en/admin");
    await expect(page.getByText("Notification Simulator")).toBeVisible();
    await page.getByRole("button", { name: "Generate Preview & Notify Workspace" }).click();
    await expect(page.getByText(/Preview generated/)).toBeVisible();
    await page.screenshot({
      path: "artifacts/screenshots/admin-desktop.png",
      fullPage: true,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // 8. Logout -> authenticated endpoint rejected
    await page.goto("/en/demo");
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes("/api/v1/demo/session") && r.request().method() === "DELETE"
      ),
      page.getByRole("button", { name: "Sign Out & Revoke Session" }).click(),
    ]);
    const unauthStatus = await page.evaluate(async () => {
      const r = await fetch("/api/v1/workspace/comparisons");
      return r.status;
    });
    expect(unauthStatus).toBe(401);
  });

  test("Journey 7: Two independent browser contexts maintain strict workspace isolation", async ({
    browser,
  }) => {
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();
    const page1 = await ctx1.newPage();
    const page2 = await ctx2.newPage();

    // Context 1 signs in as Citizen & saves comparison
    await page1.goto("/en/demo");
    await page1.getByRole("button", { name: "Start Demo Session" }).first().click();
    await page1.goto("/en/compare");
    await page1.getByRole("button", { name: "Save Comparison" }).click();

    // Context 2 signs in as Citizen too, but has empty workspace
    await page2.goto("/en/demo");
    await Promise.all([
      page2.waitForResponse(
        (r) =>
          r.url().includes("/api/v1/demo/session") &&
          r.request().method() === "POST"
      ),
      page2.getByRole("button", { name: "Start Demo Session" }).first().click(),
    ]);
    await page2.goto("/en/workspace");
    await expect(page2.getByText("No saved comparisons yet.")).toBeVisible();

    await ctx1.close();
    await ctx2.close();
  });
});

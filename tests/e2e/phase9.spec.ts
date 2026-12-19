import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Phase 9 Reports, Transparency Centre, Privacy & Terms E2E", () => {
  test("Reports generation, Workspace Saved Reports, Methodology, Privacy & Terms pass WCAG 2 AA", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Start Demo Session so we can save a report to Workspace
    await page.goto("/en/demo");
    await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes("/api/v1/demo/session") &&
          r.request().method() === "POST"
      ),
      page.getByRole("button", { name: "Start Demo Session" }).first().click(),
    ]);

    // 2. Reports page: generate & save report
    await page.goto("/en/reports");
    await expect(
      page
        .getByRole("heading", { name: "Statistical Reports & Exports" })
        .first()
    ).toBeVisible();
    await page.getByRole("button", { name: "Save Report to Workspace" }).click();
    await expect(
      page.getByText("Saved to Workspace", { exact: true })
    ).toBeVisible();
    await page.screenshot({
      path: "artifacts/screenshots/reports-desktop.png",
      fullPage: true,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // 3. Workspace Saved Reports tab
    await page.goto("/en/workspace");
    await page.getByRole("button", { name: "Saved Reports" }).click();
    await page.waitForTimeout(250);
    await expect(
      page.getByRole("link", { name: /Reopen/i }).first()
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // 4. Data Transparency Centre (EN + TA)
    await page.goto("/en/methodology");
    await expect(
      page
        .getByRole("heading", { name: "Data Transparency Centre" })
        .first()
    ).toBeVisible();
    await expect(page.getByText("NCRB — Crime in India 2022")).toBeVisible();
    await expect(
      page.getByText("datta07/INDIAN-SHAPEFILES").first()
    ).toBeVisible();
    await page.screenshot({
      path: "artifacts/screenshots/methodology-desktop.png",
      fullPage: true,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto("/ta/methodology");
    await expect(
      page
        .getByRole("heading", { name: "தரவு வெளிப்படைத்தன்மை மையம்" })
        .first()
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // 5. Privacy & Terms
    await page.goto("/en/privacy");
    await expect(
      page
        .getByRole("heading", { name: "Privacy Policy (Demonstration Mode)" })
        .first()
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto("/en/terms");
    await expect(
      page
        .getByRole("heading", {
          name: "Terms of Use & Synthetic Data Disclosure",
        })
        .first()
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
});

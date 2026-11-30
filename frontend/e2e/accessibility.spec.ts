import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { installMockApi } from "./fixtures/mockApi";

async function assertZeroAxeViolations(page: import("@playwright/test").Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude(".leaflet-container")
    .analyze();

  if (results.violations.length > 0) {
    console.error(`[axe-core:${label}] violations:`, JSON.stringify(results.violations, null, 2));
  }
  expect(results.violations, `WCAG 2.1 A/AA violations in ${label}`).toEqual([]);
}

test.describe("ATMOSYN Redesigned Accessibility (WCAG 2.1 A/AA)", () => {
  test("passes axe-core WCAG 2.1 A/AA scans on Global Intelligence, Signals, Mission Control, and Cities workspaces", async ({
    page,
  }) => {
    test.setTimeout(90000);
    await installMockApi(page, {
      hybrid: { onDeviceMode: "unavailable" },
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await expect(page.locator("#workspace-global")).toBeVisible();
    await assertZeroAxeViolations(page, "global-intelligence");

    await page.getByTestId("nav-workspace-signals").click();
    await expect(page.locator("#workspace-signals")).toBeVisible();
    await assertZeroAxeViolations(page, "environmental-signals");

    await page.getByTestId("nav-workspace-mission").click();
    await expect(page.locator("#workspace-mission")).toBeVisible();
    await assertZeroAxeViolations(page, "ai-mission-control");

    await page.getByTestId("nav-workspace-cities").click();
    await expect(page.locator("#workspace-cities")).toBeVisible();
    await assertZeroAxeViolations(page, "city-intelligence");
  });

  test("passes axe-core WCAG 2.1 A/AA scan on mobile viewport (375x812)", async ({
    page,
  }) => {
    test.setTimeout(60000);
    await installMockApi(page);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await expect(page.locator("#workspace-global")).toBeVisible();
    await assertZeroAxeViolations(page, "mobile-375");
  });
});

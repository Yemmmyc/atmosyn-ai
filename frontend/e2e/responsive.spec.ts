import { expect, test } from "@playwright/test";
import { installMockApi } from "./fixtures/mockApi";

const VIEWPORTS = [
  { name: "mobile-375x812", width: 375, height: 812 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
  { name: "desktop-1280x800", width: 1280, height: 800 },
  { name: "desktop-1440x900", width: 1440, height: 900 },
];

test.describe("ATMOSYN Redesigned Responsive Layout Verification", () => {
  for (const vp of VIEWPORTS) {
    test(`validates zero horizontal overflow and core controls at ${vp.name}`, async ({
      page,
    }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await installMockApi(page);
      await page.goto("/");

      await expect(page.locator("#workspace-global")).toBeVisible();
      await expect(page.locator(".atmosyn-leaflet-container")).toBeVisible();

      // Check zero horizontal document overflow on Global Intelligence
      const globalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(globalOverflow).toBeLessThanOrEqual(2);

      // Navigate to AI Mission Control and verify #atmosyn-assistant-input geometry
      await page.getByTestId("nav-workspace-mission").click();
      await expect(page.locator("#atmosyn-assistant-input")).toBeVisible();

      const inputMetrics = await page.evaluate(() => {
        const el = document.getElementById("atmosyn-assistant-input");
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return {
          width: rect.width,
          left: rect.left,
          right: rect.right,
          viewportWidth: window.innerWidth,
        };
      });

      expect(inputMetrics).not.toBeNull();
      expect(inputMetrics!.width).toBeGreaterThan(100);
      expect(inputMetrics!.left).toBeGreaterThanOrEqual(0);
      expect(inputMetrics!.right).toBeLessThanOrEqual(inputMetrics!.viewportWidth + 2);

      const missionOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(missionOverflow).toBeLessThanOrEqual(2);

      expect(pageErrors).toEqual([]);
    });
  }
});

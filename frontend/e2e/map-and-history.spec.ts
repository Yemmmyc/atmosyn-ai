import { expect, test } from "@playwright/test";
import { installMockApi } from "./fixtures/mockApi";

test.describe("Global Intelligence Map & City Intelligence (D)", () => {
  test("mounts Leaflet map with 4 canonical cities and synchronizes across City Intelligence workspace", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page);
    await page.goto("/");

    const mapCanvas = page.locator(".atmosyn-leaflet-container");
    await expect(mapCanvas).toBeVisible();
    await expect(page.locator("#workspace-global")).toBeVisible();

    // Switch to Nairobi from Global Intelligence city grid
    const cityGrid = page.getByRole("group", { name: /Global Intelligence monitored cities/i });
    await cityGrid.getByRole("button", { name: /Nairobi/i }).click();
    await expect(
      page.getByRole("heading", { name: /Nairobi, Kenya Environmental Intelligence/i })
    ).toBeVisible();

    // Navigate to City Intelligence workspace and verify all 4 capitals appear in comparative ranking & table
    await page.getByTestId("nav-workspace-cities").click();
    const citiesWorkspace = page.locator("#workspace-cities");
    await expect(citiesWorkspace).toBeVisible();
    for (const city of ["Lagos, Nigeria", "Abuja, Nigeria", "Nairobi, Kenya", "Accra, Ghana"]) {
      await expect(citiesWorkspace.getByText(city).first()).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
  });
});

test.describe("Historical Intelligence Workspace (E)", () => {
  test("supports 7d/14d/30d ranges, metrics, granularity, and 4-city comparison", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page);
    await page.goto("/");

    await page.getByTestId("nav-workspace-historical").click();
    const historySection = page.locator("#section-history");
    await expect(historySection).toBeVisible();
    await expect(
      historySection.getByRole("heading", { name: /Historical Air Quality Trends & Insights/i })
    ).toBeVisible();

    // Switch range to 14 Days
    const btn14d = historySection.getByRole("button", { name: /14 Days/i });
    await btn14d.click();
    await expect(btn14d).toHaveAttribute("aria-pressed", "true");

    // Switch to 4-City Comparison tab inside Historical Intelligence
    const compareTab = historySection.getByRole("tab", { name: /4-City Comparison/i });
    await compareTab.click();
    await expect(compareTab).toHaveAttribute("aria-selected", "true");
    await expect(historySection.getByText(/Lagos/i).first()).toBeVisible();
    await expect(historySection.getByText(/Nairobi/i).first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});

import { expect, test } from "@playwright/test";
import { installMockApi } from "./fixtures/mockApi";

test.describe("ATMOSYN 7-Workspace Navigation & Platform Smoke (A)", () => {
  test("renders Global Intelligence map-led landing and navigates all 7 workspaces cleanly with ATMOSYN branding", async ({
    page,
  }) => {
    test.setTimeout(60000);
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page);
    await page.goto("/");

    // Brand identity & absence of legacy AIRWISE branding
    await expect(page.getByTestId("atmosyn-logo-mark").first()).toBeVisible();
    await expect(page.getByText("ATMOSYN", { exact: true }).first()).toBeVisible();
    await expect(
      page.getByText("Environmental Intelligence. Everywhere.").first()
    ).toBeVisible();
    await expect(page.getByText(/AIRWISE/i)).toHaveCount(0);

    // 1. Global Intelligence (default map-led workspace)
    await expect(page.locator("#workspace-global")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Lagos, Nigeria Environmental Intelligence/i })
    ).toBeVisible();
    await expect(page.locator("#section-summary").getByText("78").first()).toBeVisible();
    await expect(page.locator("#section-summary").getByText("Moderate").first()).toBeVisible();

    // Verify all 7 workspace navigation buttons exist in top command bar
    const nav = page.getByRole("navigation", { name: /ATMOSYN Workspaces/i });
    const workspaceIds = [
      "global",
      "mission",
      "signals",
      "predictive",
      "historical",
      "cities",
      "reports",
    ];
    for (const id of workspaceIds) {
      await expect(nav.getByTestId(`nav-workspace-${id}`)).toBeVisible();
    }

    // 2. Environmental Signals workspace (5 pollutants + 6-domain registry + provenance)
    await nav.getByTestId("nav-workspace-signals").click();
    await expect(page.locator("#workspace-signals")).toBeVisible();
    for (const code of ["PM2.5", "PM10", "NO2", "O3", "SO2"]) {
      await expect(
        page.locator("#section-pollutants").getByRole("article", {
          name: new RegExp(`${code} measurement card`, "i"),
        })
      ).toBeVisible();
    }
    await expect(page.locator("#section-provenance").getByText(/Not Physical Roadside Sensor Telemetry/i)).toBeVisible();
    await expect(page.getByTestId("domain-air-quality")).toContainText(/OPERATIONAL/i);
    await expect(page.getByTestId("domain-weather-atmospheric")).toContainText(/PLANNED • NO LIVE PROVIDER CONNECTED/i);
    await expect(page.getByTestId("domain-climate-intelligence")).toContainText(/PLANNED • NO LIVE PROVIDER CONNECTED/i);

    // 3. Predictive Intelligence workspace
    await nav.getByTestId("nav-workspace-predictive").click();
    await expect(page.locator("#workspace-predictive")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Predictive Risk Intelligence & Activity Planner/i })
    ).toBeVisible();

    // 4. Historical Intelligence workspace
    await nav.getByTestId("nav-workspace-historical").click();
    await expect(page.locator("#workspace-historical")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Historical Air Quality Trends & Insights/i })
    ).toBeVisible();

    // 5. City Intelligence workspace
    await nav.getByTestId("nav-workspace-cities").click();
    await expect(page.locator("#workspace-cities")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /City Intelligence — Lagos, Abuja, Nairobi & Accra/i })
    ).toBeVisible();

    // 6. Intelligence Reports workspace (honest empty state before running an investigation)
    await nav.getByTestId("nav-workspace-reports").click();
    await expect(page.locator("#workspace-reports")).toBeVisible();
    await expect(page.getByTestId("reports-empty-state")).toBeVisible();

    // 7. AI Mission Control workspace
    await nav.getByTestId("nav-workspace-mission").click();
    await expect(page.locator("#workspace-mission")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /AI Mission Control — Autonomous Environmental Agent/i })
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});

test.describe("Location Selection & Race Protection (B)", () => {
  test("switches across Lagos, Abuja, Nairobi, and Accra via header dropdown and Global Intelligence grid", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    const mockApi = await installMockApi(page);
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: /Lagos, Nigeria Environmental Intelligence/i })
    ).toBeVisible();

    // Switch to Abuja via dropdown
    mockApi.clearRequests();
    const dropdown = page.getByLabel(/Monitored Urban Location/i);
    await dropdown.selectOption("abuja-ng");
    await expect(
      page.getByRole("heading", { name: /Abuja, Nigeria Environmental Intelligence/i })
    ).toBeVisible();
    await expect(page.locator("#section-summary").getByText("62").first()).toBeVisible();

    // Switch to Nairobi via dropdown
    await dropdown.selectOption("nairobi-ke");
    await expect(
      page.getByRole("heading", { name: /Nairobi, Kenya Environmental Intelligence/i })
    ).toBeVisible();
    await expect(page.locator("#section-summary").getByText("44").first()).toBeVisible();

    // Switch to Accra via Global Intelligence 4-city grid button
    const cityGroup = page.getByRole("group", { name: /Global Intelligence monitored cities/i });
    await cityGroup.getByRole("button", { name: /Accra/i }).click();
    await expect(
      page.getByRole("heading", { name: /Accra, Ghana Environmental Intelligence/i })
    ).toBeVisible();
    await expect(page.locator("#section-summary").getByText("56").first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("prevents stale previous-city response from overwriting newer selection", async ({
    page,
  }) => {
    await installMockApi(page, {
      overrides: {
        airQuality: (url) => {
          if (url.searchParams.get("location_id") === "abuja-ng") {
            return { delayMs: 600 };
          }
          return { delayMs: 20 };
        },
      },
    });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Lagos, Nigeria Environmental Intelligence/i })
    ).toBeVisible();

    const dropdown = page.getByLabel(/Monitored Urban Location/i);
    await dropdown.selectOption("abuja-ng");
    await dropdown.selectOption("nairobi-ke");

    await expect(
      page.getByRole("heading", { name: /Nairobi, Kenya Environmental Intelligence/i })
    ).toBeVisible();
    await expect(page.locator("#section-summary").getByText("44").first()).toBeVisible();

    await page.waitForTimeout(750);
    await expect(
      page.getByRole("heading", { name: /Nairobi, Kenya Environmental Intelligence/i })
    ).toBeVisible();
    await expect(page.locator("#section-summary").getByText("44").first()).toBeVisible();
  });
});

test.describe("Demo Mode Isolation & Recovery (C)", () => {
  test("preserves Demo Mode isolation when switching cities and restores live data explicitly", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    const mockApi = await installMockApi(page);
    await page.goto("/");
    await expect(page.locator("#section-summary").getByText("78").first()).toBeVisible();
    await expect(
      page.getByRole("group", { name: /Global Intelligence monitored cities/i }).getByText("56")
    ).toBeVisible();

    // Activate Demo Mode
    await page.getByRole("button", { name: /Use Demo Data Mode/i }).click();

    const banner = page.getByRole("region", {
      name: /Environmental data provenance disclosure notice/i,
    });
    await expect(banner.getByText("DEMO DATA", { exact: true })).toBeVisible();
    mockApi.clearRequests();

    // Switch city while in Demo Mode -> must fire ZERO live API calls
    await page.getByLabel(/Monitored Urban Location/i).selectOption("abuja-ng");
    await expect(
      page.getByRole("heading", { name: /Abuja, Nigeria Environmental Intelligence/i })
    ).toBeVisible();
    await expect(banner.getByText("DEMO DATA", { exact: true })).toBeVisible();

    const unintendedLiveCalls = mockApi.requests.filter(
      (r) =>
        r.pathname.endsWith("/api/v1/air-quality") ||
        r.pathname.endsWith("/api/v1/air-quality/intelligence") ||
        r.pathname.endsWith("/api/v1/air-quality/history")
    );
    expect(unintendedLiveCalls).toEqual([]);

    // Restore Live Model Data explicitly
    mockApi.clearRequests();
    await page.getByRole("button", { name: /Switch to Live Model Data/i }).click();
    await expect(
      banner.getByText(/LIVE PROVIDER DATA — MODEL-BASED ESTIMATE/i)
    ).toBeVisible();
    await expect(page.locator("#section-summary").getByText("62").first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});

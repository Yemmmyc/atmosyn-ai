import { expect, test } from "@playwright/test";
import { installMockApi } from "./fixtures/mockApi";

test.describe("Predictive Intelligence Workspace (F)", () => {
  test("renders Peak Forecast Risk, windows, activity planner, and expandable data quality", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page);
    await page.goto("/");

    await page.getByTestId("nav-workspace-predictive").click();
    const intelSection = page.locator("#section-intelligence");
    await expect(intelSection).toBeVisible();
    await expect(intelSection.getByText(/Peak Forecast Risk/i).first()).toBeVisible();
    await expect(
      intelSection.getByRole("heading", { name: /Comparative Activity Planning/i })
    ).toBeVisible();

    const qualitySummary = intelSection.getByText(/Forecast Data-Quality Evidence/i);
    await qualitySummary.click();
    await expect(intelSection.getByText(/Default TTL: 300s/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});

test.describe("AI Mission Control & Intelligence Reports (G)", () => {
  test("executes IN_CLOUD fallback via PREFER_ON_DEVICE, populates 6-step trace, and archives dossier in Intelligence Reports", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page, {
      hybrid: {
        onDeviceMode: "unavailable",
      },
    });
    await page.goto("/");

    await page.getByTestId("nav-workspace-mission").click();
    const assistantSection = page.locator("#section-assistant");
    await expect(assistantSection).toBeVisible();
    await expect(assistantSection.getByTestId("hybrid-status-pill")).toContainText(/PREFER_ON_DEVICE/i);

    const input = page.locator("#atmosyn-assistant-input");
    await input.fill("Is it safe to jog outdoors in Lagos today?");
    await assistantSection.getByRole("button", { name: /Generate Insights/i }).click();

    const report = assistantSection.getByTestId("agent-investigation-report").first();
    await expect(report).toBeVisible({ timeout: 20000 });
    await expect(report.getByTestId("inference-source-badge")).toHaveText("IN_CLOUD");
    await expect(report.getByTestId("agent-workflow-trace")).toBeVisible();
    await expect(report.getByTestId("agent-step-understand")).toBeVisible();
    await expect(report.getByTestId("agent-step-explain")).toBeVisible();

    // Verify dossier is now available in Intelligence Reports workspace
    await page.getByTestId("nav-workspace-reports").click();
    const reportsWorkspace = page.locator("#workspace-reports");
    await expect(reportsWorkspace).toBeVisible();
    await expect(reportsWorkspace.getByText(/Is it safe to jog outdoors in Lagos today\?/i).first()).toBeVisible();
    await expect(reportsWorkspace.getByText("IN_CLOUD").first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("executes ON_DEVICE inference via PREFER_ON_DEVICE when Gemini Nano is available and reports ON_DEVICE badge", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page, {
      hybrid: {
        onDeviceMode: "downloadable",
      },
    });
    await page.goto("/");

    await page.getByTestId("nav-workspace-mission").click();
    const assistantSection = page.locator("#section-assistant");

    await assistantSection.getByRole("button", { name: /Initialize Local Gemini Nano/i }).click();
    await expect(assistantSection.getByTestId("local-model-init-notice")).toContainText(
      /initialized via model\.initializeDeviceModel/i
    );

    const input = page.locator("#atmosyn-assistant-input");
    await input.fill("Summarize Lagos PM2.5 conditions");
    await assistantSection.getByRole("button", { name: /Generate Insights/i }).click();

    const report = assistantSection.getByTestId("agent-investigation-report").first();
    await expect(report).toBeVisible({ timeout: 20000 });
    await expect(report.getByTestId("inference-source-badge")).toHaveText("ON_DEVICE");

    expect(pageErrors).toEqual([]);
  });

  test("discloses unconnected environmental domains without fabricating data", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page, {
      hybrid: {
        onDeviceMode: "unavailable",
      },
    });
    await page.goto("/");

    await page.getByTestId("nav-workspace-mission").click();
    const input = page.locator("#atmosyn-assistant-input");
    await input.fill("What is the rainfall, wind speed, and river water quality in Lagos?");
    await page.locator("#section-assistant").getByRole("button", { name: /Generate Insights/i }).click();

    const report = page.getByTestId("agent-investigation-report").first();
    await expect(report).toBeVisible({ timeout: 20000 });
    await expect(report.getByTestId("agent-unsupported-domain-notice")).toBeVisible();
    await expect(report.getByTestId("agent-unsupported-domain-notice")).toContainText(
      /Weather & Meteorological Telemetry/i
    );

    expect(pageErrors).toEqual([]);
  });

  test("does NOT block STEP 5 when Gemini Nano is downloadable (completes via IN_CLOUD without awaiting download)", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page, {
      hybrid: {
        onDeviceMode: "downloadable",
      },
    });
    // Override LanguageModel.create to hang forever if STEP 5 mistakenly invokes initializeDeviceModel()
    await page.addInitScript(() => {
      const lm = (window as unknown as { LanguageModel?: { create?: () => Promise<never> } })
        .LanguageModel;
      if (lm) {
        lm.create = () => new Promise<never>(() => {});
      }
    });

    await page.goto("/");
    await page.getByTestId("nav-workspace-mission").click();
    const assistantSection = page.locator("#section-assistant");

    // Verify Nano shows Downloadable
    await expect(assistantSection.getByTestId("local-model-status-pill")).toContainText(
      /Downloadable/i
    );

    // Submit directly WITHOUT clicking Initialize Local Gemini Nano -> must NOT hang, must complete IN_CLOUD
    await page.locator("#atmosyn-assistant-input").fill("Check Lagos air quality now");
    await assistantSection.getByRole("button", { name: /Generate Insights/i }).click();

    const report = assistantSection.getByTestId("agent-investigation-report").first();
    await expect(report).toBeVisible({ timeout: 15000 });
    await expect(report.getByTestId("inference-source-badge")).toHaveText("IN_CLOUD");
    await expect(report.getByTestId("agent-step-report")).toBeVisible();
    await expect(report.getByTestId("agent-step-explain")).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("falls back to IN_CLOUD when an available on-device Gemini Nano prompt times out", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page, {
      hybrid: {
        onDeviceMode: "available",
      },
    });
    await page.addInitScript(() => {
      (window as unknown as { __ATMOSYN_INFERENCE_TIMEOUT_MS__?: number }).__ATMOSYN_INFERENCE_TIMEOUT_MS__ = 1500;
      const lm = (
        window as unknown as {
          LanguageModel?: {
            create?: () => Promise<{
              prompt: () => Promise<never>;
              destroy: () => void;
            }>;
          };
        }
      ).LanguageModel;
      if (lm) {
        lm.create = async () => ({
          prompt: () => new Promise<never>(() => {}),
          destroy: () => {},
        });
      }
    });

    await page.goto("/");
    await page.getByTestId("nav-workspace-mission").click();
    const assistantSection = page.locator("#section-assistant");

    await page.locator("#atmosyn-assistant-input").fill("Evaluate Lagos PM2.5 risk");
    await assistantSection.getByRole("button", { name: /Generate Insights/i }).click();

    const report = assistantSection.getByTestId("agent-investigation-report").first();
    await expect(report).toBeVisible({ timeout: 15000 });
    await expect(report.getByTestId("inference-source-badge")).toHaveText("IN_CLOUD");

    expect(pageErrors).toEqual([]);
  });

  test("times out cleanly with a visible error and zero false reports when cloud inference hangs", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await installMockApi(page, {
      hybrid: {
        onDeviceMode: "unavailable",
      },
    });
    // Intercept Firebase AI Logic cloud calls and hold them open past the configured timeout
    await page.route(
      /https:\/\/(firebasevertexai|generativelanguage)\.googleapis\.com\/.*/i,
      async () => {
        await new Promise(() => {});
      }
    );
    await page.addInitScript(() => {
      (window as unknown as { __ATMOSYN_INFERENCE_TIMEOUT_MS__?: number }).__ATMOSYN_INFERENCE_TIMEOUT_MS__ = 1200;
    });

    await page.goto("/");
    await page.getByTestId("nav-workspace-mission").click();
    const assistantSection = page.locator("#section-assistant");

    await page.locator("#atmosyn-assistant-input").fill("Will Lagos AQI worsen tonight?");
    await assistantSection.getByRole("button", { name: /Generate Insights/i }).click();

    const alertBanner = assistantSection.locator('[role="alert"]');
    await expect(alertBanner).toBeVisible({ timeout: 15000 });
    await expect(alertBanner).toContainText(/Hybrid Inference Timed Out/i);
    await expect(assistantSection.getByTestId("agent-live-progress")).toHaveCount(0);
    await expect(assistantSection.getByTestId("agent-investigation-report")).toHaveCount(0);

    expect(pageErrors).toEqual([]);
  });

  test("cancels an active investigation via Cancel Investigation without starting cloud fallback or emitting false reports", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    let cloudCallsCount = 0;
    await installMockApi(page, {
      hybrid: {
        onDeviceMode: "available",
      },
    });
    await page.route(
      /https:\/\/(firebasevertexai|generativelanguage)\.googleapis\.com\/.*/i,
      async (route) => {
        cloudCallsCount += 1;
        await route.abort();
      }
    );
    await page.addInitScript(() => {
      const lm = (
        window as unknown as {
          LanguageModel?: {
            create?: () => Promise<{
              prompt: () => Promise<never>;
              destroy: () => void;
            }>;
          };
        }
      ).LanguageModel;
      if (lm) {
        lm.create = async () => ({
          prompt: () => new Promise<never>(() => {}),
          destroy: () => {},
        });
      }
    });

    await page.goto("/");
    await page.getByTestId("nav-workspace-mission").click();
    const assistantSection = page.locator("#section-assistant");

    await page.locator("#atmosyn-assistant-input").fill("Analyze Lagos air quality");
    await assistantSection.getByRole("button", { name: /Generate Insights/i }).click();

    const cancelBtn = assistantSection.getByTestId("cancel-investigation-btn");
    await expect(cancelBtn).toBeVisible({ timeout: 10000 });
    await cancelBtn.click();

    await expect(assistantSection.getByTestId("investigation-canceled-notice")).toBeVisible();
    await expect(assistantSection.getByTestId("agent-live-progress")).toHaveCount(0);
    await expect(assistantSection.locator('[role="alert"]')).toHaveCount(0);
    await expect(assistantSection.getByTestId("agent-investigation-report")).toHaveCount(0);
    expect(cloudCallsCount).toBe(0);

    expect(pageErrors).toEqual([]);
  });
});

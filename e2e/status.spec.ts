import { expect, test } from "@playwright/test";

test("an incident opens when a service fails and closes when it recovers", async ({ page, request }, testInfo) => {
  await page.goto("/");
  const status = page.getByTestId("service-status");
  const incidents = page.getByTestId("incident");

  await expect(status).toHaveText("Operational");
  await expect(page.getByTestId("day-bar")).toHaveCount(90);
  await expect(page.getByTestId("response-chart").locator("path.recharts-line-curve")).toHaveCount(2);
  await expect(incidents.first()).toBeVisible();
  const before = await incidents.count();

  await request.post("http://127.0.0.1:8799/control?up=false");
  await expect(status).toHaveText("Down");
  await expect(incidents).toHaveCount(before + 1);
  await expect(incidents.first()).toContainText("ongoing");

  await request.post("http://127.0.0.1:8799/control?up=true");
  await expect(status).toHaveText("Operational");
  await expect(incidents.first()).not.toContainText("ongoing");
  await expect(incidents).toHaveCount(before + 1);

  await page.getByTestId("day-bar").nth(75).hover();
  await page.screenshot({ path: testInfo.outputPath("page.png"), fullPage: true });
});

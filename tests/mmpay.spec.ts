import { test, expect, type Page } from "@playwright/test";

const API = "https://api.github.com/repos/codewiththiha/mareader/releases?per_page=30";

test.beforeEach(async ({ page }) => {
  await page.route(API, (route) => route.abort());
});

async function openMyanmar(page: Page) {
  await page.goto("/?support=local#/support", { waitUntil: "networkidle" });
  await expect(page.getByTestId("local-panel")).toBeVisible();
}

test("myanmar tab offers whole-kyat presets and a minimum", async ({ page }) => {
  await openMyanmar(page);
  await expect(page.getByTestId("preset-1000")).toBeVisible();
  await expect(page.getByTestId("preset-10000")).toBeVisible();
  const input = page.getByTestId("amount-input");
  await input.press("Control+a");
  await input.press("Backspace");
  await input.pressSequentially("999");
  await expect(page.getByTestId("minimum-warning")).toBeVisible();
  await expect(page.getByRole("button", { name: /Create payment/ })).toBeDisabled();
});

test("typing a decimal warns and drops the fraction", async ({ page }) => {
  await openMyanmar(page);
  const input = page.getByTestId("amount-input");
  await input.pressSequentially("5000.5");
  await expect(input).toHaveValue("5000");
  await expect(page.getByTestId("decimal-warning")).toBeVisible();
});

test("create shows the MMPay modal with a 15-minute timer", async ({ page }) => {
  await page.route("**/api/checkout", (route) =>
    route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        orderId: "MRTEST000000001",
        amount: 2500,
        status: "PENDING",
        qr: "00020101021226test"
      })
    })
  );
  await page.route("**/api/orders/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        orderId: "MRTEST000000001",
        amount: 2500,
        status: "PENDING",
        condition: "PRISTINE",
        transactionRefId: null,
        updatedAt: new Date().toISOString()
      })
    })
  );
  await openMyanmar(page);
  await page.getByTestId("preset-2500").click();
  await page.getByRole("button", { name: /Create payment/ }).click();
  const modal = page.getByTestId("payment-card");
  await expect(modal).toBeVisible();
  await expect(page.getByRole("button", { name: /Create payment/ })).toHaveCount(0);
  await expect(modal).toContainText("2,500 MMK");
  await expect(modal).toContainText("Waiting for payment");
  await expect(page.getByTestId("modal-timer")).toHaveText(/^1[45]:\d\d$/);
  await expect(page.getByTestId("modal-order")).toHaveText("MRTEST000000001");
  await expect(modal).not.toContainText("Payment powered by MyanMyanPay");
  await expect(page.getByTestId("payment-card").getByTestId("modal-timer")).toBeVisible();
});

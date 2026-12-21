// Sandbox tests: real donation Worker and MMPay sandbox.
// Skipped unless MMPAY_SECRET_KEY is set.
import { createHmac, randomBytes } from "node:crypto";
import { test, expect, type Page, type APIRequestContext } from "@playwright/test";

const SECRET = process.env.MMPAY_SECRET_KEY;
const WORKER = process.env.DONATION_API ?? "https://mmpay-webhook.kt007441.workers.dev";
const SAVED = "mareader-donation";
const ORIGIN = "http://localhost:4173";

test.describe.configure({ mode: "serial" });
test.skip(!SECRET, "set MMPAY_SECRET_KEY (sandbox) to run the sandbox tests");

// Sends a callback signed the way MMPay signs it: HMAC-SHA256 of "nonce.body".
async function sendCallback(
  request: APIRequestContext,
  payload: { orderId: string; status: string; amount: number; condition?: string },
  secret: string = SECRET!
) {
  const body = JSON.stringify({
    currency: "MMK",
    method: "QR",
    vendor: "KBZPay",
    condition: "PRESTINE",
    customMessage: "",
    vendorQrRefId: Date.now().toString(),
    transactionRefId: "",
    callbackUrl: "",
    ...payload
  });
  const nonce = randomBytes(8).toString("hex");
  const signature = createHmac("sha256", secret).update(`${nonce}.${body}`).digest("hex");
  const response = await request.post(`${WORKER}/webhooks/mmpay`, {
    headers: {
      "content-type": "application/json",
      "x-mmpay-nonce": nonce,
      "x-mmpay-signature": signature
    },
    data: body
  });
  return response.status();
}

async function orderStatus(request: APIRequestContext, orderId: string) {
  const response = await request.get(`${WORKER}/api/orders/${encodeURIComponent(orderId)}`, {
    headers: { origin: ORIGIN }
  });
  return (await response.json()) as { status: string; amount: number };
}

async function open(page: Page) {
  await page.goto("/?support=local#/support", { waitUntil: "networkidle" });
  await expect(page.getByTestId("local-panel")).toBeVisible();
}

async function pay(page: Page, preset: string) {
  await page.getByTestId(`preset-${preset}`).click();
  await page.getByTestId("create-payment").click();
  await expect(page.getByTestId("payment-card")).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId("modal-order")).toHaveText(/^MR[0-9A-F]{24}$/);
  return (await page.getByTestId("modal-order").innerText()).trim();
}

test("a signed SUCCESS callback settles a sandbox payment", async ({ page, request }) => {
  await open(page);
  const orderId = await pay(page, "1000");
  expect(await sendCallback(request, { orderId, status: "SUCCESS", amount: 1000 })).toBe(200);
  const card = page.getByTestId("payment-card");
  await expect(card).toContainText("Payment received", { timeout: 30000 });
  await expect(card).toContainText("1,000 MMK");
  await expect(card).toContainText(orderId);
  await page.getByTestId("payment-done").click();
  await expect(page.getByTestId("donate-form")).toBeVisible();
});

test("a callback with a wrong signature is refused and changes nothing", async ({
  page,
  request
}) => {
  await open(page);
  const orderId = await pay(page, "1000");
  expect(
    await sendCallback(request, { orderId, status: "SUCCESS", amount: 1000 }, "not-the-secret")
  ).toBe(401);
  expect((await orderStatus(request, orderId)).status).toBe("PENDING");
  await expect(page.getByTestId("payment-card")).not.toContainText("Payment received");
  await page.getByTestId("cancel-payment").click();
  await page.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(page.getByTestId("payment-card")).toContainText("Cancelled", { timeout: 30000 });
});

test("a SUCCESS with the wrong amount is flagged and not shown as paid", async ({
  page,
  request
}) => {
  await open(page);
  const orderId = await pay(page, "1000");
  expect(await sendCallback(request, { orderId, status: "SUCCESS", amount: 1500 })).toBe(200);
  await page.waitForTimeout(1500);
  expect((await orderStatus(request, orderId)).status).toBe("PENDING");
  await expect(page.getByTestId("payment-card")).not.toContainText("Payment received");
  await page.getByTestId("cancel-payment").click();
  await page.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(page.getByTestId("payment-card")).toContainText("Cancelled", { timeout: 30000 });
});

test("cancel closes a sandbox payment at MMPay", async ({ page, request }) => {
  await open(page);
  const orderId = await pay(page, "5000");
  await page.getByTestId("cancel-payment").click();
  await page.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(page.getByTestId("payment-card")).toContainText("Cancelled", { timeout: 30000 });
  expect((await orderStatus(request, orderId)).status).toBe("CANCELLED");
  await page.getByTestId("payment-done").click();
  await expect(page.getByTestId("donate-form")).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVED)).toBeNull();
});

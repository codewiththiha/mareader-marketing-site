import { test, expect, type Page } from "@playwright/test";

const API = "https://api.github.com/repos/codewiththiha/mareader/releases?per_page=30";
const SAVED = "mareader-donation";

interface Order {
  orderId: string;
  amount: number;
  status: string;
  transactionRefId: string | null;
}

interface Backend {
  orders: Map<string, Order>;
  byCheckout: Map<string, Order>;
  checkoutBodies: { checkoutId: string; amount: number }[];
  cancels: string[];
  hangCheckout: boolean;
  hangOrders: boolean;
  missingOrders: boolean;
  cancelFails: boolean;
  orderError: number | null;
  conflictCheckouts: number;
  checkoutErrors: { status: number; body: string; type?: string; retryAfter?: string } | null;
}

// A stateful stand-in for the donation server, so edge cases reproduce.
async function mockBackend(page: Page): Promise<Backend> {
  const backend: Backend = {
    orders: new Map(),
    byCheckout: new Map(),
    checkoutBodies: [],
    cancels: [],
    hangCheckout: false,
    hangOrders: false,
    missingOrders: false,
    cancelFails: false,
    orderError: null,
    conflictCheckouts: 0,
    checkoutErrors: null
  };
  let seq = 0;

  await page.route("**/api/checkout", async (route) => {
    const body = route.request().postDataJSON() as { checkoutId: string; amount: number };
    backend.checkoutBodies.push(body);
    if (backend.checkoutErrors) {
      const failure = backend.checkoutErrors;
      backend.checkoutErrors = null;
      await route.fulfill({
        status: failure.status,
        contentType: failure.type ?? "application/json",
        headers: failure.retryAfter ? { "retry-after": failure.retryAfter } : {},
        body: failure.body
      });
      return;
    }
    if (backend.conflictCheckouts > 0) {
      backend.conflictCheckouts -= 1;
      await route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ error: "order_exists" })
      });
      return;
    }
    let order = backend.byCheckout.get(body.checkoutId);
    if (!order) {
      seq += 1;
      order = {
        orderId: `MRTEST${String(seq).padStart(10, "0")}`,
        amount: body.amount,
        status: "PENDING",
        transactionRefId: null
      };
      backend.orders.set(order.orderId, order);
      backend.byCheckout.set(body.checkoutId, order);
    }
    if (backend.hangCheckout) return;
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        ...order,
        cancelToken: `ct-${order.orderId}`,
        qr: `00020101021226${order.orderId}`
      })
    });
  });

  await page.route("**/api/orders/**", async (route) => {
    const parts = new URL(route.request().url()).pathname.split("/");
    const orderId = decodeURIComponent(parts[3]);
    if (backend.hangOrders) return;
    if (backend.orderError !== null) {
      await route.fulfill({
        status: backend.orderError,
        contentType: "application/json",
        body: JSON.stringify({ error: "upstream_failed" })
      });
      return;
    }
    const order = backend.orders.get(orderId);
    if (!order || backend.missingOrders) {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ error: "not_found" })
      });
      return;
    }
    if (parts[4] === "cancel") {
      if (route.request().headers()["x-cancel-token"] !== `ct-${orderId}`) {
        await route.fulfill({ status: 403, contentType: "application/json", body: "{}" });
        return;
      }
      backend.cancels.push(orderId);
      if (backend.cancelFails) {
        await route.fulfill({ status: 502, contentType: "application/json", body: "{}" });
        return;
      }
      if (order.status === "PENDING") order.status = "CANCELLED";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ orderId, status: order.status })
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        orderId,
        amount: order.amount,
        status: order.status,
        condition: "PRISTINE",
        transactionRefId: order.transactionRefId,
        updatedAt: new Date().toISOString()
      })
    });
  });

  return backend;
}

async function open(page: Page) {
  await page.goto("/?support=local#/support", { waitUntil: "networkidle" });
  await expect(page.getByTestId("local-panel")).toBeVisible();
}

async function pay(page: Page, preset: string) {
  await page.getByTestId(`preset-${preset}`).click();
  await page.getByTestId("create-payment").click();
  await expect(page.getByTestId("payment-card")).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.route(API, (route) => route.abort());
});

test("the form enforces whole kyat and the minimum", async ({ page }) => {
  await mockBackend(page);
  await open(page);
  const input = page.getByTestId("amount-input");
  await input.pressSequentially("5000.5");
  await expect(input).toHaveValue("5000");
  await expect(page.getByTestId("decimal-warning")).toBeVisible();
  await input.press("Control+a");
  await input.press("Backspace");
  await input.pressSequentially("999");
  await expect(page.getByTestId("minimum-warning")).toBeVisible();
  await expect(page.getByTestId("create-payment")).toBeDisabled();
});

test("a payment shows the logo, QR, mandatory text and timer", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "10000");
  const card = page.getByTestId("payment-card");
  await expect
    .poll(() => card.locator("img.mp-logo").evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await expect(card.locator("svg[role=img]")).toBeVisible();
  await expect(card.getByTestId("mandatory-text")).toHaveText("PAYMENT POWERED BY MYANMYANPAY");
  await expect(page.getByTestId("modal-timer")).toHaveText(/^1[45]:\d\d$/);
  await expect(page.getByTestId("donate-form")).toHaveCount(0);
  await expect(card).not.toContainText("Payment powered by MyanMyanPay");
  const qr = await card.locator(".mp-qr").boundingBox();
  const text = await card.getByTestId("mandatory-text").boundingBox();
  expect(text!.y).toBeGreaterThanOrEqual(qr!.y + qr!.height - 1);
  expect(backend.checkoutBodies).toHaveLength(1);
});

test("a double click creates only one payment", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await page.getByTestId("preset-1000").click();
  await page.getByTestId("create-payment").dblclick();
  await expect(page.getByTestId("payment-card")).toBeVisible();
  await page.waitForTimeout(400);
  expect(backend.checkoutBodies).toHaveLength(1);
});

test("download saves the QR as a PNG", async ({ page }) => {
  await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download QR Code" }).click()
  ]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
});

test("a refresh restores the same payment without a second order", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "2500");
  const id = await page.getByTestId("modal-order").innerText();
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("modal-order")).toHaveText(id);
  expect(backend.checkoutBodies).toHaveLength(1);
  expect(backend.orders.size).toBe(1);
});

test("a refresh during preparation retries the same checkout", async ({ page }) => {
  const backend = await mockBackend(page);
  backend.hangCheckout = true;
  await open(page);
  await page.getByTestId("preset-5000").click();
  await page.getByTestId("create-payment").click();
  await expect.poll(() => backend.checkoutBodies.length).toBe(1);
  backend.hangCheckout = false;
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("modal-order")).toBeVisible();
  expect(backend.checkoutBodies).toHaveLength(2);
  expect(backend.checkoutBodies[1].checkoutId).toBe(backend.checkoutBodies[0].checkoutId);
  expect(backend.orders.size).toBe(1);
});

test("a settled payment shows a receipt until Done", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "5000");
  const orderId = await page.getByTestId("modal-order").innerText();
  const order = backend.orders.get(orderId)!;
  order.status = "SUCCESS";
  order.transactionRefId = "REF123456";
  const card = page.getByTestId("payment-card");
  await expect(card).toContainText("Payment received", { timeout: 15000 });
  await expect(card).toContainText("5,000 MMK");
  await expect(card).toContainText("REF123456");
  await expect(card).toContainText(orderId);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("payment-card")).toContainText("Payment received");
  await page.getByTestId("payment-done").click();
  await expect(page.getByTestId("donate-form")).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVED)).toBeNull();
});

test("cancel asks first and then closes the QR", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  await page.getByTestId("cancel-payment").click();
  await expect(page.getByText("Cancel this donation?")).toBeVisible();
  await page.getByRole("button", { name: "Keep donation" }).click();
  await expect(page.getByTestId("cancel-payment")).toBeVisible();
  await page.getByTestId("cancel-payment").click();
  await page.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(page.getByTestId("payment-card")).toContainText("Cancelled");
  expect(backend.cancels).toHaveLength(1);
  await page.getByTestId("payment-done").click();
  await expect(page.getByTestId("donate-form")).toBeVisible();
});

test("cancel confirmation buttons stay inside the card on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  const card = page.getByTestId("payment-card");
  await page.getByTestId("cancel-payment").click();
  const cardBox = await card.boundingBox();
  const keep = await page.getByRole("button", { name: "Keep donation" }).boundingBox();
  const confirm = await page.getByRole("button", { name: "Yes, cancel" }).boundingBox();
  expect(cardBox).not.toBeNull();
  expect(keep).not.toBeNull();
  expect(confirm).not.toBeNull();
  const bottom = cardBox!.y + cardBox!.height;
  for (const box of [keep!, confirm!]) {
    expect(box.x).toBeGreaterThanOrEqual(cardBox!.x);
    expect(box.x + box.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
    expect(box.y + box.height).toBeLessThanOrEqual(bottom);
  }
  expect(confirm!.y).toBeGreaterThanOrEqual(keep!.y + keep!.height);
});

test("a QR whose time ended while away is closed on return", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  await page.evaluate((key) => {
    const raw = JSON.parse(localStorage.getItem(key)!);
    raw.expiresAt = Date.now() - 1000;
    localStorage.setItem(key, JSON.stringify(raw));
  }, SAVED);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("payment-card")).toContainText("Expired", { timeout: 10000 });
  expect(backend.cancels).toHaveLength(1);
});

test("an unconfirmed close stays open as checking, then closes when MMPay reports it", async ({
  page
}) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  const orderId = await page.getByTestId("modal-order").innerText();
  backend.cancelFails = true;
  await page.evaluate((key) => {
    const raw = JSON.parse(localStorage.getItem(key)!);
    raw.expiresAt = Date.now() - 1000;
    localStorage.setItem(key, JSON.stringify(raw));
  }, SAVED);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("checking")).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId("payment-card")).not.toContainText("Expired");
  backend.cancelFails = false;
  backend.orders.get(orderId)!.status = "CANCELLED";
  await expect(page.getByTestId("payment-card")).toContainText("Expired", { timeout: 15000 });
});

test("a payment that finished during the last second is not shown as expired", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  const orderId = await page.getByTestId("modal-order").innerText();
  backend.orders.get(orderId)!.status = "SUCCESS";
  await page.evaluate((key) => {
    const raw = JSON.parse(localStorage.getItem(key)!);
    raw.expiresAt = Date.now() - 1000;
    localStorage.setItem(key, JSON.stringify(raw));
  }, SAVED);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("payment-card")).toContainText("Payment received", {
    timeout: 10000
  });
  expect(backend.cancels).toHaveLength(0);
});

test("the form stays hidden while a saved payment is checked", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  backend.hangOrders = true;
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("payment-card")).toBeVisible();
  await expect(page.getByTestId("donate-form")).toHaveCount(0);
  backend.hangOrders = false;
});

test("a payment that no longer exists is cleared with a notice", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  backend.missingOrders = true;
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("notice")).toContainText("couldn't find that payment");
  await expect(page.getByTestId("donate-form")).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVED)).toBeNull();
});

test("an empty transaction ref reads as awaiting payment, then none", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  const card = page.getByTestId("payment-card");
  await expect(page.getByTestId("modal-ref")).toHaveText("Awaiting payment");
  const orderId = await page.getByTestId("modal-order").innerText();
  const order = backend.orders.get(orderId)!;
  order.status = "SUCCESS";
  order.transactionRefId = "";
  await expect(card).toContainText("Payment received", { timeout: 10000 });
  await expect(page.getByTestId("modal-ref")).toHaveText("None");
  await expect(page.getByTestId("modal-ref")).not.toHaveText("Awaiting payment");
});

test("a blocked checkout response explains VPN guidance and keeps retry", async ({ page }) => {
  const backend = await mockBackend(page);
  backend.checkoutErrors = {
    status: 403,
    type: "text/html",
    body: "<!doctype html><html><body>Blocked</body></html>"
  };
  await open(page);
  await page.getByTestId("preset-5000").click();
  await page.getByTestId("create-payment").click();
  const notice = page.getByTestId("notice");
  await expect(notice).toContainText("VPN");
  await expect(notice).toContainText("Wi-Fi/mobile data");
  await expect(page.getByTestId("retry-banner")).toBeVisible();
  await expect(page.getByTestId("donate-form")).toBeVisible();
});

test("a rate limited checkout shows the wait from retry-after", async ({ page }) => {
  const backend = await mockBackend(page);
  backend.checkoutErrors = {
    status: 429,
    retryAfter: "120",
    body: JSON.stringify({ error: "rate_limited" })
  };
  await open(page);
  await page.getByTestId("preset-1000").click();
  await page.getByTestId("create-payment").click();
  const notice = page.getByTestId("notice");
  await expect(notice).toContainText("Too many payment attempts");
  await expect(notice).toContainText("Wait 120s");
  await expect(notice).toContainText("VPN");
});

test("a network failure during checkout gives VPN guidance", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await page.route("**/api/checkout", (route) => route.abort());
  await page.getByTestId("preset-1000").click();
  await page.getByTestId("create-payment").click();
  const notice = page.getByTestId("notice");
  await expect(notice).toContainText("Can't reach the payment server");
  await expect(notice).toContainText("VPN");
  expect(backend.checkoutBodies).toHaveLength(0);
});

test("a stale checkout conflict retries with a fresh checkout id", async ({ page }) => {
  const backend = await mockBackend(page);
  backend.conflictCheckouts = 1;
  await open(page);
  await page.getByTestId("preset-2500").click();
  await page.getByTestId("create-payment").click();
  await expect(page.getByTestId("payment-card")).toBeVisible();
  expect(backend.checkoutBodies).toHaveLength(2);
  expect(backend.checkoutBodies[1].checkoutId).not.toBe(backend.checkoutBodies[0].checkoutId);
  expect(backend.orders.size).toBe(1);
});

test("a failed status check offers guidance and recovers automatically", async ({ page }) => {
  const backend = await mockBackend(page);
  await open(page);
  await pay(page, "1000");
  const orderId = await page.getByTestId("modal-order").innerText();
  backend.orderError = 502;
  await expect(page.getByTestId("check-error")).toContainText("MyanMyanPay", {
    timeout: 10000
  });
  await expect(page.getByTestId("check-again")).toHaveCount(0);
  backend.orderError = null;
  backend.orders.get(orderId)!.status = "SUCCESS";
  backend.orders.get(orderId)!.transactionRefId = "REF-CHECK";
  await expect(page.getByTestId("payment-card")).toContainText("Payment received", {
    timeout: 10000
  });
  await expect(page.getByTestId("modal-ref")).toHaveText("REF-CHECK");
  await expect(page.getByTestId("check-error")).toHaveCount(0);
});

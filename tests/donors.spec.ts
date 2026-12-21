// Donor name and message; recording only after SUCCESS.
import { test, expect, type Page } from "@playwright/test";

const SHOTS = "/home/user/reports/donors";
const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 860 },
  { name: "mobile", width: 390, height: 844 }
];

interface Seen {
  posts: { orderId: string; name: string; message: string }[];
  donors: { name: string; message: string; amount: number; settledAt: number }[];
  orderStatus: string;
  failPosts: number;
}

// Mock donation server; the order stays PENDING until flipped to SUCCESS.
async function mockServer(page: Page, seed: Seen["donors"]): Promise<Seen> {
  const seen: Seen = { posts: [], donors: [...seed], orderStatus: "PENDING", failPosts: 0 };
  const orderId = "MRDONOR0000000001";

  await page.route("**/api/donors**", async (route) => {
    const req = route.request();
    if (req.method() === "POST") {
      const body = req.postDataJSON() as { orderId: string; name: string; message: string };
      if (seen.failPosts > 0) {
        seen.failPosts -= 1;
        await route.fulfill({
          status: 502,
          contentType: "application/json",
          body: JSON.stringify({ error: "donors_unavailable" })
        });
        return;
      }
      seen.posts.push(body);
      seen.donors.unshift({
        name: body.name,
        message: body.message,
        amount: 1000,
        settledAt: Date.now()
      });
      await route.fulfill({ status: 201, contentType: "application/json", body: '{"ok":true}' });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ donors: seen.donors.slice(0, 4) })
    });
  });

  await page.route("**/api/checkout", async (route) => {
    const body = route.request().postDataJSON() as { amount: number };
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        orderId,
        amount: body.amount,
        status: "PENDING",
        transactionRefId: null,
        cancelToken: `ct-${orderId}`,
        qr: `00020101021226${orderId}`
      })
    });
  });

  await page.route("**/api/orders/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        orderId,
        amount: 1000,
        status: seen.orderStatus,
        transactionRefId: seen.orderStatus === "SUCCESS" ? "TXN-MOCK-1" : null
      })
    });
  });
  return seen;
}

const SEED = [
  { name: "Aung Kyaw", message: "Keep building this!", amount: 5000, settledAt: 1_797_000_000_000 },
  { name: "", message: "", amount: 1000, settledAt: 1_796_900_000_000 },
  { name: "Su Su", message: "", amount: 2500, settledAt: 1_796_800_000_000 }
];

const CASES = [
  { id: "name-and-message", name: "Ma Hla", message: "Thank you for Mareader!" },
  { id: "name-only", name: "Ma Hla", message: "" },
  { id: "message-only", name: "", message: "Thank you for Mareader!" },
  { id: "neither", name: "", message: "" }
];

for (const vp of VIEWPORTS) {
  for (const c of CASES) {
    test(`${c.id} on ${vp.name} records only after SUCCESS`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.addInitScript(() => {
        if (!sessionStorage.getItem("seeded")) {
          localStorage.clear();
          sessionStorage.setItem("seeded", "1");
        }
      });
      const seen = await mockServer(page, SEED);

      await page.goto("/?support=local#/support");
      const panel = page.getByTestId("recent-donors");
      await expect(panel.getByTestId("recent-donor")).toHaveCount(3);
      await expect(panel.getByText("Anonymous")).toHaveCount(1);

      // Collapsed by default: only the amount field is visible.
      await expect(page.getByTestId("donor-fields")).toHaveCount(0);
      await page.getByTestId("preset-1000").click();
      await page.getByTestId("donor-toggle").click();
      if (c.name) await page.getByTestId("donor-name").fill(c.name);
      if (c.message) await page.getByTestId("donor-message").fill(c.message);
      await page.getByTestId("create-payment").click();

      await expect(page.getByTestId("modal-order")).toHaveText("MRDONOR0000000001");
      // Nothing is saved while the payment is open.
      await page.waitForTimeout(4500);
      expect(seen.posts).toHaveLength(0);

      seen.orderStatus = "SUCCESS";
      await expect(page.getByText("Payment received")).toBeVisible({ timeout: 15_000 });
      await expect.poll(() => seen.posts.length).toBe(1);
      expect(seen.posts[0]).toEqual({
        orderId: "MRDONOR0000000001",
        name: c.name,
        message: c.message
      });

      // The list reloads after the donor is recorded; wait for the new row.
      await expect(panel.getByTestId("recent-donor")).toHaveCount(4);
      await expect(panel.getByTestId("recent-donor").first()).toContainText(c.name || "Anonymous");
      await expect(panel.getByTestId("recent-donor").first()).toContainText(
        c.message || "1,000 MMK"
      );

      const shot = `${SHOTS}/${c.id}-${vp.name}.png`;
      await page.screenshot({ path: shot, fullPage: true });
    });
  }
}

test("name and message are remembered for the next donation", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.clear();
      sessionStorage.setItem("seeded", "1");
    }
  });
  await mockServer(page, SEED);
  await page.goto("/?support=local#/support");
  await page.getByTestId("donor-toggle").click();
  await page.getByTestId("donor-name").fill("Ma Hla");
  await page.getByTestId("donor-message").fill("Remember me");
  await page.reload();
  await page.getByTestId("donor-toggle").click();
  await expect(page.getByTestId("donor-name")).toHaveValue("Ma Hla");
  await expect(page.getByTestId("donor-message")).toHaveValue("Remember me");
});

test("the message is capped at its limit with a counter", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.clear();
      sessionStorage.setItem("seeded", "1");
    }
  });
  await mockServer(page, SEED);
  await page.goto("/?support=local#/support");
  await page.getByTestId("donor-toggle").click();
  await page.getByTestId("donor-message").fill("x".repeat(300));
  await expect(page.getByTestId("donor-message")).toHaveValue("x".repeat(140));
});

test("a failed donor save retries and a reload does not post it again", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.clear();
      sessionStorage.setItem("seeded", "1");
    }
  });
  const seen = await mockServer(page, SEED);
  seen.failPosts = 1;
  await page.goto("/?support=local#/support");
  await page.getByTestId("preset-1000").click();
  await page.getByTestId("donor-toggle").click();
  await page.getByTestId("donor-name").fill("Ma Hla");
  await page.getByTestId("create-payment").click();
  await expect(page.getByTestId("modal-order")).toBeVisible();
  seen.orderStatus = "SUCCESS";
  await expect(page.getByText("Payment received")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => seen.posts.length, { timeout: 10_000 }).toBe(1);
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("mareader-donation") ?? "{}")
  );
  expect(saved.donorRecorded).toBe(true);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  expect(seen.posts).toHaveLength(1);
});

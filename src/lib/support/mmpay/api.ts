// Typed calls to the MMPay donation Worker, which holds the MMPay keys.
const DONATION_API =
  (import.meta.env.VITE_DONATION_API as string | undefined) ??
  "https://mmpay-webhook.kt007441.workers.dev";
export type OrderStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED" | "CANCELLED" | "EXPIRED";

export interface Checkout {
  orderId: string;
  amount: number;
  status: OrderStatus;
  qr: string;
  // Proves this browser opened the order. Required to cancel it.
  cancelToken: string;
}

export interface OrderState {
  orderId: string;
  amount: number;
  status: OrderStatus;
  transactionRefId: string | null;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string
  ) {
    super(code);
  }
}

// Stalled requests are abandoned so the page never waits forever.
async function call<T>(path: string, init: RequestInit = {}, timeoutMs = 10_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${DONATION_API}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { "content-type": "application/json", ...(init.headers as Record<string, string>) }
    });
    const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) throw new ApiError(response.status, String(body.error ?? "request_failed"));
    return body as T;
  } finally {
    clearTimeout(timer);
  }
}

// The checkout id makes retries safe: the same id returns the same order.
export function createCheckout(checkoutId: string, amount: number): Promise<Checkout> {
  return call<Checkout>(
    "/api/checkout",
    { method: "POST", body: JSON.stringify({ checkoutId, amount }) },
    15_000
  );
}

export function getOrder(orderId: string): Promise<OrderState> {
  return call<OrderState>(`/api/orders/${encodeURIComponent(orderId)}`);
}

export function cancelOrder(
  orderId: string,
  cancelToken: string
): Promise<{ orderId: string; status: OrderStatus }> {
  return call(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: "POST",
    headers: { "x-cancel-token": cancelToken }
  });
}

export interface RecentDonor {
  name: string;
  message: string;
  amount: number;
  settledAt: number;
}

// Public list of paid donors, newest first. Empty when the service has none.
export async function getDonors(): Promise<RecentDonor[]> {
  try {
    const data = await call<{ donors: RecentDonor[] }>("/api/donors?limit=20");
    return data.donors ?? [];
  } catch {
    return [];
  }
}

// Sent only after the payment is confirmed SUCCESS; the Worker checks it again.
export function recordDonor(
  orderId: string,
  donor: { name: string; message: string }
): Promise<void> {
  return call<unknown>("/api/donors", {
    method: "POST",
    body: JSON.stringify({ orderId, name: donor.name, message: donor.message })
  }).then(() => undefined);
}

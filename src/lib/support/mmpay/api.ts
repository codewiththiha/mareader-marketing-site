// Typed calls to the MMPay donation Worker, proxied through /api on the site.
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

export type ApiErrorKind = "http" | "network" | "timeout" | "blocked" | "bad_response";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly kind: ApiErrorKind = "http",
    readonly retryAfter?: number
  ) {
    super(code);
    this.name = "ApiError";
  }
}

function retryAfterOf(response: Response, body: Record<string, unknown>): number | undefined {
  const header = response.headers.get("retry-after")?.trim();
  if (header && /^\d+$/.test(header)) return Number(header);
  return typeof body.retryAfter === "number" ? body.retryAfter : undefined;
}

// Stalled requests are abandoned so the page never waits forever.
async function call<T>(path: string, init: RequestInit = {}, timeoutMs = 10_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = {
      ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
      ...(init.headers as Record<string, string> | undefined)
    };
    let response: Response;
    let text: string;
    try {
      response = await fetch(path, {
        ...init,
        signal: controller.signal,
        headers
      });
      text = await response.text();
    } catch (err) {
      if (controller.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
        throw new ApiError(0, "timeout", "timeout");
      }
      throw new ApiError(0, "network", "network");
    }
    const trimmed = text.trim();
    const body: Record<string, unknown> = {};
    if (trimmed) {
      let parsed: unknown;
      let ok = true;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        ok = false;
      }
      if (!ok) {
        const html = /^<(!doctype|html|head|body|script)/i.test(trimmed);
        if (response.ok || html) {
          throw new ApiError(
            response.status,
            html ? "blocked_response" : "bad_response",
            html ? "blocked" : "bad_response"
          );
        }
      } else if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        Object.assign(body, parsed as Record<string, unknown>);
      } else if (response.ok) {
        throw new ApiError(response.status, "bad_response", "bad_response");
      }
    }
    if (!response.ok) {
      throw new ApiError(
        response.status,
        String(body.error ?? "request_failed"),
        "http",
        retryAfterOf(response, body)
      );
    }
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
    20_000
  );
}

export function getOrder(orderId: string, waitSeconds = 0): Promise<OrderState> {
  const query =
    waitSeconds > 0 ? `?wait=${Math.min(Math.max(Math.round(waitSeconds), 0), 20)}` : "";
  return call<OrderState>(
    `/api/orders/${encodeURIComponent(orderId)}${query}`,
    {},
    waitSeconds > 0 ? waitSeconds * 1000 + 10_000 : 10_000
  );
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

// Newest paid donors, at most four. Empty when there are none.
export async function getDonors(): Promise<RecentDonor[]> {
  try {
    const data = await call<{ donors: RecentDonor[] }>("/api/donors?limit=4");
    return (data.donors ?? []).slice(0, 4);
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

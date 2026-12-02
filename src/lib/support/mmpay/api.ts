// Typed calls to the donation server, which holds the MMPay token.
export type OrderStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED" | "CANCELLED" | "EXPIRED";

export interface Checkout {
  orderId: string;
  amount: number;
  status: OrderStatus;
  qr: string;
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

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers }
  });
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new ApiError(response.status, String(body.error ?? "request_failed"));
  return body as T;
}

export function createCheckout(checkoutId: string, amount: number): Promise<Checkout> {
  return call<Checkout>("/api/checkout", {
    method: "POST",
    body: JSON.stringify({ checkoutId, amount })
  });
}

export function getOrder(orderId: string): Promise<OrderState> {
  return call<OrderState>(`/api/orders/${encodeURIComponent(orderId)}`);
}

export function cancelOrder(orderId: string): Promise<{ orderId: string; status: OrderStatus }> {
  return call(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method: "POST" });
}

// session — the one open Support payment: create, restore, watch, settle, close
import { SvelteSet } from "svelte/reactivity";
import {
  ApiError,
  cancelOrder,
  createCheckout,
  getOrder,
  recordDonor,
  type OrderStatus
} from "./api";
import type { Donor } from "./amount";
import { TIMER_SECONDS } from "./amount";
import {
  clearDonation,
  clearIntent,
  loadDonation,
  loadIntent,
  saveDonation,
  saveIntent,
  type Donation,
  type Intent
} from "./storage";

export type Phase = "loading" | "idle" | "creating" | "pending" | "final";

export const FINAL_STATUSES: OrderStatus[] = [
  "SUCCESS",
  "FAILED",
  "REFUNDED",
  "CANCELLED",
  "EXPIRED"
];

const PREP_TRIES = 6;
const PREP_WAIT_MS = 2000;
const CLOSE_TRIES = 3;

export const session = $state({
  phase: "loading" as Phase,
  donation: null as Donation | null,
  retryAmount: null as number | null,
  notice: "",
  warning: "",
  checkError: "",
  now: Date.now(),
  busy: false,
  checking: false,
  failures: 0,
  online: true,
  // bumped once a donor row is recorded, so the recent list reloads
  donorsVersion: 0
});

let refreshing = false;
let expiring = false;
let started = false;
const donorPosts = new SvelteSet<string>();

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

function newCheckoutId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function remainingSeconds(): number {
  const d = session.donation;
  if (!d) return 0;
  return Math.max(0, Math.ceil((d.expiresAt - session.now) / 1000));
}

function begin(d: Donation): void {
  session.donation = d;
  session.phase = d.status === "PENDING" ? "pending" : "final";
  session.busy = false;
  session.checking = false;
  session.retryAmount = null;
  session.notice = "";
  session.warning = "";
  session.checkError = "";
  session.failures = 0;
  session.now = Date.now();
  saveDonation(d);
  clearIntent();
}

function markDonorRecorded(orderId: string): void {
  session.donorsVersion += 1;
  const current = session.donation;
  if (!current || current.orderId !== orderId) return;
  const next = { ...current, donorRecorded: true };
  session.donation = next;
  saveDonation(next);
}

// Donor details are sent only once the payment is confirmed SUCCESS.
function recordDonation(d: Donation, attempt = 0): void {
  if (d.status !== "SUCCESS" || !d.donor || d.donorRecorded) return;
  if (donorPosts.has(d.orderId)) return;
  donorPosts.add(d.orderId);
  recordDonor(d.orderId, d.donor)
    .then(() => markDonorRecorded(d.orderId))
    .catch((err) => {
      if (err instanceof ApiError && err.status === 409 && err.code === "already_recorded") {
        markDonorRecorded(d.orderId);
        return;
      }
      if (attempt < 3) {
        const wait = [2000, 5000, 10000][attempt];
        setTimeout(() => {
          const current = session.donation;
          if (current?.orderId === d.orderId && current.status === "SUCCESS") {
            recordDonation(current, attempt + 1);
          }
        }, wait);
      }
    })
    .finally(() => donorPosts.delete(d.orderId));
}

function settle(status: OrderStatus, ref: string | null): void {
  const d = session.donation;
  if (!d || d.status !== "PENDING") return;
  begin({ ...d, status, transactionRefId: ref || d.transactionRefId, settledAt: Date.now() });
  const settled = session.donation;
  if (settled) recordDonation(settled);
}

function idle(notice: string, retryAmount: number | null = null): void {
  session.donation = null;
  session.phase = "idle";
  session.busy = false;
  session.notice = notice;
  session.retryAmount = retryAmount;
}

function forget(notice: string): void {
  clearDonation();
  clearIntent();
  idle(notice);
  session.warning = "";
  session.failures = 0;
}

function pollProblem(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.kind === "timeout") {
      return "Checking the payment timed out. Trying again. Use a VPN or switch Wi-Fi/mobile data if it keeps happening.";
    }
    if (err.kind === "network" || err.kind === "blocked" || err.kind === "bad_response") {
      return "Can't reach the payment service from this network. In Myanmar, some ISPs block payment services, so try a VPN or switch to Wi-Fi/mobile data. Retrying automatically.";
    }
    if (err.status === 502) {
      return "MyanMyanPay didn't respond just now. Retrying automatically.";
    }
    if (err.status === 429) {
      return "Too many checks from your network. Waiting a moment before trying again.";
    }
  }
  return "Couldn't check the payment just now. Retrying automatically.";
}

function prepareNotice(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.kind === "timeout") {
      return "The payment server timed out. Try a VPN or switch Wi-Fi/mobile data, then Retry. Retrying reuses the same payment, so no duplicate is created.";
    }
    if (err.kind === "network" || err.kind === "blocked" || err.kind === "bad_response") {
      return "Can't reach the payment server from this network. In Myanmar, some ISPs block payment services, so try a VPN or switch to Wi-Fi/mobile data, then Retry. No duplicate payment will be created.";
    }
    if (err.status === 429) {
      const wait = err.retryAfter ? ` Wait ${err.retryAfter}s` : " Wait a few minutes";
      return `Too many payment attempts from your network.${wait}, or switch Wi-Fi/mobile data or a VPN, then Retry.`;
    }
    if (err.status === 502) {
      return "MyanMyanPay didn't respond. Check your connection or turn on a VPN, then Retry. No duplicate payment will be created.";
    }
    if (err.status === 503) {
      return "Donations aren't available right now. Please try again later.";
    }
  }
  return "Connection problem. Retry reuses the same payment, so no duplicate is created. If it keeps failing, try a VPN or switch networks.";
}

// Retries reuse the saved checkout id, so the server returns the same order.
async function prepare(intent: Intent, attempt = 1): Promise<void> {
  saveIntent(intent);
  session.phase = "creating";
  session.busy = true;
  session.retryAmount = null;
  session.notice = attempt > 1 ? "Still preparing your QR…" : "";
  try {
    const data = await createCheckout(intent.checkoutId, intent.amount);
    if (data.status !== "PENDING") {
      clearIntent();
      idle("That payment was already closed. You can start a new one.");
      return;
    }
    begin({
      checkoutId: intent.checkoutId,
      orderId: data.orderId,
      amount: data.amount,
      qr: data.qr,
      cancelToken: data.cancelToken,
      expiresAt: Date.now() + TIMER_SECONDS * 1000,
      status: "PENDING",
      transactionRefId: null,
      settledAt: null,
      donor: intent.donor
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 400) {
      clearIntent();
      idle("Check the amount: whole kyat, at least 1,000 MMK.");
      return;
    }
    if (err instanceof ApiError && err.code === "checkout_in_progress" && attempt < PREP_TRIES) {
      setTimeout(() => void prepare(intent, attempt + 1), PREP_WAIT_MS);
      return;
    }
    if (err instanceof ApiError && err.code === "order_exists" && attempt < PREP_TRIES) {
      clearIntent();
      void prepare({ ...intent, checkoutId: newCheckoutId() }, attempt + 1);
      return;
    }
    idle(prepareNotice(err), intent.amount);
  }
}

export function create(amount: number, donor?: Donor): void {
  if (session.phase !== "idle" || session.busy) return;
  const open = loadDonation();
  if (open?.status === "PENDING") {
    begin(open);
    return;
  }
  const intent = loadIntent() ?? { checkoutId: newCheckoutId(), amount, donor };
  void prepare(intent);
}

// Long-polls while open, so a webhook updates the page right away.
export async function watch(stop: () => boolean): Promise<void> {
  while (!stop() && session.phase === "pending" && session.donation?.status === "PENDING") {
    const d = session.donation;
    if (!d) return;
    const startedAt = Date.now();
    try {
      const order = await getOrder(d.orderId, 8);
      if (stop() || session.donation?.orderId !== d.orderId || session.phase !== "pending") return;
      session.failures = 0;
      session.checkError = "";
      if (order.status !== "PENDING") {
        const timedOut = remainingSeconds() === 0;
        const status = order.status === "CANCELLED" && timedOut ? "EXPIRED" : order.status;
        settle(status, order.transactionRefId);
        return;
      }
      if (session.donation && order.transactionRefId !== session.donation.transactionRefId) {
        session.donation = { ...session.donation, transactionRefId: order.transactionRefId };
        saveDonation(session.donation);
      }
      if (Date.now() - startedAt < 1000) await pause(1500);
    } catch (err) {
      if (stop() || session.donation?.orderId !== d.orderId) return;
      if (err instanceof ApiError && err.status === 404) {
        forget("We couldn't find that payment, so it was cleared. You can start a new one.");
        return;
      }
      session.failures += 1;
      session.checkError = pollProblem(err);
      await pause(Math.min(1500 * 2 ** Math.min(session.failures - 1, 2), 6000));
    }
  }
}

export async function refresh(): Promise<void> {
  const d = session.donation;
  if (!d || d.status !== "PENDING" || refreshing) return;
  refreshing = true;
  try {
    const order = await getOrder(d.orderId);
    session.failures = 0;
    session.checkError = "";
    if (order.status !== "PENDING") {
      // A timer that ran out and was then closed at MMPay reads as expired.
      const timedOut = remainingSeconds() === 0;
      const status = order.status === "CANCELLED" && timedOut ? "EXPIRED" : order.status;
      settle(status, order.transactionRefId);
      return;
    }
    if (session.donation && order.transactionRefId !== session.donation.transactionRefId) {
      session.donation = { ...session.donation, transactionRefId: order.transactionRefId };
      saveDonation(session.donation);
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      forget("We couldn't find that payment, so it was cleared. You can start a new one.");
    } else {
      session.failures += 1;
      session.checkError = pollProblem(err);
    }
  } finally {
    refreshing = false;
  }
}

// The order is checked first, so a payment made at the last second still wins.
export async function expire(): Promise<void> {
  const d = session.donation;
  if (!d || d.status !== "PENDING" || expiring) return;
  expiring = true;
  try {
    let ref = d.transactionRefId;
    try {
      const order = await getOrder(d.orderId);
      ref = order.transactionRefId;
      if (order.status !== "PENDING") {
        settle(order.status, ref);
        return;
      }
    } catch {
      // the close attempt below decides the outcome
    }
    let closed: OrderStatus | null = null;
    for (let i = 0; i < CLOSE_TRIES && closed === null; i++) {
      try {
        closed = (await cancelOrder(d.orderId, d.cancelToken)).status;
      } catch {
        await pause(1000);
      }
    }
    if (closed !== null && closed !== "PENDING" && closed !== "CANCELLED") {
      settle(closed, ref);
      return;
    }
    if (closed === "CANCELLED") {
      settle("EXPIRED", ref);
      return;
    }
    // Unconfirmed close: keep it open and let watching decide.
    session.checking = true;
  } finally {
    expiring = false;
  }
}

export async function cancel(): Promise<void> {
  const d = session.donation;
  if (!d || d.status !== "PENDING" || session.busy) return;
  session.busy = true;
  try {
    const result = await cancelOrder(d.orderId, d.cancelToken);
    if (FINAL_STATUSES.includes(result.status)) settle(result.status, d.transactionRefId);
    else await refresh();
  } catch {
    session.notice = "Couldn't cancel just now. Try again.";
    await refresh();
  } finally {
    session.busy = false;
  }
}

export function done(): void {
  if (session.phase === "final") forget("");
}

async function restore(): Promise<void> {
  const d = loadDonation();
  if (d) {
    begin(d);
    if (d.status !== "PENDING") {
      if (session.donation) recordDonation(session.donation);
      return;
    }
    if (d.expiresAt <= Date.now()) return expire();
    return refresh();
  }
  const intent = loadIntent();
  if (intent) {
    session.retryAmount = intent.amount;
    return prepare(intent);
  }
  idle("");
}

// Another tab changed the saved payment, so this tab follows it.
function sync(): void {
  const d = loadDonation();
  if (!d) {
    if (session.donation && session.phase !== "creating") forget("");
    return;
  }
  const current = session.donation;
  if (!current || d.orderId !== current.orderId || d.status !== current.status) begin(d);
}

export function start(): () => void {
  const onVisible = () => {
    if (document.visibilityState !== "visible") return;
    session.now = Date.now();
    if (session.phase !== "pending") return;
    if (remainingSeconds() === 0) void expire();
    else void refresh();
  };
  const onOnline = () => {
    session.online = true;
    if (session.donation) recordDonation(session.donation);
    void refresh();
  };
  const onOffline = () => {
    session.online = false;
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === "mareader-donation" || event.key === "mareader-checkout-intent") sync();
  };
  session.online = navigator.onLine;
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  window.addEventListener("storage", onStorage);
  if (!started) {
    started = true;
    void restore();
  }
  return () => {
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
    window.removeEventListener("storage", onStorage);
  };
}

<script lang="ts">
  // MmpayPanel — donate in kyat, one open MMPay payment at a time
  import { onMount } from "svelte";
  import DonateForm from "./DonateForm.svelte";
  import PaymentCard from "./PaymentCard.svelte";
  import { ApiError, cancelOrder, createCheckout, getOrder, type OrderStatus } from "./api";
  import { clearActive, loadActive, saveActive, type ActiveDonation } from "./storage";
  import { TIMER_SECONDS } from "./amount";
  import "./mmpay.css";

  const FINAL: OrderStatus[] = ["SUCCESS", "FAILED", "REFUNDED", "CANCELLED", "EXPIRED"];

  let active = $state<ActiveDonation | null>(null);
  let status = $state<OrderStatus>("PENDING");
  let transactionRefId = $state<string | null>(null);
  let busy = $state(false);
  let notice = $state("");
  let now = $state(Date.now());
  let expiring = false;

  const pending = $derived(active !== null && status === "PENDING");
  const FINAL_MESSAGES: Partial<Record<OrderStatus, string>> = {
    SUCCESS: "Thank you. Your support keeps Mareader going.",
    FAILED: "The payment did not go through. You can try again.",
    REFUNDED: "This payment was refunded.",
    CANCELLED: "This donation was cancelled.",
    EXPIRED: "This QR has expired. Create a new payment for a fresh one."
  };
  const remaining = $derived(active ? Math.max(0, Math.ceil((active.expiresAt - now) / 1000)) : 0);

  onMount(() => {
    void restore();
  });

  // Ticks the clock and polls the backend while a donation is waiting.
  $effect(() => {
    if (!pending) return;
    const tick = setInterval(() => (now = Date.now()), 1000);
    const poll = setInterval(() => void refresh(), 4000);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  });

  $effect(() => {
    if (pending && remaining === 0) void expire();
  });

  function newCheckoutId(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  function begin(donation: ActiveDonation) {
    active = donation;
    status = "PENDING";
    transactionRefId = null;
    now = Date.now();
    saveActive(donation);
  }

  // Ends the open payment: the form returns and the outcome shows above it.
  function settle(next: OrderStatus) {
    status = next;
    notice = FINAL_MESSAGES[next] ?? "";
    active = null;
    clearActive();
  }

  async function restore() {
    const saved = loadActive();
    if (!saved) return;
    try {
      const order = await getOrder(saved.orderId);
      if (order.status !== "PENDING") {
        clearActive();
        return;
      }
      begin(saved);
    } catch {
      notice = "Could not reach the payment service. Refresh to try again.";
    }
  }

  async function create(amount: number) {
    busy = true;
    notice = "";
    try {
      const checkoutId = newCheckoutId();
      const data = await createCheckout(checkoutId, amount);
      begin({
        checkoutId,
        orderId: data.orderId,
        amount: data.amount,
        qr: data.qr,
        expiresAt: Date.now() + TIMER_SECONDS * 1000
      });
    } catch (err) {
      notice = describe(err);
    } finally {
      busy = false;
    }
  }

  async function refresh() {
    if (!active) return;
    try {
      const order = await getOrder(active.orderId);
      transactionRefId = order.transactionRefId;
      if (FINAL.includes(order.status) && order.status !== "PENDING") settle(order.status);
    } catch {
      // the next tick retries
    }
  }

  // Cancels at MMPay so a late payment cannot land on an expired QR.
  async function expire() {
    if (!active || expiring) return;
    expiring = true;
    const orderId = active.orderId;
    try {
      const order = await getOrder(orderId);
      if (order.status !== "PENDING") return settle(order.status);
      await cancelOrder(orderId);
    } catch {
      // MMPay may have closed the order already
    }
    settle("EXPIRED");
  }

  async function cancel() {
    if (!active) return;
    busy = true;
    try {
      await cancelOrder(active.orderId);
      settle("CANCELLED");
    } catch {
      await refresh();
      notice = "Could not cancel just now. Try again.";
    } finally {
      busy = false;
    }
  }

  function describe(err: unknown): string {
    if (err instanceof ApiError) {
      if (err.code === "checkout_in_progress") return "Your QR is still being prepared. Try again.";
      if (err.status === 400) return "Check the amount: whole kyat, at least 1,000 MMK.";
      return "Could not create the payment. Try again.";
    }
    return "Could not reach the payment service. Try again.";
  }
</script>

<div class="mmpay" data-testid="mmpay-panel">
  {#if pending && active}
    <PaymentCard
      amount={active.amount}
      orderId={active.orderId}
      qr={active.qr}
      {status}
      {transactionRefId}
      {remaining}
      {busy}
      onCancel={cancel}
    />
  {:else}
    <DonateForm {busy} onCreate={create} />
  {/if}

  {#if notice}
    <p class="mp-notice" role="status" data-testid="notice">{notice}</p>
  {/if}
</div>

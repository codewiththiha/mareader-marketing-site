<script lang="ts">
  // PaymentCard — the pending donation in place of the amount form
  import Qr from "@/lib/components/Qr.svelte";
  import { formatMMK } from "./amount";
  import type { OrderStatus } from "./api";

  let {
    amount,
    orderId,
    qr,
    status,
    transactionRefId,
    remaining,
    busy,
    onCancel
  }: {
    amount: number;
    orderId: string;
    qr: string;
    status: OrderStatus;
    transactionRefId: string | null;
    remaining: number;
    busy: boolean;
    onCancel: () => void;
  } = $props();

  const LABELS: Record<OrderStatus, string> = {
    PENDING: "Waiting for payment",
    SUCCESS: "Payment received",
    FAILED: "Payment failed",
    REFUNDED: "Refunded",
    CANCELLED: "Cancelled",
    EXPIRED: "Expired"
  };

  let frame = $state<HTMLDivElement | null>(null);
  const clock = $derived(
    `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`
  );

  function download() {
    const svg = frame?.querySelector("svg");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg).replaceAll("currentColor", "#1d1a15");
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `mareader-${orderId}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  }
</script>

<section class="card mp-donate mp-pay" aria-labelledby="pay-title" data-testid="payment-card">
  <div class="mp-pay-head">
    <div>
      <p class="mp-label" id="pay-title">Mareader donation</p>
      <p class="mp-amount" data-testid="modal-amount">{formatMMK(amount)}</p>
    </div>
    <span class="badge" data-testid="modal-status">
      <span class="mp-dot" aria-hidden="true"></span>{LABELS[status]}
    </span>
  </div>

  <div class="mp-qr-wrap">
    <div class="mp-qr" bind:this={frame}>
      <Qr value={qr} size={232} label="MMQR code for this donation" />
    </div>
    <p class="mp-hint mp-center">Scan with any MMQR banking app</p>
  </div>

  <div class="mp-timer-block">
    <p class="mp-label">Time left</p>
    <p class="mp-timer" data-testid="modal-timer">{clock}</p>
  </div>

  <div class="mp-rows">
    <div class="mp-row">
      <span>Donation ID</span>
      <code data-testid="modal-order">{orderId}</code>
    </div>
    <div class="mp-row">
      <span>MMQR Ref No</span>
      <code>{transactionRefId ?? "Awaiting payment"}</code>
    </div>
  </div>

  <div class="mp-actions">
    <button type="button" class="btn-primary" onclick={download}>Download QR Code</button>
    <button
      type="button"
      class="btn-ghost"
      onclick={onCancel}
      disabled={busy}
      data-testid="cancel-payment"
    >
      {busy ? "Cancelling…" : "Cancel donation"}
    </button>
  </div>
</section>

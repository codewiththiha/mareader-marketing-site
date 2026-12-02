<script lang="ts">
  // PaymentModal — the MMQR payment card: QR, timer, status, download, cancel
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
    onClose,
    onCancel
  }: {
    amount: number;
    orderId: string;
    qr: string;
    status: OrderStatus;
    transactionRefId: string | null;
    remaining: number;
    busy: boolean;
    onClose: () => void;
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
  const FINAL_MESSAGES: Partial<Record<OrderStatus, string>> = {
    SUCCESS: "Thank you. Your support keeps Mareader going.",
    FAILED: "The payment did not go through. You can start a new donation.",
    REFUNDED: "This payment was refunded.",
    CANCELLED: "This donation was cancelled.",
    EXPIRED: "This QR has expired. Start a new donation to get a fresh one."
  };
  const LOGO = `${import.meta.env.BASE_URL}mmqr-logo.png`;

  let frame = $state<HTMLDivElement | null>(null);
  const isPending = $derived(status === "PENDING");
  const clock = $derived(
    `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`
  );

  // Moves the overlay to <body>, clear of animated ancestors.
  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return {
      destroy() {
        node.remove();
      }
    };
  }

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

  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape") onClose();
  }
</script>

<svelte:window onkeydown={onKey} />

<div
  class="mmpay mp-overlay"
  role="presentation"
  use:portal
  onclick={(e) => e.target === e.currentTarget && onClose()}
>
  <div
    class="card mp-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="pay-title"
    data-testid="payment-modal"
  >
    <div class="mp-modal-head">
      <img class="mp-logo" src={LOGO} alt="MMQR" />
      <button type="button" class="mp-close" onclick={onClose} aria-label="Close">
        <span aria-hidden="true">×</span>
      </button>
    </div>

    <div class="mp-split" class:solo={!isPending}>
      {#if isPending}
        <div class="mp-side">
          <div class="mp-qr" bind:this={frame}>
            <Qr value={qr} size={232} label="MMQR code for this donation" />
          </div>
          <p class="mp-hint mp-center">Scan with any MMQR banking app</p>
          <span class="badge" data-testid="modal-timer" aria-live="off">Time left {clock}</span>
        </div>
      {/if}

      <div class="mp-info">
        <div>
          <p class="mp-label" id="pay-title">Mareader donation</p>
          <p class="mp-amount" data-testid="modal-amount">{formatMMK(amount)}</p>
        </div>

        <span class="badge" data-testid="modal-status">
          <span class="mp-dot" aria-hidden="true"></span>{LABELS[status]}
        </span>

        {#if !isPending}
          <p class="mp-done" data-testid="modal-message">{FINAL_MESSAGES[status] ?? ""}</p>
        {/if}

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
          {#if isPending}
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
          {:else}
            <button type="button" class="btn-ghost" onclick={onClose}>Close</button>
          {/if}
        </div>
      </div>
    </div>
  </div>
</div>

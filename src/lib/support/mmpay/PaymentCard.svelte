<script lang="ts">
  // PaymentCard — the open payment with its QR and timer, or its receipt
  import MmqrCode from "./MmqrCode.svelte";
  import { formatMMK } from "./amount";
  import type { OrderStatus } from "./api";
  import type { Donation } from "./storage";

  let {
    donation,
    left,
    online,
    failures,
    busy,
    checking,
    checkError,
    onCancel,
    onCheck,
    onDone
  }: {
    donation: Donation;
    left: number;
    online: boolean;
    failures: number;
    busy: boolean;
    checking: boolean;
    checkError: string;
    onCancel: () => void;
    onCheck: () => Promise<void>;
    onDone: () => void;
  } = $props();

  const LOGO = `${import.meta.env.BASE_URL}mmqr-logo.png`;

  const LABELS: Record<OrderStatus, string> = {
    PENDING: "Waiting for payment",
    SUCCESS: "Payment received",
    FAILED: "Payment failed",
    REFUNDED: "Refunded",
    CANCELLED: "Cancelled",
    EXPIRED: "Expired"
  };

  const OUTCOMES: Record<OrderStatus, string> = {
    PENDING: "",
    SUCCESS: "Thank you. Your support keeps Mareader going.",
    FAILED: "The payment did not go through. You can start a new donation.",
    REFUNDED: "This payment was refunded.",
    CANCELLED: "This donation was cancelled and its QR is closed.",
    EXPIRED: "The 15-minute window ended, so this QR is closed."
  };

  let frame = $state<HTMLDivElement | null>(null);
  let outcome = $state<HTMLElement | null>(null);
  let confirming = $state(false);
  let checkingNow = $state(false);

  const pending = $derived(donation.status === "PENDING");
  const ref = $derived(donation.transactionRefId?.trim() || null);
  const clock = $derived(
    `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`
  );
  const low = $derived(pending && left <= 60);
  const settled = $derived(
    donation.settledAt === null
      ? ""
      : new Date(donation.settledAt).toLocaleString("en-GB", {
          timeZone: "Asia/Yangon",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        })
  );

  $effect(() => {
    if (!pending) confirming = false;
  });

  // Moves focus to the outcome so screen readers announce the change.
  $effect(() => {
    if (!pending) outcome?.focus();
  });

  async function checkNow(): Promise<void> {
    if (checkingNow) return;
    checkingNow = true;
    try {
      await onCheck();
    } finally {
      checkingNow = false;
    }
  }

  function saveBlob(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Exports a 1024px PNG; falls back to the SVG if the browser cannot draw it.
  async function download(): Promise<void> {
    const svg = frame?.querySelector("svg");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const svgUrl = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    try {
      const img = new Image();
      img.src = svgUrl;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no canvas");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.drawImage(img, 0, 0, 1024, 1024);
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!png) throw new Error("no png");
      saveBlob(png, `mareader-${donation.orderId}.png`);
    } catch {
      saveBlob(new Blob([xml], { type: "image/svg+xml" }), `mareader-${donation.orderId}.svg`);
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  }
</script>

<section class="card mp-donate mp-pay" aria-labelledby="pay-title" data-testid="payment-card">
  <header class="mp-pay-head">
    <div class="mp-brand">
      <span class="mp-logo-plate">
        <img class="mp-logo" src={LOGO} alt="MMQR" />
      </span>
      <div>
        <p class="mp-label" id="pay-title">Mareader donation</p>
        <p class="mp-amount" data-testid="modal-amount">{formatMMK(donation.amount)}</p>
      </div>
    </div>
    {#if pending}
      <span class="badge" data-testid="modal-status">
        <span class="mp-dot" aria-hidden="true"></span>{LABELS[donation.status]}
      </span>
    {/if}
  </header>

  {#if !online}
    <p class="mp-warn" role="status">You're offline. The status updates when you reconnect.</p>
  {:else if checkError}
    <p class="mp-warn" role="status" data-testid="check-error">{checkError}</p>
  {:else if failures >= 3}
    <p class="mp-warn" role="status">
      Can't reach the payment service. Try a VPN or switch Wi-Fi/mobile data. Still trying.
    </p>
  {:else if checking}
    <p class="mp-warn" role="status" data-testid="checking">
      Time is up. Checking with the bank before this QR closes.
    </p>
  {/if}

  <div class="mp-grid">
    <div class="mp-left">
      {#if pending}
        <div class="mp-qr-wrap">
          <div class="mp-qr" bind:this={frame}>
            <MmqrCode value={donation.qr} size={216} label="MMQR code for this donation" />
          </div>
          <p class="mp-powered" data-testid="mandatory-text">PAYMENT POWERED BY MYANMYANPAY</p>
          <p class="mp-hint mp-center">Scan with any MMQR banking app</p>
        </div>
      {:else}
        <div
          class="mp-outcome"
          tabindex="-1"
          role="status"
          bind:this={outcome}
          data-testid="modal-message"
        >
          <p class="mp-outcome-title">{LABELS[donation.status]}</p>
          <p class="mp-outcome-text">{OUTCOMES[donation.status]}</p>
        </div>
      {/if}
    </div>

    <div class="mp-right">
      {#if pending}
        <div class="mp-timer-block">
          <p class="mp-label">Time left</p>
          <p class="mp-timer" class:low role="timer" data-testid="modal-timer">{clock}</p>
        </div>
      {/if}

      <div class="mp-rows">
        <div class="mp-row">
          <span>Donation ID</span>
          <code data-testid="modal-order">{donation.orderId}</code>
        </div>
        <div class="mp-row">
          <span>MMQR Ref No</span>
          <code data-testid="modal-ref">{ref ?? (pending ? "Awaiting payment" : "None")}</code>
        </div>
        {#if !pending}
          <div class="mp-row">
            <span>Settled</span>
            <code>{settled}</code>
          </div>
        {/if}
      </div>

      {#if pending}
        <button
          type="button"
          class="btn-ghost mp-check"
          onclick={checkNow}
          disabled={checkingNow || busy}
          data-testid="check-again"
        >
          {checkingNow ? "Checking…" : "Check again"}
        </button>
      {/if}

      <div class="mp-actions">
        {#if pending && confirming}
          <p class="mp-confirm">Cancel this donation? Its QR will stop working.</p>
          <div class="mp-confirm-row">
            <button
              type="button"
              class="btn-ghost"
              onclick={() => (confirming = false)}
              disabled={busy}
            >
              Keep donation
            </button>
            <button type="button" class="btn-primary" onclick={onCancel} disabled={busy}>
              {busy ? "Cancelling…" : "Yes, cancel"}
            </button>
          </div>
        {:else if pending}
          <button type="button" class="btn-primary" onclick={download}>Download QR Code</button>
          <button
            type="button"
            class="btn-ghost"
            onclick={() => (confirming = true)}
            disabled={busy}
            data-testid="cancel-payment"
          >
            Cancel donation
          </button>
        {:else}
          <button type="button" class="btn-primary" onclick={onDone} data-testid="payment-done">
            {donation.status === "SUCCESS" ? "Make another donation" : "Done"}
          </button>
        {/if}
      </div>
    </div>
  </div>
</section>

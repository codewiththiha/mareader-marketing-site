<script lang="ts">
  // MmpayPanel — the Myanmar donation: the amount form, then the open payment
  import { onMount, untrack } from "svelte";
  import "@/lib/components/skeletons/skeleton.css";
  import DonateForm from "./DonateForm.svelte";
  import PaymentCard from "./PaymentCard.svelte";
  import {
    cancel,
    create,
    done,
    expire,
    refresh,
    remainingSeconds,
    session,
    start,
    watch
  } from "./session.svelte";
  import "./mmpay.css";

  const left = $derived(remainingSeconds());

  onMount(() => start());

  // Ticks the clock while a payment is open.
  $effect(() => {
    if (session.phase !== "pending") return;
    session.now = Date.now();
    const tick = setInterval(() => (session.now = Date.now()), 1000);
    return () => clearInterval(tick);
  });

  // Long-polls the order so a webhook settles the page right away.
  $effect(() => {
    if (session.phase !== "pending") return;
    let stopped = false;
    void untrack(() => watch(() => stopped));
    return () => {
      stopped = true;
    };
  });

  $effect(() => {
    if (session.phase === "pending" && left === 0) void expire();
  });
</script>

<div class="mmpay" data-testid="mmpay-panel">
  {#if session.phase === "loading"}
    <section
      class="card mp-donate"
      role="status"
      aria-label="Checking your payment"
      data-testid="mmpay-loading"
    >
      <span class="sk sk-line w40"></span>
      <span class="sk sk-h2 w60"></span>
      <span class="sk mp-skel-qr"></span>
      <span class="sk sk-line w75"></span>
      <span class="sk sk-btn"></span>
    </section>
  {:else if session.donation && (session.phase === "pending" || session.phase === "final")}
    <PaymentCard
      donation={session.donation}
      {left}
      online={session.online}
      failures={session.failures}
      busy={session.busy}
      checking={session.checking}
      checkError={session.checkError}
      onCheck={refresh}
      onCancel={cancel}
      onDone={done}
    />
  {:else}
    <DonateForm
      busy={session.phase === "creating"}
      retryAmount={session.retryAmount}
      onCreate={create}
    />
  {/if}

  {#if session.notice}
    <p class="mp-notice" role="alert" data-testid="notice">{session.notice}</p>
  {/if}
  {#if session.warning}
    <p class="mp-warn" role="alert" data-testid="warning">{session.warning}</p>
  {/if}
</div>

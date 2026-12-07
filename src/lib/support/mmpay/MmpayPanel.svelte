<script lang="ts">
  // MmpayPanel — the Myanmar donation: the amount form, then the open payment
  import { onMount } from "svelte";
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
    start
  } from "./session.svelte";
  import "./mmpay.css";

  const left = $derived(remainingSeconds());

  onMount(() => start());

  // Ticks the clock and polls the order only while a payment is open.
  $effect(() => {
    if (session.phase !== "pending") return;
    session.now = Date.now();
    const tick = setInterval(() => (session.now = Date.now()), 1000);
    const poll = setInterval(() => void refresh(), 4000);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  });

  $effect(() => {
    if (session.phase === "pending" && left === 0) void expire();
  });
</script>

<div
  class="mmpay"
  class:mp-wide={session.donation !== null && session.phase !== "creating"}
  data-testid="mmpay-panel"
>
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

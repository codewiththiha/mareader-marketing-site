<script lang="ts">
  // DonateForm — presets, a whole-kyat field, and create or retry
  import { checkAmount, formatMMK, PRESETS, sanitize, MIN_AMOUNT } from "./amount";

  let {
    busy = false,
    retryAmount = null,
    onCreate
  }: {
    busy?: boolean;
    retryAmount?: number | null;
    onCreate: (amount: number) => void;
  } = $props();

  const DECIMAL_MSG = "Kyat has no decimals. Enter whole numbers only.";

  let text = $state("");
  let warning = $state("");
  let input = $state<HTMLInputElement | null>(null);
  let afterDecimal = false;

  const locked = $derived(retryAmount !== null);
  const shown = $derived(locked ? String(retryAmount) : text);
  const check = $derived(checkAmount(shown));
  const picked = $derived(check.ok ? check.amount : null);
  const minimumHint = $derived(
    !locked && text !== "" && !check.ok && check.reason === "minimum" && !warning
      ? `The smallest donation is ${formatMMK(MIN_AMOUNT)}.`
      : ""
  );

  function onInput(e: Event) {
    const field = e.currentTarget as HTMLInputElement;
    const { value, decimal } = sanitize(field.value);
    text = value;
    field.value = value;
    if (decimal) {
      afterDecimal = true;
      warning = DECIMAL_MSG;
    }
  }

  // After a decimal point, digits are ignored so they cannot join the whole.
  function onKeydown(e: KeyboardEvent) {
    if (e.key === "." || e.key === ",") {
      e.preventDefault();
      afterDecimal = true;
      warning = DECIMAL_MSG;
      return;
    }
    if (afterDecimal && /^[0-9]$/.test(e.key)) {
      e.preventDefault();
      return;
    }
    if (e.key === "Backspace" || e.key === "Delete") {
      afterDecimal = false;
      warning = "";
    }
  }

  function onBlur() {
    afterDecimal = false;
    warning = "";
  }

  function pick(amount: number) {
    if (locked) return;
    text = String(amount);
    warning = "";
    afterDecimal = false;
    if (input) input.value = text;
  }

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy || !check.ok) return;
    onCreate(check.amount);
  }
</script>

<form class="card mp-donate" onsubmit={submit} data-testid="donate-form">
  {#if locked}
    <p class="mp-notice" role="status" data-testid="retry-banner">
      Your last payment of {formatMMK(retryAmount ?? 0)} did not finish preparing. Retry it below.
    </p>
  {/if}

  <div class="mp-section">
    <p class="mp-label" id="donate-amount-label">Choose an amount</p>
    <div class="mp-presets" role="group" aria-labelledby="donate-amount-label">
      {#each PRESETS as amount (amount)}
        <button
          type="button"
          class="preset"
          aria-pressed={picked === amount}
          disabled={locked || busy}
          onclick={() => pick(amount)}
          data-testid="preset-{amount}"
        >
          {formatMMK(amount)}
        </button>
      {/each}
    </div>
  </div>

  <div class="mp-section">
    <label class="mp-label" for="donate-custom">Or enter your own</label>
    <div class="mp-field">
      <input
        id="donate-custom"
        bind:this={input}
        type="text"
        inputmode="numeric"
        autocomplete="off"
        placeholder="0"
        value={shown}
        disabled={locked || busy}
        onkeydown={onKeydown}
        onblur={onBlur}
        oninput={onInput}
        data-testid="amount-input"
      />
      <span class="mp-suffix">MMK</span>
    </div>
    {#if warning}
      <p class="mp-warn" role="alert" data-testid="decimal-warning">{warning}</p>
    {:else if minimumHint}
      <p class="mp-warn" role="alert" data-testid="minimum-warning">{minimumHint}</p>
    {/if}
  </div>

  <button
    type="submit"
    class="btn-primary mp-create"
    disabled={busy || !check.ok}
    data-testid="create-payment"
  >
    {#if busy}
      Preparing your QR…
    {:else if locked}
      Retry payment · {formatMMK(check.ok ? check.amount : 0)}
    {:else}
      Create payment{check.ok ? ` · ${formatMMK(check.amount)}` : ""}
    {/if}
  </button>
</form>

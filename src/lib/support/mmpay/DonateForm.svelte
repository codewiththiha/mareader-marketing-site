<script lang="ts">
  // DonateForm — presets, a whole-kyat field, and create or retry
  import {
    checkAmount,
    cleanDonor,
    formatMMK,
    MESSAGE_MAX,
    MIN_AMOUNT,
    NAME_MAX,
    PRESETS,
    sanitize,
    type Donor
  } from "./amount";
  import { loadDonor, saveDonor } from "./donor";

  let {
    busy = false,
    retryAmount = null,
    onCreate
  }: {
    busy?: boolean;
    retryAmount?: number | null;
    onCreate: (amount: number, donor: Donor) => void;
  } = $props();

  const remembered = loadDonor();
  let donorName = $state(remembered.name);
  let donorMessage = $state(remembered.message);
  let donorOpen = $state(false);

  // Saves donor fields as they are typed, to prefill later visits.
  function rememberDonor(): void {
    saveDonor(cleanDonor({ name: donorName, message: donorMessage }));
  }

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
    const donor = cleanDonor({ name: donorName, message: donorMessage });
    if (!locked) saveDonor(donor);
    onCreate(check.amount, donor);
  }
</script>

<form class="card mp-donate" onsubmit={submit} data-testid="donate-form">
  {#if locked}
    <p class="mp-notice" role="status" data-testid="retry-banner">
      Your last payment of {formatMMK(retryAmount ?? 0)} didn't finish setting up. You can retry it below.
    </p>
  {/if}

  <div class="mp-section">
    <p class="mp-label" id="donate-amount-label">Amount</p>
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
    <label class="mp-label" for="donate-custom">Or enter a custom amount</label>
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

  <div class="mp-section mp-donor">
    <button
      type="button"
      class="mp-disclose"
      aria-expanded={donorOpen}
      aria-controls="donor-fields"
      onclick={() => (donorOpen = !donorOpen)}
      data-testid="donor-toggle"
    >
      <span>Add your name and a message</span>
      <span class="mp-disclose-hint">optional</span>
      <span class="mp-caret" aria-hidden="true">{donorOpen ? "−" : "+"}</span>
    </button>
    {#if donorOpen}
      <div class="mp-donor-fields" id="donor-fields" data-testid="donor-fields">
        <label class="mp-field-label" for="donor-name">
          Name <span class="mp-count">{donorName.length}/{NAME_MAX}</span>
        </label>
        <div class="mp-field">
          <input
            id="donor-name"
            type="text"
            maxlength={NAME_MAX}
            autocomplete="name"
            placeholder="Shown in the donors list"
            bind:value={donorName}
            oninput={rememberDonor}
            disabled={locked || busy}
            data-testid="donor-name"
          />
        </div>
        <label class="mp-field-label" for="donor-message">
          Message <span class="mp-count">{donorMessage.length}/{MESSAGE_MAX}</span>
        </label>
        <div class="mp-field mp-field-area">
          <textarea
            id="donor-message"
            rows="3"
            maxlength={MESSAGE_MAX}
            placeholder="Leave a short message"
            bind:value={donorMessage}
            oninput={rememberDonor}
            disabled={locked || busy}
            data-testid="donor-message"></textarea>
        </div>
      </div>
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

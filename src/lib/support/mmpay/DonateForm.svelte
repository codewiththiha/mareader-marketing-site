<script lang="ts">
  // DonateForm — preset chips, a whole-kyat field, and the create or view action
  import { checkAmount, formatMMK, PRESETS, sanitize, MIN_AMOUNT } from "./amount";

  let {
    busy = false,
    hasPending = false,
    onCreate,
    onView
  }: {
    busy?: boolean;
    hasPending?: boolean;
    onCreate: (amount: number) => void;
    onView: () => void;
  } = $props();

  const DECIMAL_MSG = "Kyat has no decimals. Enter whole numbers only.";

  let text = $state("");
  let warning = $state("");
  let input = $state<HTMLInputElement | null>(null);
  let afterDecimal = false;
  const check = $derived(checkAmount(text));
  const picked = $derived(check.ok ? check.amount : null);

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

  // Once a decimal point is typed, later digits are ignored so they never join the whole number.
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
    text = String(amount);
    warning = "";
    afterDecimal = false;
    if (input) input.value = text;
  }

  const minimumHint = $derived(
    text !== "" && !check.ok && check.reason === "minimum" && !warning
      ? `The smallest donation is ${formatMMK(MIN_AMOUNT)}.`
      : ""
  );

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (hasPending) return onView();
    if (check.ok) onCreate(check.amount);
  }
</script>

<form class="card mp-donate" onsubmit={submit} data-testid="donate-form">
  <div>
    <p class="mp-label" id="donate-amount-label">Choose an amount</p>
    <div class="mp-chips" role="group" aria-labelledby="donate-amount-label">
      {#each PRESETS as amount (amount)}
        <button
          type="button"
          class="chip"
          aria-pressed={picked === amount}
          onclick={() => pick(amount)}
          data-testid="preset-{amount}"
        >
          {formatMMK(amount)}
        </button>
      {/each}
    </div>
  </div>

  <div>
    <label class="mp-label" for="donate-custom">Or enter your own</label>
    <div class="mp-field">
      <input
        id="donate-custom"
        bind:this={input}
        type="text"
        inputmode="numeric"
        autocomplete="off"
        placeholder="0"
        value={text}
        onkeydown={onKeydown}
        onblur={onBlur}
        oninput={onInput}
        aria-describedby="donate-hint"
        data-testid="amount-input"
      />
      <span class="mp-suffix">MMK</span>
    </div>
    {#if warning}
      <p class="mp-warn" role="alert" data-testid="decimal-warning">{warning}</p>
    {:else if minimumHint}
      <p class="mp-warn" role="alert" data-testid="minimum-warning">{minimumHint}</p>
    {:else}
      <p class="mp-hint" id="donate-hint">Whole kyat only. Minimum {formatMMK(MIN_AMOUNT)}.</p>
    {/if}
  </div>

  <button type="submit" class="btn-primary" disabled={busy || (!hasPending && !check.ok)}>
    {#if busy}
      Preparing your QR…
    {:else if hasPending}
      View payment
    {:else}
      Create payment{check.ok ? ` · ${formatMMK(check.amount)}` : ""}
    {/if}
  </button>
</form>

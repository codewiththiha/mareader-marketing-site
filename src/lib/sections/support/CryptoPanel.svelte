<script lang="ts">
  // CryptoPanel — one coin at a time: pick a coin, see its QR and address
  import Qr from "@/lib/components/Qr.svelte";
  import CopyButton from "@/lib/components/CopyButton.svelte";
  import { WALLETS, groupAddress } from "@/lib/support/wallets";

  let selected = $state(WALLETS[0].id);
  let chainId = $state(WALLETS[0].chains?.[0]?.id ?? "");
  let wallet = $derived(WALLETS.find((w) => w.id === selected) ?? WALLETS[0]);
  let chains = $derived(wallet.chains ?? []);
  let chain = $derived(chains.find((c) => c.id === chainId) ?? chains[0] ?? null);
  let explorer = $derived(chain?.explorer ?? wallet.explorer ?? null);

  function choose(id: string) {
    selected = id;
    const first = WALLETS.find((w) => w.id === id)?.chains?.[0];
    if (first) chainId = first.id;
  }
</script>

<div class="wallets">
  <nav class="w-list" aria-label="Currency">
    {#each WALLETS as w (w.id)}
      <button
        type="button"
        class="w-item"
        class:on={w.id === wallet.id}
        aria-current={w.id === wallet.id ? "true" : undefined}
        data-testid="wallet-select-{w.id}"
        onclick={() => choose(w.id)}
      >
        <span>{w.name}</span>
        {#if w.chains}<span class="w-count">{w.chains.length}</span>{/if}
      </button>
    {/each}
  </nav>

  <section class="card w-card" data-testid="wallet-{wallet.id}">
    <h3 class="w-title">{wallet.name}</h3>
    <p class="w-summary">{wallet.summary}</p>

    {#if chains.length}
      <div class="chain-chips" role="listbox" aria-label="Network">
        {#each chains as c (c.id)}
          <button
            type="button"
            role="option"
            aria-selected={c.id === chain?.id}
            class="chip {c.id === chain?.id ? 'on' : ''}"
            onclick={() => (chainId = c.id)}
          >
            {c.name}
          </button>
        {/each}
      </div>
    {/if}

    <div class="w-body">
      <div class="w-qr">
        {#key wallet.id}
          <Qr value={wallet.address} size={176} label="QR code for the {wallet.name} address" />
        {/key}
      </div>
      <div class="w-addr">
        <code class="addr" title={wallet.address}>{groupAddress(wallet.address)}</code>
        <div class="w-actions">
          <CopyButton text={wallet.address} />
          {#if explorer}
            <a class="explorer" href={explorer(wallet.address)} target="_blank" rel="noreferrer">
              View on explorer
            </a>
          {/if}
        </div>
      </div>
    </div>

    {#if wallet.note}<p class="w-foot">{wallet.note}</p>{/if}
  </section>
</div>

<p class="wallet-warn">
  Send each coin on its own network. Tokens sent on the wrong chain are lost.
</p>

<style>
  .wallets {
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr);
    gap: 16px;
    align-items: start;
  }
  .w-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px;
    border: 1px solid var(--hair);
    border-radius: 18px;
  }
  .w-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 12px 14px;
    border: 1px solid transparent;
    border-radius: 12px;
    background: none;
    color: var(--fg2);
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition:
      background-color 0.2s,
      color 0.2s;
  }
  .w-item:hover {
    color: var(--fg);
  }
  .w-item.on {
    background: var(--card2);
    border-color: var(--hair);
    color: var(--fg);
  }
  .w-count {
    min-width: 22px;
    height: 22px;
    border-radius: 999px;
    background: var(--hair);
    font-size: 12px;
    display: grid;
    place-items: center;
  }
  .w-card {
    padding: 28px;
  }
  .w-title {
    font-family: var(--font-serif);
    font-size: 26px;
    margin: 0;
    color: var(--fg);
  }
  .w-summary,
  .w-foot {
    color: var(--fg2);
    font-size: 15px;
    margin: 6px 0 0;
  }
  .chain-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 18px;
  }
  .chip {
    padding: 7px 13px;
    border: 1px solid var(--hair);
    border-radius: 999px;
    background: none;
    color: var(--fg2);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }
  .chip.on {
    background: var(--card2);
    color: var(--fg);
  }
  .w-body {
    display: flex;
    flex-wrap: wrap;
    gap: 24px;
    align-items: center;
    margin-top: 22px;
  }
  .w-qr {
    flex: none;
    padding: 12px;
    background: #fff;
    border-radius: 18px;
  }
  .w-addr {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
    flex: 1 1 260px;
  }
  .addr {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 15px;
    line-height: 1.6;
    color: var(--fg);
    word-break: break-all;
  }
  .w-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 14px;
  }
  .explorer {
    color: var(--fg2);
    font-size: 14px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .wallet-warn {
    color: var(--fg2);
    font-size: 14px;
    margin: 14px 0 0;
  }
  @media (max-width: 720px) {
    .wallets {
      grid-template-columns: 1fr;
    }
    .w-list {
      flex-direction: row;
      overflow-x: auto;
    }
    .w-item {
      white-space: nowrap;
    }
    .w-card {
      padding: 22px;
    }
  }
</style>

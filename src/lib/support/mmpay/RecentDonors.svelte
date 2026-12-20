<script lang="ts">
  // RecentDonors — the latest paid donations, names and messages as donors wrote them
  import { formatMMK } from "./amount";
  import { getDonors, type RecentDonor } from "./api";

  let donors = $state<RecentDonor[]>([]);
  let loaded = $state(false);

  // Loads on mount. The parent remounts it when a donor is recorded, so it reloads.
  $effect(() => {
    let cancelled = false;
    void getDonors().then((list) => {
      if (cancelled) return;
      donors = list;
      loaded = true;
    });
    return () => {
      cancelled = true;
    };
  });

  function when(ms: number): string {
    return new Date(ms).toLocaleDateString("en-GB", {
      timeZone: "Asia/Yangon",
      day: "2-digit",
      month: "short"
    });
  }
</script>

<section class="rd" aria-labelledby="rd-title" data-testid="recent-donors">
  <h2 class="rd-title" id="rd-title">Recent donors</h2>
  {#if !loaded}
    <p class="rd-empty">Loading…</p>
  {:else if donors.length === 0}
    <p class="rd-empty" data-testid="recent-empty">No donors yet. Be the first.</p>
  {:else}
    <ul class="rd-list">
      {#each donors as donor, i (donor.settledAt + "-" + i)}
        <li class="rd-item" data-testid="recent-donor">
          <div class="rd-head">
            <span class="rd-name" class:anon={!donor.name}>{donor.name || "Anonymous"}</span>
            <span class="rd-amount">{formatMMK(donor.amount)}</span>
          </div>
          {#if donor.message}
            <p class="rd-message">{donor.message}</p>
          {/if}
          <span class="rd-date">{when(donor.settledAt)}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .rd {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 28px;
    max-width: 360px;
  }
  .rd-title {
    margin: 0;
    font-family: var(--font-serif);
    font-size: 22px;
    font-weight: 500;
    color: var(--fg);
  }
  .rd-empty {
    margin: 0;
    font-size: 14px;
    color: var(--fg2);
  }
  .rd-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .rd-item {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 14px 16px;
    border: 1px solid var(--hair);
    border-radius: 14px;
    background: var(--card);
  }
  .rd-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
  }
  .rd-name {
    font-size: 15px;
    font-weight: 600;
    color: var(--fg);
    overflow-wrap: anywhere;
  }
  .rd-name.anon {
    font-weight: 500;
    color: var(--fg2);
    font-style: italic;
  }
  .rd-amount {
    flex: none;
    font-size: 14px;
    font-variant-numeric: tabular-nums;
    color: var(--fg);
  }
  .rd-message {
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
    color: var(--fg2);
    overflow-wrap: anywhere;
  }
  .rd-date {
    font-size: 12px;
    color: var(--fg2);
  }
</style>

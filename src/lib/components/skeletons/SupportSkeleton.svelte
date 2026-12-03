<script lang="ts">
  // SupportSkeleton — the Support page with its real copy held as pulsing text
  import "./skeleton.css";
  import { ArrowRight, ArrowUpRight } from "@lucide/svelte";
  const chips = [
    "Ethereum",
    "Base",
    "Arbitrum",
    "OP Mainnet",
    "Polygon",
    "BNB Chain",
    "Linea",
    "Monad",
    "Arc"
  ];
  const wallets = [
    {
      name: "Bitcoin",
      coin: "BTC",
      short: "bc1qg454fm…qaz452wm",
      note: "Native SegWit (bech32) address."
    },
    { name: "Solana", coin: "SOL", short: "FJKswEYdwJ…WcuKi1Zy", note: "" },
    { name: "Tron", coin: "TRX", short: "TGdk1Y2rsd…rRQ5Xhau", note: "" },
    { name: "Stellar", coin: "XLM", short: "GBFFH6S4R2…SHI63QVQ", note: "No memo needed." }
  ];
  const story = [
    "I live in Myanmar, where I can’t use PayPal, Stripe, or many other international payment services to receive donations. For now, crypto is how I can accept support from readers abroad.",
    "I come from a middle-class family in a developing country, and making Mareader takes time and resources. If you’re able to give, even a small donation helps me keep working on it and sharing it freely.",
    "No pressure, though. If donating isn’t possible, that’s completely okay. Reading with Mareader, sharing it with a friend, or sending a kind word means a lot, too. Thank you for being here."
  ];
  const evmNote =
    "One address receives on every chain above. Pick a network to open its explorer — the address never changes.";
</script>

<div class="wrap page-pad" role="status" aria-busy="true" aria-label="Loading support page">
  <header class="sup-top">
    <h1 class="h1"><span class="ghost">Support Mareader</span></h1>
    <p class="lede">
      <span class="ghost"
        >Free, MIT licensed, built by one person. If it earns a place in your reading life, a tip
        keeps the builds coming.</span
      >
    </p>
  </header>

  <div class="sup-switch">
    <span class="sk sk-pill"></span>
    <button type="button" class="sup-alt" disabled tabindex="-1" aria-hidden="true">
      <span class="sup-alt-question"><span class="ghost">Are you from Myanmar?</span></span>
      <span class="sup-alt-detail"><span class="ghost">KBZPay &amp; Wave, right here</span></span>
      <ArrowRight size={14} strokeWidth={1.9} class="sup-alt-arrow" />
    </button>
  </div>

  <div class="panel-in">
    <div class="wallets">
      <section class="card wallet-hero" aria-hidden="true">
        <div class="wallet-hero-copy">
          <h3 class="wallet-h">
            <span class="sk wallet-icon"></span><span class="ghost">Ethereum &amp; EVM chains</span>
          </h3>
          <p class="wallet-note"><span class="ghost">{evmNote}</span></p>
          <div class="chain-chips">
            {#each chips as c (c)}
              <span class="chip"
                ><span class="sk chip-icon"></span><span class="ghost">{c}</span></span
              >
            {/each}
          </div>
          <div class="addr-row">
            <code class="addr"
              ><span class="ghost">0xFaC170C240dFC6419Ff8d9D8108E2e2D88f595d7</span></code
            >
            <span class="sk-copy"></span>
          </div>
          <p class="explorer"><span class="ghost">Verify on Ethereum</span></p>
        </div>
        <div class="wallet-hero-qr">
          <span class="sk sk-qr" style="--s: 192px"></span>
          <span class="qr-net"><span class="ghost">Ethereum</span></span>
        </div>
      </section>

      <div class="wallet-grid">
        {#each wallets as w (w.name)}
          <section class="card wallet" aria-hidden="true">
            <h3 class="wallet-h">
              <span class="sk wallet-icon"></span><span class="ghost">{w.name}</span>
              <span class="coin"><span class="ghost">{w.coin}</span></span>
            </h3>
            <span class="sk sk-qr" style="--s: 158px"></span>
            <div class="addr-row stacked">
              <code class="addr sm"><span class="ghost">{w.short}</span></code>
              <span class="sk-copy"></span>
            </div>
            <div class="wallet-links">
              <a
                href="#support"
                tabindex="-1"
                aria-hidden="true"
                onclick={(e) => e.preventDefault()}
              >
                <span class="ghost">Explorer</span>
                <ArrowUpRight size={12} strokeWidth={1.9} />
              </a>
              {#if w.note}<span class="wallet-note sm"><span class="ghost">{w.note}</span></span
                >{/if}
            </div>
          </section>
        {/each}
      </div>
      <p class="wallet-warn">
        <span class="ghost"
          >Send each coin on its own network — tokens sent on the wrong chain are lost.</span
        >
      </p>
    </div>
  </div>

  <section class="sup-story" aria-hidden="true">
    <div class="sup-story-heading">
      <p class="sup-story-label"><span class="ghost">A note from the maker</span></p>
      <h2><span class="ghost">Why crypto?</span></h2>
    </div>
    <div class="sup-story-copy">
      {#each story as paragraph (paragraph)}
        <p><span class="ghost">{paragraph}</span></p>
      {/each}
    </div>
  </section>
</div>

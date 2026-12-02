<script lang="ts">
  // SupportSkeleton — mirrors the Support layout: switch, hero and the wallet grid
  import "./skeleton.css";
  const wallets = [0, 1, 2, 3];
  const chips = [0, 1, 2, 3];
</script>

<div class="wrap page-pad" role="status" aria-busy="true" aria-label="Loading support page">
  <div class="sup-top">
    <span class="sk sk-title"></span>
    <span class="sk sk-line w90"></span>
    <span class="sk sk-line w75"></span>
  </div>

  <div class="sup-switch">
    <span class="sk sk-pill"></span>
    <span class="sk sk-line w30"></span>
  </div>

  <div class="wallets">
    <section class="card wallet-hero">
      <div class="wallet-hero-copy">
        <span class="sk sk-h2 w50"></span>
        <span class="sk sk-line w90"></span>
        <span class="sk sk-line w75"></span>
        <div class="sk-row">
          {#each chips as c (c)}
            <span class="sk sk-chip"></span>
          {/each}
        </div>
        <span class="sk sk-addr"></span>
      </div>
      <div class="wallet-hero-qr">
        <span class="sk sk-qr" style="--s: 192px"></span>
        <span class="sk sk-line w60 sk-small"></span>
      </div>
    </section>

    <div class="wallet-grid">
      {#each wallets as w (w)}
        <section class="card wallet">
          <span class="sk sk-line w60"></span>
          <span class="sk sk-qr" style="--s: 158px"></span>
          <span class="sk sk-addr"></span>
          <span class="sk sk-line w40 sk-small"></span>
        </section>
      {/each}
    </div>
  </div>
</div>

<script lang="ts">
  // Footer — the brand, the site and repository links, the companion crates
  import { href } from "@/lib/router.svelte";
  import { REPO, RELEASES } from "@/lib/constants";
  import { releases } from "@/lib/releases/refresh.svelte";

  const DOCS = `${REPO}/blob/main/docs/README.md`;
  const LICENSE = `${REPO}/blob/main/LICENSE`;
</script>

<footer class="ftr">
  <div class="ftr-in">
    <div class="ftr-grid">
      <div class="ftr-brand">
        <p class="ftr-name">Mareader</p>
        <p class="ftr-slogan">Read what you love. Grow your English.</p>
        <p class="ftr-about">
          A beautiful, focused PDF and EPUB reader, with vocabulary and study tools that help new
          words stick.
        </p>
        <p class="ftr-status">
          {#if releases.latest}Latest release {releases.latest.tag} ·
          {/if}Local-first, no account required
        </p>
      </div>

      <nav class="ftr-col" aria-label="Site">
        <h2 class="ftr-head">Site</h2>
        <a href={href("home")}>Overview</a>
        <a href={href("downloads")}>Downloads</a>
        <a href={href("releases")}>Release notes</a>
        <a href={href("support")}>Support</a>
      </nav>

      <nav class="ftr-col" aria-label="Repository">
        <h2 class="ftr-head">Repository</h2>
        <a href={REPO} class="ftr-ext" target="_blank" rel="noopener"
          >GitHub source<span class="ftr-arrow" aria-hidden="true">↗</span></a
        >
        <a href={RELEASES} class="ftr-ext" target="_blank" rel="noopener"
          >GitHub releases<span class="ftr-arrow" aria-hidden="true">↗</span></a
        >
        <a href={DOCS} class="ftr-ext" target="_blank" rel="noopener"
          >Documentation<span class="ftr-arrow" aria-hidden="true">↗</span></a
        >
        <a href={LICENSE} class="ftr-ext" target="_blank" rel="noopener"
          >MIT License<span class="ftr-arrow" aria-hidden="true">↗</span></a
        >
      </nav>

      <nav class="ftr-col" aria-label="Companion crates">
        <h2 class="ftr-head">Companion crates</h2>
        <a
          href="https://github.com/codewiththiha/ai-pool"
          class="ftr-ext"
          target="_blank"
          rel="noopener">ai-pool</a
        >
        <a
          href="https://github.com/codewiththiha/fm-bridge"
          class="ftr-ext"
          target="_blank"
          rel="noopener">fm-bridge</a
        >
      </nav>
    </div>

    <div class="ftr-meta">
      <p>Mareader by codewiththiha · Built with egui, hayro, parley, and candle</p>
      <p class="ftr-mono">SHA256SUMS with every release</p>
    </div>
  </div>
</footer>

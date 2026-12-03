<script lang="ts">
  // ReleasesSkeleton — Releases page layout with real copy as pulsing text
  import "./skeleton.css";
  const versions = ["v0.0.7", "v0.0.6", "v0.0.5", "v0.0.4", "v0.0.3", "v0.0.2", "v0.0.1"];
  const dates = [
    "17 Nov 2026",
    "17 Nov 2026",
    "29 Oct 2026",
    "25 Oct 2026",
    "20 Oct 2026",
    "18 Oct 2026",
    "16 Oct 2026"
  ];
  const news = [
    "Unified word lookup and AI context cards with CEFR badges, IPA pronunciation, keyboard paging, and in-place tabs.",
    "Searchable AI model autocomplete with keyboard navigation and a Use default address toggle for built-in providers.",
    "Smooth animated checkboxes across settings and menus, plus a streamlined Vocabulary shading picker.",
    "Live GPU theme and paper-blend transitions with background settings saving so UI animations stay fluid."
  ];
  const fixes = [
    "Eliminated animation hitches when toggling Paper blend, themes, or colours and modal flicker when switching voices.",
    "Kept the read-aloud player anchored cleanly along the bottom edge instead of jumping upward over popups.",
    "Coordinated the floating Find bar and menus so opening one automatically dismisses the other.",
    "Kept Windows and Linux window control icons steady on hover and aligned the API key Add row in AI settings."
  ];
  const fileNames = [
    "macOS · Apple Silicon",
    "Arch · PKGBUILD",
    "AppImage · ARM64",
    "Debian / Ubuntu · x86_64",
    "Debian / Ubuntu · ARM64",
    "Windows · x64 MSI",
    "Arch · x86_64 tar.gz",
    "macOS · Intel",
    "Checksums",
    "Arch · ARM64 tar.gz",
    "Windows · ARM64 installer",
    "Windows · x64 installer",
    "AppImage · x86_64"
  ];
  const sizes = [
    "28 MB",
    "773 B",
    "30 MB",
    "33 MB",
    "31 MB",
    "32 MB",
    "33 MB",
    "30 MB",
    "1 KB",
    "31 MB",
    "21 MB",
    "24 MB",
    "32 MB"
  ];
</script>

{#snippet summary()}
  <div class="notes rel-summary rel-summary-ghost">
    <h3><span class="ghost">New</span></h3>
    <ul>
      {#each news as n (n)}
        <li><span class="ghost">{n}</span></li>
      {/each}
    </ul>
    <h3><span class="ghost">Fixes</span></h3>
    <ul>
      {#each fixes as f (f)}
        <li><span class="ghost">{f}</span></li>
      {/each}
    </ul>
  </div>
{/snippet}

{#snippet files()}
  <section class="rel-files-section" aria-hidden="true">
    <div class="rel-files-heading">
      <h3><span class="ghost">Files in this release</span></h3>
      <span><span class="ghost">13 files</span></span>
    </div>
    <div class="rel-files">
      {#each fileNames as name, i (name)}
        <div class="rel-file">
          <span class="rel-file-name"><span class="ghost">{name}</span></span>
          <span class="rel-file-size"><span class="ghost">{sizes[i]}</span></span>
          <span class="sk sk-circle"></span>
        </div>
      {/each}
    </div>
  </section>
{/snippet}

<div
  class="wrap page-pad releases-page"
  role="status"
  aria-busy="true"
  aria-label="Loading release notes"
>
  <header class="rel-intro">
    <h1><span class="ghost">Release notes.</span></h1>
    <p><span class="ghost">Every build of Mareader, what changed, and which file to take.</span></p>
  </header>

  <div class="rel-desktop">
    <aside class="rel-outline" aria-hidden="true">
      <div class="rel-outline-head">
        <h2><span class="ghost">Versions</span></h2>
        <span><span class="ghost">07</span></span>
      </div>
      <div class="rel-tabs">
        {#each versions as v, i (v)}
          <div class="rel-tab" class:is-first={i === 0}>
            <span class="rel-tab-version"><span class="ghost">{v}</span></span>
            {#if i === 0}<span class="rel-tab-latest"><span class="ghost">Latest</span></span>{/if}
            <span class="rel-tab-date"><span class="ghost">{dates[i]}</span></span>
          </div>
        {/each}
      </div>
    </aside>

    <div class="rel-panel" aria-hidden="true">
      <div class="rel-panel-head">
        <div>
          <p class="rel-kicker"><span class="ghost">Latest release</span></p>
          <h2><span class="ghost">v0.0.7</span></h2>
          <p class="rel-panel-date"><span class="ghost">17 Nov 2026</span></p>
        </div>
        <div class="rel-action">
          <span class="sk sk-btn" style="width: 177px"></span>
          <span class="rel-action-all"><span class="ghost">All downloads</span></span>
        </div>
      </div>
      {@render summary()}
      <span class="rel-more"><span class="ghost">Read full notes on GitHub</span></span>
      {@render files()}
    </div>
  </div>

  <div class="rel-mobile" aria-hidden="true">
    <div class="rel-mobile-label">
      <span class="ghost">All versions</span>
      <span><span class="ghost">07</span></span>
    </div>
    {#each versions as v, i (v)}
      <section class="rel-mobile-row" class:open={i === 0}>
        <h2 class="rel-mobile-heading">
          <div class="rel-mobile-trigger">
            <span class="rel-mobile-index"
              ><span class="ghost">{String(i + 1).padStart(2, "0")}</span></span
            >
            <span class="rel-mobile-id">
              <strong><span class="ghost">{v}</span></strong>
              <span><span class="ghost">{dates[i]}</span></span>
            </span>
            {#if i === 0}<span class="rel-mobile-latest"><span class="ghost">Latest</span></span
              >{/if}
            <span class="rel-mobile-toggle" aria-hidden="true"></span>
          </div>
        </h2>
        {#if i === 0}
          <div class="rel-mobile-panel">
            <div class="rel-action">
              <span class="sk sk-btn" style="width: 100%"></span>
              <span class="rel-action-all"><span class="ghost">All downloads</span></span>
            </div>
            {@render summary()}
            <span class="rel-more"><span class="ghost">Read full notes on GitHub</span></span>
            {@render files()}
          </div>
        {/if}
      </section>
    {/each}
  </div>
</div>

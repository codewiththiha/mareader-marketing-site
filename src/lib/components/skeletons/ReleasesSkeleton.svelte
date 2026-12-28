<script lang="ts">
  // ReleasesSkeleton — Releases page layout with real copy as pulsing text
  import "./skeleton.css";
  const versions = [
    "v0.0.9",
    "v0.0.8",
    "v0.0.7",
    "v0.0.6",
    "v0.0.5",
    "v0.0.4",
    "v0.0.3",
    "v0.0.2",
    "v0.0.1"
  ];
  const dates = [
    "25 Dec 2026",
    "17 Dec 2026",
    "17 Nov 2026",
    "17 Nov 2026",
    "29 Oct 2026",
    "25 Oct 2026",
    "20 Oct 2026",
    "18 Oct 2026",
    "16 Oct 2026"
  ];
  const news = [
    "Online Library: browse built-in and custom OPDS catalogs, search whole catalogs, and stream downloads in one sheet.",
    "Downloads now appear in the corner activity stack alongside other background jobs.",
    "Backup copies books as native files with metadata and asks before overwrite; the metadata editor is one rebuilt sheet.",
    "One scrollbar style in vocabulary lists and library sheets, plus drag handles on catalog cards.",
    "Fedora joins the installers: an .rpm now sits beside the .deb, AppImage, and pacman packages."
  ];
  const fixes = [
    "A download that finishes while the activity stack is closed remains visible until it has been seen.",
    "Menus stay aligned under scrolling content and close cleanly; a 401 names the sign-in it needs.",
    "Modal sheets fit short content and grow back, and the metadata editor opens without waiting for a resize."
  ];
  const fileNames = [
    "macOS · Apple Silicon",
    "macOS · Intel",
    "Arch · PKGBUILD",
    "Checksums",
    "Fedora / RHEL · ARM64",
    "Fedora / RHEL · x86_64",
    "AppImage · ARM64",
    "Arch · ARM64 tar.gz",
    "Debian / Ubuntu · x86_64",
    "Windows · ARM64 installer",
    "Debian / Ubuntu · ARM64",
    "Windows · x64 installer",
    "Windows · x64 MSI",
    "AppImage · x86_64",
    "Arch · x86_64 tar.gz"
  ];
  const sizes = [
    "31 MB",
    "34 MB",
    "773 B",
    "1 KB",
    "27 MB",
    "29 MB",
    "33 MB",
    "35 MB",
    "38 MB",
    "24 MB",
    "35 MB",
    "27 MB",
    "36 MB",
    "36 MB",
    "38 MB"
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
      <span><span class="ghost">15 files</span></span>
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
    <p>
      <span class="ghost">Every build of Mareader, what changed, and which file to download.</span>
    </p>
  </header>

  <div class="rel-desktop">
    <aside class="rel-outline" aria-hidden="true">
      <div class="rel-outline-head">
        <h2><span class="ghost">Versions</span></h2>
        <span><span class="ghost">09</span></span>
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
          <h2><span class="ghost">v0.0.9</span></h2>
          <p class="rel-panel-date"><span class="ghost">25 Dec 2026</span></p>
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
      <span><span class="ghost">09</span></span>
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

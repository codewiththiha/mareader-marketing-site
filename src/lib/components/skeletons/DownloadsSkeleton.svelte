<script lang="ts">
  // DownloadsSkeleton — Downloads page layout with real copy as pulsing text
  import "./skeleton.css";
  import { ArrowUpRight, Check } from "@lucide/svelte";
  import { platform } from "@/lib/platform.svelte";

  // Same rules as Downloads.svelte: detected system goes first, with a badge.
  const detected = $derived(!platform.mobile && platform.os !== "other" ? platform.os : null);
  const SYSTEMS = [
    {
      id: "mac",
      name: "macOS",
      desc: "macOS 11 or later",
      first: "First launch on macOS",
      files: ["Apple Silicon", "Intel"]
    },
    {
      id: "windows",
      name: "Windows",
      desc: "Windows 10 or 11 · x64 / Windows 11 · ARM64",
      first: "First launch on Windows",
      files: ["Installer", "ARM64 installer", "MSI package"]
    },
    {
      id: "linux",
      name: "Linux",
      desc: "Linux · x86_64 and ARM64",
      first: "First launch on Linux",
      files: [
        "Debian / Ubuntu",
        "Debian / Ubuntu · ARM64",
        "Fedora / RHEL",
        "Fedora / RHEL · ARM64",
        "AppImage",
        "AppImage · ARM64",
        "Arch package",
        "Arch package · ARM64",
        "PKGBUILD"
      ]
    }
  ];
  const ordered = $derived(
    detected
      ? [...SYSTEMS.filter((s) => s.id === detected), ...SYSTEMS.filter((s) => s.id !== detected)]
      : SYSTEMS
  );
</script>

<div
  class="wrap page-pad downloads-page"
  role="status"
  aria-busy="true"
  aria-label="Loading downloads"
>
  <header class="downloads-intro">
    <div class="downloads-intro-copy">
      <h1 class="downloads-title"><span class="ghost">Download Mareader.</span></h1>
      <p class="downloads-lede">
        <span class="ghost">A calm place for your books, made for your desktop.</span>
      </p>
    </div>
    <div class="downloads-release" aria-hidden="true">
      <span class="downloads-release-label"><span class="ghost">Latest release</span></span>
      <div class="downloads-release-version">
        <strong><span class="ghost">v0.0.9</span></strong>
        <span><span class="ghost">25 Dec 2026</span></span>
      </div>
      <a href="#downloads" tabindex="-1" aria-hidden="true" onclick={(e) => e.preventDefault()}>
        <span class="ghost">Release notes</span>
        <ArrowUpRight size={14} />
      </a>
    </div>
  </header>

  <section class="downloads-choices" aria-hidden="true">
    <div class="downloads-choices-head">
      <h2><span class="ghost">Choose your system.</span></h2>
      {#if !detected}
        <p class="downloads-detection">
          <span class="ghost"
            >Mareader is a desktop app. Choose the installer for your computer.</span
          >
        </p>
      {/if}
    </div>

    <div class="downloads-grid">
      {#each ordered as s, i (s.id)}
        <section class="downloads-system" class:detected={detected === s.id}>
          <div class="downloads-system-head">
            <div class="downloads-system-index">
              <span><span class="ghost">{String(i + 1).padStart(2, "0")}</span></span>
              <span class="downloads-index-rule"></span>
            </div>
            <div class="downloads-system-title">
              <span class="downloads-system-icon"><span class="sk sk-circle"></span></span>
              <div>
                <h3><span class="ghost">{s.name}</span></h3>
                <p><span class="ghost">{s.desc}</span></p>
              </div>
            </div>
            {#if detected === s.id}
              <span class="downloads-badge"><Check size={12} /> Your system</span>
            {/if}
          </div>
          <div class="downloads-system-content">
            <div class="downloads-files">
              {#each s.files as f (f)}
                <div class="downloads-file">
                  <span class="downloads-file-copy">
                    <strong><span class="ghost">{f}</span></strong>
                    <span><span class="ghost">Architecture and distribution detail</span></span>
                    <span class="downloads-file-format"><span class="ghost">DEB · 33 MB</span></span
                    >
                  </span>
                  <span class="downloads-file-action"><span class="sk sk-circle"></span></span>
                </div>
              {/each}
            </div>
            <details class="downloads-first">
              <summary><span class="ghost">{s.first}</span></summary>
            </details>
          </div>
        </section>
      {/each}
    </div>
  </section>

  <section class="downloads-extras" aria-hidden="true">
    <div>
      <h2><span class="ghost">More from this release</span></h2>
      <p><span class="ghost">Checksums and any other files published with v0.0.9.</span></p>
    </div>
    <div class="downloads-extra-list">
      <div class="downloads-extra">
        <span><span class="ghost">SHA-256 checksums</span></span>
        <span><span class="ghost">1 KB</span></span>
        <span class="downloads-file-action"><span class="sk sk-circle"></span></span>
      </div>
    </div>
  </section>
</div>

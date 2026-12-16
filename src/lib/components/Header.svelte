<script lang="ts">
  // Header — nav pill, theme toggle and the platform download
  import Logo from "./Logo.svelte";
  import Pill from "./Pill.svelte";
  import ThemeToggle from "./ThemeToggle.svelte";
  import PlatformMark from "./icons/PlatformMark.svelte";
  import GithubMark from "./icons/GithubMark.svelte";
  import { House, ScrollText, Heart } from "@lucide/svelte";
  import { router, href, type Route } from "@/lib/router.svelte";
  import { platform } from "@/lib/platform.svelte";
  import { bestFor } from "@/lib/downloads";
  import { guideForFile } from "@/lib/releases/assets";
  import { REPO } from "@/lib/constants";

  let { dark, onToggle }: { dark: boolean; onToggle: () => void } = $props();

  const NAV = [
    { id: "home", label: "Home", icon: House, href: href("home"), title: "Home" },
    {
      id: "releases",
      label: "Releases",
      icon: ScrollText,
      href: href("releases"),
      title: "Release notes"
    },
    {
      id: "support",
      label: "Support",
      icon: Heart,
      href: href("support"),
      title: "Support Mareader"
    }
  ];

  let route = $derived(router.route);
  let best = $derived(platform.mobile ? null : bestFor(platform.os, platform.arch));
</script>

<header class="hdr">
  <div class="hdr-in">
    <a href={href("home")} class="hdr-brand" aria-label="Mareader — home">
      <Logo size={28} />
      <span class="hdr-word">Mareader</span>
    </a>
    <div class="hdr-right">
      <Pill
        mode="nav"
        items={NAV}
        active={route}
        onSelect={(id) => router.go(id as Route)}
        ariaLabel="Sections"
      />
      <ThemeToggle {dark} {onToggle} />
      <a
        href={REPO}
        class="gh"
        target="_blank"
        rel="noreferrer"
        aria-label="Mareader on GitHub"
        title="Mareader on GitHub"
        data-testid="hdr-github"
      >
        <GithubMark size={18} />
      </a>
      {#if best}
        <a
          href={best.asset.url}
          class="hdr-dl"
          title={best.meta}
          data-download-guide={guideForFile(best.asset.name)}
          data-testid="hdr-dl"
        >
          <PlatformMark os={best.os} size={15} />
          <span>Download</span>
        </a>
      {:else}
        <a href={href("downloads")} class="hdr-dl" data-testid="hdr-dl">
          <span>Download</span>
        </a>
      {/if}
    </div>
  </div>
</header>

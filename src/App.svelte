<script lang="ts">
  // App — routes, theme and the page frame
  import Header from "@/lib/components/Header.svelte";
  import Footer from "@/lib/components/Footer.svelte";
  import DownloadGuide from "@/lib/components/DownloadGuide.svelte";
  import Home from "@/lib/sections/Home.svelte";
  import ReleasesSkeleton from "@/lib/components/skeletons/ReleasesSkeleton.svelte";
  import SupportSkeleton from "@/lib/components/skeletons/SupportSkeleton.svelte";
  import DownloadsSkeleton from "@/lib/components/skeletons/DownloadsSkeleton.svelte";
  import { router, type Route } from "@/lib/router.svelte";
  import { useTheme, applyThemeClass } from "@/lib/stores/theme.svelte";
  import { platform } from "@/lib/platform.svelte";
  import { support } from "@/lib/support/geo.svelte";
  import { releases } from "@/lib/releases/refresh.svelte";
  import { onMount } from "svelte";

  const theme = useTheme();
  let dark = $state(false);
  let route = $derived(router.route);
  let dir = $derived(router.direction);

  const TITLES: Record<Route, string> = {
    home: "Mareader — a calm PDF and EPUB reader",
    downloads: "Downloads — Mareader",
    releases: "Release notes — Mareader",
    support: "Support — Mareader"
  };

  // Loads the other routes in idle time so they open without a visible wait.
  function warmRoutes() {
    void import("@/lib/sections/Releases.svelte");
    void import("@/lib/sections/Support.svelte");
    void import("@/lib/sections/Downloads.svelte");
  }

  onMount(() => {
    if ("requestIdleCallback" in window) requestIdleCallback(warmRoutes, { timeout: 2000 });
    else setTimeout(warmRoutes, 800);
    theme.init();
    dark = theme.dark;
    applyThemeClass(dark);
    platform.init();
    support.init();
    void releases.refresh();
  });

  $effect(() => {
    dark = theme.dark;
    applyThemeClass(dark);
    document.title = TITLES[route];
  });

  $effect(() => {
    void route;
    window.scrollTo(0, 0);
  });

  function toggle() {
    theme.toggle();
    dark = theme.dark;
  }
</script>

<div class="min-h-screen">
  <Header {dark} onToggle={toggle} />
  <main id="top">
    {#key route}
      <div class="page" data-dir={dir}>
        {#if route === "downloads"}
          {#await import("@/lib/sections/Downloads.svelte")}
            <DownloadsSkeleton />
          {:then module}
            {@const Downloads = module.default}
            <Downloads />
          {:catch}
            <div class="wrap page-pad route-loading" role="alert">
              Could not open this page. <button onclick={() => location.reload()}>Try again</button>
            </div>
          {/await}
        {:else if route === "releases"}
          {#await import("@/lib/sections/Releases.svelte")}
            <ReleasesSkeleton />
          {:then module}
            {@const Releases = module.default}
            <Releases />
          {:catch}
            <div class="wrap page-pad route-loading" role="alert">
              Could not open this page. <button onclick={() => location.reload()}>Try again</button>
            </div>
          {/await}
        {:else if route === "support"}
          {#await import("@/lib/sections/Support.svelte")}
            <SupportSkeleton />
          {:then module}
            {@const Support = module.default}
            <Support />
          {:catch}
            <div class="wrap page-pad route-loading" role="alert">
              Could not open this page. <button onclick={() => location.reload()}>Try again</button>
            </div>
          {/await}
        {:else}
          <Home />
        {/if}
      </div>
    {/key}
  </main>
  <Footer />
  <DownloadGuide />
</div>

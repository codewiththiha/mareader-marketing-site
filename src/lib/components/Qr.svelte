<script lang="ts">
  // Qr — plain square modules with square finders, and an optional centre mark
  import qrcode from "qrcode-generator";
  import type { Snippet } from "svelte";

  let {
    value,
    size = 176,
    ec = "Q",
    label = "QR code for this address",
    center
  }: {
    value: string;
    size?: number;
    ec?: "L" | "M" | "Q" | "H";
    label?: string;
    center?: Snippet;
  } = $props();

  interface Model {
    n: number;
    dark: [number, number][];
  }

  const GAP = 0.08;

  // Finder patterns are drawn separately, so modules inside them are skipped.
  function build(text: string, level: "L" | "M" | "Q" | "H"): Model {
    const qr = qrcode(0, level);
    qr.addData(text, "Byte");
    qr.make();
    const n = qr.getModuleCount();
    const inFinder = (r: number, c: number) =>
      (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
    const dark: [number, number][] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c) && !inFinder(r, c)) dark.push([c, r]);
      }
    }
    return { n, dark };
  }

  let model = $derived(build(value, ec));
  let view = $derived(-1);
  let span = $derived(model.n + 2);
  const finders: [number, number][] = $derived([
    [0, 0],
    [model.n - 7, 0],
    [0, model.n - 7]
  ]);
</script>

<div class="qr" style="width:{size}px;height:{size}px">
  <svg
    viewBox="{view} {view} {span} {span}"
    width={size}
    height={size}
    role="img"
    aria-label={label}
    shape-rendering="crispEdges"
  >
    <g fill="currentColor">
      {#each model.dark as [x, y] (y * model.n + x)}
        <rect x={x + GAP / 2} y={y + GAP / 2} width={1 - GAP} height={1 - GAP}></rect>
      {/each}
    </g>
    <g fill="none" stroke="currentColor" stroke-width="1">
      {#each finders as [ex, ey] (ex * 100 + ey)}
        <rect x={ex + 0.5} y={ey + 0.5} width="6" height="6"></rect>
      {/each}
    </g>
    <g fill="currentColor">
      {#each finders as [ex, ey] (ex * 100 + ey + 1)}
        <rect x={ex + 2} y={ey + 2} width="3" height="3"></rect>
      {/each}
    </g>
  </svg>
  {#if center}
    <span class="qr-center">{@render center()}</span>
  {/if}
</div>

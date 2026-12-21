<script lang="ts">
  // MmqrCode — standard black modules on white, with a four-module quiet zone
  import qrcode from "qrcode-generator";

  // Encode UTF-8 so Burmese merchant text keeps its EMVCo CRC valid.
  qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));

  let {
    value,
    size = 232,
    label = "MMQR code"
  }: {
    value: string;
    size?: number;
    label?: string;
  } = $props();

  const QUIET = 4;

  const model = $derived.by(() => {
    const qr = qrcode(0, "M");
    qr.addData(value, "Byte");
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) d += `M${c + QUIET} ${r + QUIET}h1v1h-1z`;
      }
    }
    return { total: n + QUIET * 2, d };
  });
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 {model.total} {model.total}"
  width={size}
  height={size}
  role="img"
  aria-label={label}
  shape-rendering="crispEdges"
>
  <rect width={model.total} height={model.total} fill="#ffffff" />
  <path d={model.d} fill="#000000" />
</svg>

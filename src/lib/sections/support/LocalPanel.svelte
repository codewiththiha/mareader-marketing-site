<script lang="ts">
  // LocalPanel — Myanmar donations through MMPay, in kyat
  import MmpayPanel from "@/lib/support/mmpay/MmpayPanel.svelte";
</script>

<div class="local" data-testid="local-panel">
  <p class="local-hello">Donate in kyat with any MMQR banking app.</p>
  <MmpayPanel />
</div>

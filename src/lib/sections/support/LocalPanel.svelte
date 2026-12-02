<script lang="ts">
  // LocalPanel — Myanmar donations through MMPay, in kyat
  import MmpayPanel from "@/lib/support/mmpay/MmpayPanel.svelte";
</script>

<div class="local" data-testid="local-panel">
  <p class="local-hello">
    <span lang="my" class="mm-text">မင်္ဂလာပါ</span>
    <span>— donate in kyat with any MMQR banking app.</span>
  </p>
  <MmpayPanel />
  <p class="local-thanks mm-text" lang="my">ကျေးဇူးတင်ပါတယ်။</p>
</div>

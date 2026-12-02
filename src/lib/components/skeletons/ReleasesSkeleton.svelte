<script lang="ts">
  // ReleasesSkeleton — mirrors the Releases layout so the page does not jump in
  import "./skeleton.css";
  const versions = [0, 1, 2, 3, 4];
  const files = [0, 1, 2];
</script>

<div
  class="wrap page-pad releases-page"
  role="status"
  aria-busy="true"
  aria-label="Loading release notes"
>
  <header class="rel-intro">
    <span class="sk sk-title"></span>
    <span class="sk sk-line w60"></span>
  </header>

  <div class="rel-desktop">
    <aside class="rel-outline">
      <div class="rel-outline-head">
        <span class="sk sk-line w30"></span>
        <span class="sk sk-line w20"></span>
      </div>
      <div class="rel-tabs">
        {#each versions as v (v)}
          <div class="rel-tab">
            <span class="sk sk-line w50"></span>
            <span class="sk sk-line w30 sk-small"></span>
          </div>
        {/each}
      </div>
    </aside>
    <div class="rel-panel">
      <div class="rel-panel-head">
        <div>
          <span class="sk sk-line w25"></span>
          <span class="sk sk-h2"></span>
          <span class="sk sk-line w30"></span>
        </div>
        <span class="sk sk-btn"></span>
      </div>
      <span class="sk sk-line w90"></span>
      <span class="sk sk-line w75"></span>
      <span class="sk sk-line w60"></span>
      <div class="rel-files">
        {#each files as f (f)}
          <div class="rel-file">
            <span class="sk sk-line w50"></span>
            <span class="sk sk-line w20 sk-small"></span>
          </div>
        {/each}
      </div>
    </div>
  </div>

  <div class="rel-mobile">
    <div class="rel-mobile-label">
      <span class="sk sk-line w30"></span>
    </div>
    {#each versions as v (v)}
      <section class="rel-mobile-row">
        <div class="rel-mobile-trigger">
          <span class="sk sk-circle"></span>
          <span class="sk sk-line w50"></span>
        </div>
      </section>
    {/each}
  </div>
</div>

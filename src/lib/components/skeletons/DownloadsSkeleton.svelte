<script lang="ts">
  // DownloadsSkeleton — mirrors the Downloads layout: intro, release line, systems and extras
  import "./skeleton.css";
  const systems = [0, 1, 2];
  const files = [0, 1];
  const extras = [0, 1, 2];
</script>

<div
  class="wrap page-pad downloads-page"
  role="status"
  aria-busy="true"
  aria-label="Loading downloads"
>
  <header class="downloads-intro">
    <div class="downloads-intro-copy">
      <span class="sk sk-title"></span>
      <span class="sk sk-line w75"></span>
    </div>
    <div class="downloads-release">
      <span class="sk sk-line w40 sk-small"></span>
      <span class="sk sk-line w30"></span>
    </div>
  </header>

  <section class="downloads-choices" aria-label="Loading choices">
    <div class="downloads-choices-head">
      <span class="sk sk-line w40"></span>
    </div>
    <div class="downloads-grid">
      {#each systems as s (s)}
        <section class="downloads-system">
          <div class="downloads-system-head">
            <div class="downloads-system-title">
              <span class="sk sk-circle"></span>
              <span class="sk sk-line w50"></span>
            </div>
          </div>
          <div class="downloads-system-content">
            <div class="downloads-files">
              {#each files as f (f)}
                <div class="downloads-file">
                  <span class="sk sk-line w75"></span>
                  <span class="sk sk-line w30 sk-small"></span>
                </div>
              {/each}
            </div>
          </div>
        </section>
      {/each}
    </div>
  </section>

  <section class="downloads-extras" aria-label="Loading extra files">
    <div class="downloads-extra-list">
      {#each extras as e (e)}
        <div class="downloads-extra">
          <span class="sk sk-line w60"></span>
        </div>
      {/each}
    </div>
  </section>
</div>

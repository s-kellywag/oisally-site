<script lang="ts">
  import { LENS_PAIRS } from '../../lib/latam-ai/lensContrast';

  const label = (t: string) => t.replace(/-/g, ' ');
</script>

<div class="lc lc-1 lb-plane">
  <div class="lc1-head" aria-hidden="true">
    <span></span><span class="lc-us-h">U.S. lens</span><span></span><span class="lc-br-h">Brazil</span>
  </div>
  <ul class="lc1-rows">
    {#each LENS_PAIRS as p (p.assumptionId)}
      <li>
        <span class="lc-theme">{label(p.theme)}</span>
        <span class="lc-us"><i aria-hidden="true"></i><span class="lc-tag">U.S. lens<span class="sr">: </span></span>{p.us}</span>
        <span class="lc-arrow" aria-hidden="true"></span>
        <span class="lc-br"><i aria-hidden="true"></i><span class="lc-tag">Brazil<span class="sr">: </span></span>{p.brazil}</span>
      </li>
    {/each}
  </ul>
</div>

<style>
  .lc { max-width: 1040px; margin: clamp(48px, 6vw, 80px) auto 0; }
  .lc-tag { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .lc .lc-theme { font-variant-caps: all-small-caps; font-size: 16px; font-weight: 600; letter-spacing: .1em; color: #5f5380; }

  /* 1 · ledger */
  .lc1-head, .lc1-rows li { display: grid; grid-template-columns: 150px minmax(0, 1fr) 40px minmax(0, 1.15fr); gap: 0 18px; align-items: baseline; }
  .lc1-head { padding-bottom: 12px; border-bottom: 1px solid rgba(15, 10, 40, .18); }
  .lc-us-h, .lc-br-h { font-variant-caps: all-small-caps; font-size: 17px; font-weight: 600; letter-spacing: .1em; }
  .lc-us-h { color: var(--cs-purple); }
  .lc-br-h { color: #a8470f; }
  .lc1-rows { list-style: none; margin: 0; padding: 0; }
  .lc1-rows li { padding: 20px 0; border-bottom: 1px solid rgba(15, 10, 40, .11); }
  .lc-us, .lc-br { position: relative; padding-left: 20px; line-height: 1.4; }
  .lc-us { font-size: 17px; color: #4b4166; }
  .lc-br { font-size: 19px; color: var(--cs-text); }
  .lc-us i, .lc-br i { position: absolute; left: 0; top: .45em; width: 9px; height: 9px; border-radius: 50%; }
  .lc-us i { border: 1.5px solid var(--cs-purple); }
  .lc-br i { background: var(--cs-orange); }
  .lc-arrow { align-self: center; height: 1px; background: rgba(15, 10, 40, .3); position: relative; }
  .lc-arrow::after { content: ''; position: absolute; right: 0; top: -3px; width: 7px; height: 7px; border-top: 1px solid rgba(15, 10, 40, .45); border-right: 1px solid rgba(15, 10, 40, .45); transform: rotate(45deg); }


  @media (max-width: 760px) {
    .lc1-head { display: none; }
    .lc1-rows { border-top: 1px solid rgba(15, 10, 40, .14); }
    .lc1-rows li { grid-template-columns: minmax(0, 1fr); gap: 8px; }
    .lc-arrow { display: none; }
    .lc-tag { position: static; width: auto; height: auto; clip: auto; overflow: visible; display: block; font-variant-caps: all-small-caps; font-size: 14px; font-weight: 600; letter-spacing: .1em; }
    .lc-us .lc-tag { color: var(--cs-purple); }
    .lc-br .lc-tag { color: #a8470f; }
    .lc-us i, .lc-br i { top: .35em; }
    .lc .lc-theme { margin-bottom: 2px; }
  }
</style>

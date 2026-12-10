<script lang="ts">
  import { steps } from '@data/running-ai/pipeline';

  let openStep: number = $state(-1);

  function showStep(i: number) {
    // Re-tapping the open node closes it; otherwise this node becomes the one open.
    openStep = openStep === i ? -1 : i;
  }
</script>

<div class="ppipe" id="ppipe">
  {#each steps as s, i (s.k)}
    <button
      class="pnode"
      class:stage={s.t !== 'cp'}
      class:cp={s.t === 'cp'}
      aria-expanded={openStep === i}
      aria-controls="pdetail"
      onclick={() => showStep(i)}
      style="text-align:left;font:inherit;color:inherit;width:auto;-webkit-appearance:none;appearance:none"
    >
      <div class="pk">{s.k}</div>
      <div class="pn">{s.n}</div>
    </button>
  {/each}
</div>

{#if openStep !== -1}
  {@const s = steps[openStep]}
  <div class="pdetail on" id="pdetail">
    <div style="font-family:var(--disp);font-weight:700;font-size:15px;color:#fff">{s.k} · {s.n}</div>
    <p style="color:rgba(255,255,255,.85);margin:6px 0 0">{s.d}</p>
    {#if s.cut}<div class="chip9">9 → 6 sections</div>{/if}
  </div>
{/if}

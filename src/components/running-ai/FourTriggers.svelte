<script lang="ts">
  import { dials, thresholds } from '@data/running-ai/triggers';

  let vals: number[] = $state(dials.map(() => 3));

  let sum = $derived(vals.reduce((a, b) => a + b, 0));
  let max = $derived(Math.max(...vals));
  let tipped = $derived(max >= thresholds.single || sum >= thresholds.tip);
  let nearing = $derived(!tipped && sum >= thresholds.near);

  let verdictClass = $derived(tipped ? 'agent' : nearing ? 'nearing' : 'chatbot');
  let verdictWord = $derived(
    tipped ? 'Agent-team zone' : nearing ? 'Nearing the line' : 'Chatbot zone'
  );

  // labels of the dials that are "hot" (>= single threshold), lowercased
  let hot = $derived(
    dials.filter((_, i) => vals[i] >= thresholds.single).map((d) => d.label.toLowerCase())
  );

  let whyLine = $derived(
    tipped
      ? hot.length
        ? hot.join(' & ') + (hot.length > 1 ? ' are' : ' alone is') + ' enough.'
        : 'No single dial maxes — but together they cross the line.'
      : nearing
        ? 'Leaning towards a team. Not quite over the line.'
        : 'Still a single-conversation job.'
  );

  let fillWidth = $derived(Math.min(100, (sum / 40) * 100));
  let fillBg = $derived(
    tipped
      ? 'linear-gradient(90deg,#A78BFA,#D98C9C,#F2B66D)'
      : nearing
        ? '#F2B66D'
        : '#A78BFA'
  );
  let tipLeft = $derived((thresholds.tip / 40) * 100);
</script>

<div class="tw">
  <div id="dials">
    {#each dials as d, i (d.id)}
      <div class="dial" class:hot={vals[i] >= thresholds.single} id={'dial-' + d.id}>
        <div class="row"><span class="dl">{d.label}</span></div>
        <input
          type="range"
          min="0"
          max="10"
          aria-label={d.label}
          bind:value={vals[i]}
        />
        <div class="ends"><span>{d.lo}</span><span>{d.hi}</span></div>
      </div>
    {/each}
  </div>
  <div class="readout">
    <div class="verdict {verdictClass}" id="verdict">{verdictWord}</div>
    <div class="why" id="why">{whyLine}</div>
    <div class="meterwrap">
      <div class="meter"><div class="fill" id="fill" style="width:{fillWidth}%;background:{fillBg}"></div></div>
      <div class="tipline" id="tipline" style="left:{tipLeft}%"><span class="tipcap">tip point</span></div>
    </div>
    <div class="tiplabel"><span>chatbot zone</span><span>agent-team zone</span></div>
    <div class="tokenslot" id="tokenslot">
      {#if tipped}
        <div class="node node--agent" style="max-width:230px">
          <span class="klabel"><span class="cluster"><i></i><i></i><i></i></span>Agent team</span>
          <span class="nname">This is a staffing job now.</span>
        </div>
      {:else}
        <div class="slotrest">— one conversation, one owner —</div>
      {/if}
    </div>
  </div>
</div>

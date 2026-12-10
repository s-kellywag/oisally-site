<script lang="ts">
  // a pair of the opening's painted robots confers on the verified middle (optional)
  let { confer }: { confer?: { src: string; srcset: string } } = $props();
  // §3 — the verified-middle flow.
  // Single-open detail panel: which node's panel is open, or null.
  let open: 'in' | 'mid' | 'out' | null = $state(null);

  function vm(which: 'in' | 'mid' | 'out') {
    // toggle single-open: clicking the open one closes it, otherwise switch
    open = open === which ? null : which;
  }

  function vmKey(e: KeyboardEvent, which: 'in' | 'mid' | 'out') {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      vm(which);
    }
  }
</script>

<div class="flow" class:rbot-room-top={!!confer}>
  <div
    class="node node--human"
    onclick={() => vm('in')}
    onkeydown={(e) => vmKey(e, 'in')}
    tabindex="0"
    role="button"
    aria-expanded={open === 'in'}
    aria-controls="vm-in"
  >
    <span class="klabel"><span class="dot"></span>Human · input</span><span class="nname">Trusted data in</span>
  </div>
  <div class="conn" aria-hidden="true">→</div>
  <div
    class="node node--agent"
    onclick={() => vm('mid')}
    onkeydown={(e) => vmKey(e, 'mid')}
    tabindex="0"
    role="button"
    aria-expanded={open === 'mid'}
    aria-controls="vm-mid"
  >
    {#if confer}<span class="rbot-glow" style="right:6px;top:-110px;width:140px;height:110px"></span><img class="rbot rbot-confer" src={confer.src} srcset={confer.srcset} sizes="82px" alt="" aria-hidden="true" decoding="async" />{/if}
    <span class="klabel"><span class="cluster"><i></i><i></i><i></i></span>Agent · middle</span><span class="nname">The <span class="gw">verified</span> middle</span>
  </div>
  <div class="conn" aria-hidden="true">→</div>
  <div
    class="node node--human"
    onclick={() => vm('out')}
    onkeydown={(e) => vmKey(e, 'out')}
    tabindex="0"
    role="button"
    aria-expanded={open === 'out'}
    aria-controls="vm-out"
  >
    <span class="klabel"><span class="dot"></span>Human · output</span><span class="nname">Comprehending review</span>
  </div>
</div>

<div class="detail" class:on={open === 'in'} id="vm-in">
  <h3>Trusted data in</h3>
  <p>Real data, checked by people I trust — not whatever the model can scrape or guess.</p>
  <div class="mock">
    <div class="bar"></div>
    <div class="head"><i></i><i></i><i></i><span>Source check</span></div>
    <div class="body">
      <div class="skel" style="width:80%"></div>
      <div class="skel" style="width:60%"></div>
      <div class="chiprow"><span class="tag verified">✓ Verified source</span><span class="tag verified">✓ Owner reviewed</span></div>
    </div>
  </div>
</div>

<div class="detail" class:on={open === 'mid'} id="vm-mid">
  <h3>The verified middle</h3>
  <p>The agent re-presents the trusted data, flags its own discrepancies and questions, and writes in my coached voice.</p>
  <div class="mock">
    <div class="bar"></div>
    <div class="head"><i></i><i></i><i></i><span>Agent worklog</span></div>
    <div class="body">
      <div class="skel" style="width:90%"></div>
      <div class="skel" style="width:70%"></div>
      <div class="chiprow"><span class="tag flag">⚑ Flagged — needs human</span><span class="tag flag">⚑ Confirm figure</span></div>
    </div>
  </div>
</div>

<div class="detail" class:on={open === 'out'} id="vm-out">
  <h3>Comprehending review out</h3>
  <p>Nothing ships until a human who understands the material has reviewed it.</p>
  <div class="mock">
    <div class="bar"></div>
    <div class="head"><i></i><i></i><i></i><span>System Reliability — Executive Summary</span></div>
    <div class="body">
      <div class="skel" style="width:75%"></div>
      <div class="skel" style="width:88%"></div>
      <div style="height:38px;border-radius:6px;background:repeating-linear-gradient(90deg,rgba(196,181,253,.16),rgba(196,181,253,.16) 14px,rgba(196,181,253,.05) 14px,rgba(196,181,253,.05) 28px);margin:8px 0;border:1px solid var(--bdr)"></div>
      <div class="chiprow"><span class="tag coached">Voice-coached</span><span class="tag verified">✓ Reviewed — human</span></div>
    </div>
  </div>
</div>

<div class="prose" style="margin-top:24px">
  <p>Underneath that sits a quieter move. Before any of it, I do the legwork on establishing the tone and format and gathering feedback early on myself — not from distrust, but to build my own sense of the terrain, enough to ground the agents and steer them when they drift.</p>
  <p><b>The verified middle gives you the shape of delegation. How hard you watch it is a separate dial — a tension, not a switch.</b></p>
</div>

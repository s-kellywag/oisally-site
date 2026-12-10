<script lang="ts">
  import { onMount } from 'svelte';

  type ScriptStep = { you: string; bot: string; next: string };

  const HSCRIPT: ScriptStep[] = [
    {
      you: '“Summarise the quarter’s data into an exec brief.”',
      bot: 'Here’s a draft of section 1. I don’t have the revenue figures — paste them and I’ll continue.',
      next: '▷ Paste the figures & send',
    },
    {
      you: '[you paste the figures]',
      bot: 'Updated. Heads up — this total doesn’t match the one from the first pass. Which is right?',
      next: '▷ Reconcile the mismatch & resend',
    },
    {
      you: '[you reconcile the numbers]',
      bot: 'Got it. Which framing do you want — risk-first or results-first?',
      next: '▷ Pick a framing & resend',
    },
    {
      you: '“Results-first.”',
      bot: 'Here are three sections — you’ll need to combine these into one flow.',
      next: '▷ Stitch the fragments & resend',
    },
    {
      you: '[you stitch the fragments]',
      bot: 'Done — though the tone reads generic. Want to re-specify the voice?',
      next: '▷ One more pass…',
    },
  ];

  // Past the end of the script, every further send falls back to this exchange.
  const FALLBACK: ScriptStep = {
    you: '[you tweak it again]',
    bot: 'Closer. Still not quite — one more pass?',
    next: '▷ One more pass…',
  };

  const FIRST_LABEL = '▷ Send the first prompt';

  // ── the quarter's raw data (the task's own words; the four sources are the minimum
  //    names needed to show context dropping away in chatbot mode)
  const SOURCES = ['Revenue figures', 'Tickets', 'Survey', 'Notes'];
  // the three agents in team mode, as already labelled on this page
  const AGENTS = ['Agent · research', 'Agent · draft', 'Agent · QA'];
  const LINES: { w: string; gap?: boolean }[][] = [
    [{ w: 'Reliability' }, { w: 'metrics', gap: true }, { w: 'come' }, { w: 'from' }, { w: 'the' }, { w: 'engineering', gap: true }, { w: 'data' }, { w: 'owners', gap: true }],
    [{ w: 'flags' }, { w: 'its', gap: true }, { w: 'own' }, { w: 'discrepancies', gap: true }],
    [{ w: 'in' }, { w: 'a' }, { w: 'voice', gap: true }, { w: 'I’ve' }, { w: 'coached', gap: true }, { w: 'it' }, { w: 'on', gap: true }],
  ];

  let { walker }: { walker?: { src: string; srcset: string } } = $props();

  // ── reactive state ─────────────────────────────────────────────
  let mode: 'chat' | 'team' = $state('chat');
  let worklog: { you: string; bot: string }[] = $state([]);
  let reduce = $state(false);

  // chatbot mode
  let trips = $derived(worklog.length);
  let roleGlue = $derived(trips >= 2);
  let footVisible = $derived(trips >= 3);
  // from the third turn the earliest context drops out of the conversation, one source per turn
  let forgotten = $derived(Math.max(0, Math.min(SOURCES.length - 1, trips - 2)));
  let sendLabel = $derived(trips === 0 ? FIRST_LABEL : trips < HSCRIPT.length ? HSCRIPT[trips].next : FALLBACK.next);

  let teamStep = $state(0);   // 0 not briefed, 1..3 sections in, 4 waiting for you, 5 approved
  let teamBriefed = $derived(teamStep >= 1);
  let carrying = $state(-1);  // which section the walker is carrying in
  let live = $state('');
  let logEl: HTMLElement;
  $effect(() => { worklog.length; if (logEl) requestAnimationFrame(() => logEl.scrollTo({ top: logEl.scrollHeight, behavior: reduce ? 'auto' : 'smooth' })); });
  let timers: ReturnType<typeof setTimeout>[] = [];
  let agentsEl: HTMLElement;
  let walkerEl: HTMLImageElement;
  let agentEls: HTMLElement[] = [];
  let reviewedEl: HTMLElement;
  let docEl: HTMLElement;
  import { tick } from 'svelte';

  function setMode(m: 'chat' | 'team') { mode = m; }

  function sendStep() {
    const s = trips < HSCRIPT.length ? HSCRIPT[trips] : FALLBACK;
    worklog = [...worklog, { you: s.you, bot: s.bot }];
    live = `Round-trips: ${worklog.length}`;
  }

  async function briefTeam() {
    if (teamStep > 0 && teamStep < 5) return;
    timers.forEach(clearTimeout); timers = [];
    teamStep = 0; await tick();
    teamStep = 0.5; // briefed: the first agent is starting
    const gap = reduce ? 0 : 1300;
    AGENTS.forEach((a, i) => timers.push(setTimeout(() => { carrying = i; live = a; carry(i); }, i * gap + 200),
      setTimeout(() => { teamStep = i + 1; carrying = -1; }, i * gap + (reduce ? 0 : 1100))));
    timers.push(setTimeout(() => { teamStep = 4; live = 'Human · output'; }, AGENTS.length * gap + (reduce ? 0 : 200)));
    await tick(); agentsEl?.focus();
    if (window.matchMedia('(max-width: 899px)').matches) docEl?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  function carry(i: number) {
    if (reduce || !walkerEl || !agentEls[i]) return;
    const row = agentEls[i], y = row.offsetTop + (row.offsetHeight - walkerEl.offsetHeight) / 2;
    const span = Math.max(80, Math.min(260, row.offsetWidth * 0.55));
    walkerEl.getAnimations().forEach((a) => a.cancel());
    walkerEl.animate([
      { transform: `translate(${-span}px, ${y}px)`, opacity: 0 },
      { transform: `translate(${-span * 0.82}px, ${y}px)`, opacity: 1, offset: 0.12 },
      { transform: `translate(${6}px, ${y}px)`, opacity: 1, offset: 0.8 },
      { transform: `translate(${6}px, ${y}px)`, opacity: 0, offset: 1 },
    ], { duration: 1150, easing: 'ease-out', fill: 'forwards' });
  }

  async function approve() { teamStep = 5; live = '✓ Reviewed — human'; await tick(); reviewedEl?.focus(); }

  onMount(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduce = mq.matches;
    return () => timers.forEach(clearTimeout);
  });
</script>

<div class="hooktask">TASK — turn a quarter of raw data into an exec-ready brief</div>
<div class="seg" role="radiogroup" aria-label="Mode" style="margin-top:12px">
  <button role="radio" aria-checked={mode === 'chat'} onclick={() => setMode('chat')}>Asking a chatbot</button>
  <button role="radio" aria-checked={mode === 'team'} onclick={() => setMode('team')}>Running a team</button>
</div>
<p class="hookcap">Same task — first as the worker, then as the director. Watch what changes, and what doesn’t.</p>

<div class="card hookcard"><div class="pad hk-grid" class:hk-team={mode === 'team'}>
  <!-- 1. the quarter's raw data -->
  <div class="hk-col hk-src">
    <p class="ownlabel">A quarter of raw data</p>
    <ul class="hk-tiles">
      {#each SOURCES as src, i}
        <li class="hk-tile" class:hk-gone={mode === 'chat' && i < forgotten} class:hk-used={mode === 'team' && teamStep >= 1}>
          <span class="hk-tdot"></span>{src}{#if mode === 'chat' && i < forgotten}<span class="wf-sr"> (forgotten)</span>{/if}
        </li>
      {/each}
    </ul>
  </div>

  <div class="hk-col hk-work">
    <div class:hk-off={mode !== 'chat'} inert={mode !== 'chat'}>
      <p class="modeinstr">You’re the human in a chatbot session. Each click takes your next turn — watch how often the work bounces back to you.</p>
      <div class="ledger">
        <span>Round-trips: {trips}</span>
        <span>{#if roleGlue}Your role: <b>the glue</b> — you stitch every turn{:else}Your role: —{/if}</span>
      </div>
      <div class="worklog" aria-live="off" bind:this={logEl}>
        {#if worklog.length === 0}
          <div class="wl-empty">Empty so far — take the first turn below.</div>
        {:else}
          {#each worklog as entry, i (i)}
            <div class="wl-you">You — {entry.you}</div>
            <div class="wl-bot">Chatbot — {entry.bot}</div>
          {/each}
        {/if}
      </div>
      <button class="sendbtn" onclick={() => sendStep()}>{sendLabel}</button>
      <p class="hookfoot" class:hk-hide={!footVisible}>This is the seat that doesn’t scale.</p>
    </div>

    <div class:hk-off={mode !== 'team'} inert={mode !== 'team'}>
      <p class="modeinstr">Now you direct. You brief the team once — they run the grind, you own the result.</p>
      <div class="brieffield">Your brief: "Turn the quarter’s raw data into an exec brief." You set the source (trusted data owners), the audience (execs), and the voice (yours).</div>
      <button class="sendbtn" disabled={teamStep > 0 && teamStep < 5} onclick={() => briefTeam()}>{teamStep > 0 && teamStep < 5 ? '✓ Briefed once' : '▷ Brief the team once'}</button>
      <div class="hk-team-row" bind:this={agentsEl} tabindex="-1" aria-label="Agent · research, Agent · draft, Agent · QA">
        {#each AGENTS as a, i}
          <div bind:this={agentEls[i]} class="node node--agent hk-agent" class:hk-busy={carrying === i} class:hk-done={teamStep >= i + 1}><span class="klabel"><span class="cluster"><i></i><i></i><i></i></span>{a}</span></div>
        {/each}
        {#if walker}<img class="hk-walker" bind:this={walkerEl} src={walker.src} srcset={walker.srcset} sizes="44px" alt="" aria-hidden="true" decoding="async" />{/if}
      </div>
    </div>
  </div>

  <div class="hk-col hk-brief">
    <div class="hk-doc" bind:this={docEl} class:hk-polished={mode === 'team' && teamStep >= 5}>
      <div class="hk-dochead"><span class="klabel"><span class="dot"></span>The brief</span>
        <span class="ownstamp">{mode === 'chat' ? 'owner: you — every step done by hand' : 'owner: you — the team did the steps'}</span></div>
      {#each [0, 1, 2] as i}
        {@const filledChat = mode === 'chat' && trips > i}
        {@const filledTeam = mode === 'team' && teamStep >= i + 1}
        <div class="hk-sec" class:hk-patchy={filledChat} class:hk-solid={filledTeam}>
          <p class="hk-line">{#if filledTeam}{LINES[i].map((x) => x.w).join(' ')}{:else if filledChat}{#each LINES[i] as x}{#if x.gap && trips <= 4 + i}<span class="hk-blank" aria-hidden="true"></span>{' '}{:else}{x.w}{' '}{/if}{/each}{:else}<span class="hk-ph"></span><span class="hk-ph hk-ph2"></span>{/if}</p>
          {#if filledTeam}<span class="hk-by">{AGENTS[i].replace('Agent · ', '')}</span>{/if}
          {#if filledChat && trips > 3 + i}<span class="hk-flag">⚑</span>{/if}
        </div>
      {/each}
      <div class="hk-gate" class:hk-on={mode === 'team' && teamStep === 4} class:hk-ok={mode === 'team' && teamStep >= 5}>
        <span class="klabel"><span class="dot"></span>Human · output</span>
        {#if mode === 'team' && teamStep === 4}<button class="sendbtn hk-approve" onclick={() => approve()}>✓ Approve</button>
        {:else if mode === 'team' && teamStep >= 5}<span class="tag verified" tabindex="-1" bind:this={reviewedEl}>✓ Reviewed — human</span>{/if}
      </div>
    </div>
  </div>

  <!-- 4. the tally, side by side -->
  <div class="hk-tally" aria-label="Asking a chatbot vs Running a team">
    <div><span class="ownlabel">Asking a chatbot</span><span class="hk-num">Round-trips: {trips || '—'}</span><span class="hk-role">{#if roleGlue}Your role: <b>the glue</b>{:else}&nbsp;{/if}</span></div>
    <div><span class="ownlabel">Running a team</span><span class="hk-num">{teamStep >= 5 ? 'Round-trips: just 1 — the brief' : 'Round-trips: —'}</span><span class="hk-role">{#if teamStep >= 5}Your role: <b>the director</b>{:else}&nbsp;{/if}</span></div>
  </div>
  <p class="teamnote hk-note" class:hk-hide={!(mode === 'team' && teamStep >= 5)}>The system ran the grind. You directed it — and the brief still has your name on it.</p>
  <p class="wf-sr" aria-live="polite">{live}</p>
</div></div>

<div class="legend">
  <span><i class="sw human"></i>Human — you own the ends</span>
  <span><i class="sw agent"></i>Agent — the workforce</span>
  <span><i class="sw artifact"></i>Artefact</span>
</div>

<script lang="ts">
  import { onMount, tick } from 'svelte';
  import {
    buildPositionedDots,
    stackBands,
    dotStateAt,
    keyEntriesAt,
    resolveDotRecord,
    dotMatchesFilters,
    aiCapabilityValues,
    STEPS,
    KEY_ENTRIES,
    INSETS,
    FINAL_STEP,
    STEP_MAP_RECEDES,
    STEP_STACK_VISIBLE,
    LAYER_LABELS,
    KIND_LABELS,
    LAYER_ORDER,
    type PositionedDot,
    type DotFilters,
    type LayerId,
    type DotKind,
  } from '../../lib/latam-ai/display';

  const dots: PositionedDot[] = buildPositionedDots();

  // Version B: every dot leaves the map together, on the step the stack
  // appears, so no dot is ever left sitting on top of a band it does not
  // belong to. They settle top band first, left to right: an order the eye
  // can follow, not a scatter.
  const flightDelay = new Map(
    dots.map((d) => [
      d.id,
      LAYER_ORDER.indexOf(d.layer) * 90 + Math.round((d.stackPos.x - 96) / 62) * 14,
    ]),
  );
  // Each encoding is taught inside the step that introduces it, in the
  // key's own words, instead of in a separate legend panel.
  const keyFor = (ids: number[]) => KEY_ENTRIES.filter((k) => ids.includes(k.id));
  const bands = stackBands(dots);
  const aiValues = aiCapabilityValues(dots);

  // Poster-first: server render = final state. JS + motion => scrollytell.
  let step = $state(FINAL_STEP);
  let scrolly = $state(false);
  let mounted = $state(false);
  let filters = $state<DotFilters>({ layer: null, kind: null, ai: null });
  let selectedId = $state<string | null>(null);

  let stepsEl = $state<HTMLElement | null>(null);

  const explorerActive = $derived(mounted && step === FINAL_STEP);
  const mapFaded = $derived(step >= STEP_MAP_RECEDES);
  const stackOn = $derived(step >= STEP_STACK_VISIBLE);
  const keyEntries = $derived(keyEntriesAt(step));
  const activeStep = $derived(STEPS[step]);
  const anyFilter = $derived(Boolean(filters.layer || filters.kind || filters.ai));
  const matchedIds = $derived(
    new Set(dots.filter((d) => dotMatchesFilters(d, filters)).map((d) => d.id)),
  );
  const selected = $derived(
    selectedId ? resolveDotRecord(dots.find((d) => d.id === selectedId)!) : null,
  );

  // The map is 130 KB of decorative SVG: it is fetched as its own chunk when the island hydrates (one
  // viewport before the section), not inlined in the page HTML. It fills a box that is already sized
  // (absolute, inset 0), so nothing moves when it arrives.
  let mapMarkup = $state('');

  onMount(() => {
    mounted = true;
    import('../../assets/latam-ai/latam-map.svg?raw').then((m) => { mapMarkup = m.default; });
    const nq = window.matchMedia('(max-width: 899px)');
    narrow = nq.matches;
    nq.addEventListener?.('change', () => (narrow = nq.matches));
    const pq = window.matchMedia('(max-width: 640px)');
    phone = pq.matches;
    pq.addEventListener?.('change', () => (phone = pq.matches));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return; // stay on the poster; explorer still works
    scrolly = true;
    step = 0;
  });

  $effect(() => {
    if (!scrolly || !stepsEl) return;
    const cards = Array.from(stepsEl.querySelectorAll<HTMLElement>('.mc-step'));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            step = Number((e.target as HTMLElement).dataset.i);
          }
        }
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    );
    cards.forEach((c) => io.observe(c));
    return () => io.disconnect();
  });

  // The key belongs to the pinned picture: it appears when the map pins, not while the section is still scrolling in.
  // On phones the step cards fade out under the key as they pass it, so text never lies on text. Paint only, no layout.
  let stickyEl = $state<HTMLElement | null>(null);
  let pinned = $state(false);
  $effect(() => {
    if (!scrolly || !stickyEl || !stepsEl) return;
    const sticky = stickyEl, steps = stepsEl;
    const key = sticky.querySelector<HTMLElement>('.mc-key');
    let raf = 0;
    const tick = () => {
      raf = 0;
      pinned = sticky.getBoundingClientRect().top <= 2;
      const cut = phone && key && pinned ? key.getBoundingClientRect().bottom + 10 : 0;
      steps.querySelectorAll<HTMLElement>('.mc-card').forEach((c) => {
        const d = cut ? Math.max(0, Math.min(cut - c.getBoundingClientRect().top, 4000)) : 0;
        c.style.setProperty('--cut', d ? `${Math.round(d)}px` : '0px');
        c.classList.toggle('under-key', d > 0);
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    on();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  });

  function dotAria(d: PositionedDot): string {
    const bits = [d.name, KIND_LABELS[d.kind], LAYER_LABELS[d.layer]];
    if (d.ghost) bits.push('built outside Brazil, no local presence');
    if (d.opportunity) bits.push('documented gap');
    return bits.join(' — ');
  }

  // Record panel focus: move into the record when it opens, Escape closes it,
  // and focus goes back to the dot that opened it.
  let recordCloseEl = $state<HTMLButtonElement | null>(null);
  let openerEl: Element | null = null;

  async function openDot(id: string, opener?: Element | null) {
    if (!explorerActive) return;
    if (selectedId === id) { closeRecord(); return; }
    selectedId = id;
    openerEl = opener ?? null;
    await tick();
    recordCloseEl?.focus();
  }

  function closeRecord() {
    selectedId = null;
    (openerEl as HTMLElement | SVGElement | null)?.focus?.();
    openerEl = null;
  }

  function onRecordKey(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); closeRecord(); }
  }

  function onDotKey(e: KeyboardEvent, id: string) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openDot(id, e.currentTarget as Element);
    }
  }

  // Explorer chrome stays out of the way: filters sit behind a toggle, and the
  // key folds to its heading once the explorer is live (it has done its job).
  let filtersOpen = $state(false);
  let keyOpen = $state(true);
  // on narrow screens (to 899px) the key folds from the stack's first step, so it never sits on the bands
  // on phones (to 640px) there is no room beside the picture: the key stays folded to its heading
  // (open it any time to glance back) and each step card carries the entry it introduces
  let narrow = $state(false);
  let phone = $state(false);
  const keyFoldable = $derived(explorerActive || (scrolly && (phone || (narrow && step >= STEP_STACK_VISIBLE))));
  $effect(() => { keyOpen = !keyFoldable; });

  function setFilter<K extends keyof DotFilters>(key: K, value: DotFilters[K]) {
    filters = { ...filters, [key]: filters[key] === value ? null : value };
  }

  const kindFilterOptions: { value: DotKind | 'ghost' | 'gap'; label: string }[] = [
    { value: 'platform', label: 'Platforms' },
    { value: 'tool', label: 'Tools & companies' },
    { value: 'institution', label: 'Institutions & policy' },
    { value: 'sector', label: 'Creative sectors' },
    { value: 'ghost', label: 'Built outside Brazil' },
    { value: 'gap', label: 'Documented gaps' },
  ];

  function fmtAi(v: string): string {
    return v.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  const confLabels: Record<string, string> = {
    high: 'High confidence',
    medium: 'Medium confidence',
    low: 'Emerging / open',
  };

  // Off-map label anchors (map phase only)
  // off-map places sit in framed insets (ported from version A, c444307)
  const offMapLabels = INSETS.map((i) => ({ x: i.labelAnchor === 'end' ? i.x + i.width : i.x, y: i.y - 12, anchor: i.labelAnchor, text: i.label }));

  const cityLabels = [
    { x: 736, y: 604, text: 'São Paulo' },
    { x: 769, y: 594, text: 'Rio' },
    { x: 762, y: 545, text: 'Belo Horizonte' },
    { x: 710, y: 624, text: 'Curitiba' },
    { x: 826, y: 374, text: 'João Pessoa', anchor: 'end' },
  ] as const;
</script>

<section class="mc" class:scrolly class:map-faded={mapFaded} class:stack-on={stackOn} class:explorer={explorerActive}>
  <div class="mc-sticky" bind:this={stickyEl}>
    <div class="mc-canvas" aria-label="The 72 things found in the research, placed on the map of Latin America and on the five layers of a creator business.">
      <div class="mc-mapwrap" aria-hidden="true">{@html mapMarkup}</div>

      <svg class="mc-overlay" viewBox="0 0 880 1020" role="group" aria-label="Ecosystem dots">
        <!-- Broken bridge (geographic argument, step 3 of the prologue) -->
        <g class="mc-bridge" class:on={scrolly && activeStep.id === 'm3'} aria-hidden="true">
          <path d="M 108 78 C 240 130, 330 180, 396 232" fill="none" />
          <path class="mc-bridge-after" d="M 452 278 C 500 312, 540 340, 566 362" fill="none" />
          <path class="mc-bridge-break" d="M 412 240 l 22 24 m 0 -24 l -22 24" fill="none" />
        </g>

        <!-- Stack bands -->
        <g class="mc-stack" class:on={stackOn}>
          {#each bands as b}
            <g
              class="mc-band"
              class:band-hi={scrolly && activeStep.highlightLayer === b.layer}
              class:band-filter-hi={explorerActive && filters.layer === b.layer}
            >
              <rect x={b.x} y={b.y} width={b.width} height={b.height} rx="14" />
              <text x={b.x + 22} y={b.y + 34} class="mc-band-label">{b.label}</text>
              <text x={b.x + b.width - 22} y={b.y + 34} text-anchor="end" class="mc-band-count">{b.count}</text>
            </g>
          {/each}
        </g>

        <!-- The 72 dots. They originate in place and fly map → stack. -->
        {#each dots as d, i (d.id)}
          {@const st = dotStateAt(step, d)}
          {@const pos = (scrolly ? step >= STEP_STACK_VISIBLE : st.atStack) ? d.stackPos : d.mapPos}
          {@const filteredOut = explorerActive && anyFilter && !matchedIds.has(d.id)}
          <g
            class="mc-dot k-{d.kind}"
            class:is-visible={st.visible}
            class:is-ghost={st.ghostStyled}
            class:is-gap={st.gapStyled}
            class:is-coloured={st.coloured}
            class:is-hi={st.highlighted}
            class:is-dim={st.dimmed || filteredOut}
            class:is-selected={selectedId === d.id}
            style="transform: translate({pos.x}px, {pos.y}px); transition-delay: {scrolly ? flightDelay.get(d.id) : 0}ms"
            role={explorerActive ? 'button' : undefined}
            tabindex={explorerActive ? 0 : undefined}
            aria-label={explorerActive ? dotAria(d) : undefined}
            aria-hidden={!explorerActive}
            onclick={(e) => openDot(d.id, e.currentTarget)}
            onkeydown={(e) => onDotKey(e, d.id)}
          >
            <circle r="9" class="mc-dot-hit" />
            <circle r="7.5" class="mc-dot-mark" />
            <circle r="16" class="mc-dot-ring" />
            <title>{d.name}{d.annotation ? ` — ${d.annotation}` : ''}</title>
          </g>
        {/each}
        <!-- Off-map + city labels (map phase), drawn above the dots -->
        <g class="mc-maplabels" class:on={!stackOn && step >= 1} aria-hidden="true">
          {#each offMapLabels as l}
            <text x={l.x} y={l.y} text-anchor={l.anchor} class="mc-label">{l.text}</text>
          {/each}
          {#each INSETS as ins (ins.id)}<rect class="mc-inset" x={ins.x} y={ins.y} width={ins.width} height={ins.height} rx="12" />{/each}
          {#each cityLabels as l}
            <text x={l.x} y={l.y} text-anchor={'anchor' in l ? l.anchor : 'start'} class="mc-label mc-label-city">{l.text}</text>
          {/each}
        </g>

      </svg>

      <!-- Accumulating key — doubles as the poster legend -->
      <aside class="mc-key" class:unpinned={scrolly && !pinned} class:collapsed={keyFoldable && !keyOpen} aria-label="How to read this">
        {#if keyFoldable}
          <h4><button class="mc-key-toggle" aria-expanded={keyOpen} onclick={() => (keyOpen = !keyOpen)}>How to read this</button></h4>
        {:else}
          <h4>How to read this</h4>
        {/if}
        <ul>
          {#each keyEntries as k (k.id)}
            <li class:fresh={scrolly && !explorerActive && activeStep.keyArrivals.includes(k.id)}>
              <span class="mc-key-glyph g-{k.glyph}" aria-hidden="true"></span>
              <span>{k.text}</span>
            </li>
          {/each}
        </ul>
      </aside>

      <!-- Explorer filters (unlock on the final step) -->
      {#if explorerActive}
        <div class="mc-filters" class:open={filtersOpen} class:shifted={!!selected} role="group" aria-label="Explorer filters">
          <button class="mc-filter-toggle" aria-expanded={filtersOpen} aria-controls="mc-filter-body" onclick={() => (filtersOpen = !filtersOpen)}>Filter{#if anyFilter}<span class="mc-filter-toggle-n">{matchedIds.size} of {dots.length} dots</span>{/if}</button>
          <div class="mc-filter-body" id="mc-filter-body">
          <div class="mc-filter-row">
            <span class="mc-filter-label">Layer</span>
            {#each LAYER_ORDER as layer}
              <button
                class="mc-pill"
                class:active={filters.layer === layer}
                aria-pressed={filters.layer === layer}
                onclick={() => setFilter('layer', layer as LayerId)}
              >{LAYER_LABELS[layer]}</button>
            {/each}
          </div>
          <div class="mc-filter-row">
            <span class="mc-filter-label">Kind</span>
            {#each kindFilterOptions as o}
              <button
                class="mc-pill"
                class:active={filters.kind === o.value}
                aria-pressed={filters.kind === o.value}
                onclick={() => setFilter('kind', o.value)}
              >{o.label}</button>
            {/each}
          </div>
          <div class="mc-filter-row">
            <span class="mc-filter-label">AI capability</span>
            {#each aiValues as v}
              <button
                class="mc-pill"
                class:active={filters.ai === v}
                aria-pressed={filters.ai === v}
                onclick={() => setFilter('ai', v)}
              >{fmtAi(v)}</button>
            {/each}
          </div>
          {#if anyFilter}
            <p class="mc-filter-count">{matchedIds.size} of {dots.length} dots</p>
          {/if}
          </div>
        </div>
      {/if}

      <!-- Record panel -->
      {#if selected}
        <aside class="mc-record" aria-label="Record: {selected.dot.name}" onkeydown={onRecordKey}>
          <button class="mc-record-close" bind:this={recordCloseEl} onclick={closeRecord} aria-label="Close record">&times;</button>
          <p class="mc-record-kind">
            {KIND_LABELS[selected.dot.kind]} · {LAYER_LABELS[selected.dot.layer]} · {selected.dot.geo}
          </p>
          <h4>{selected.dot.name}</h4>
          {#if selected.dot.annotation}
            <p class="mc-record-annotation">{selected.dot.annotation}</p>
          {/if}
          {#if selected.dot.ghost}
            <p class="mc-record-flag">Built outside Brazil — no Pix, no BRL, no nota fiscal.</p>
          {/if}
          {#if selected.dot.opportunity}
            <p class="mc-record-flag flag-gap">Documented gap — nothing exists yet.</p>
          {/if}
          {#if selected.memberNodes.length > 1}
            <p class="mc-record-merged">Merged evidence — {selected.memberNodes.length} research records behind this dot.</p>
          {/if}
          {#each selected.memberNodes as n (n.id)}
            <div class="mc-record-member">
              <p class="mc-record-conf">{confLabels[n.confidenceLevel] ?? n.confidenceLevel}</p>
              <p><strong>Brazil relevance.</strong> {n.brazilSpecificRelevance}</p>
              {#if n.usComparison}<p><strong>U.S. comparison.</strong> {n.usComparison}</p>{/if}
              {#if n.productImplication}<p><strong>Product implication.</strong> {n.productImplication}</p>{/if}
            </div>
          {/each}
          {#if selected.mergedSources.length > 0}
            <div class="mc-record-sources">
              <h5>Sources ({selected.mergedSources.length})</h5>
              <ul>
                {#each selected.mergedSources as s (s.id)}
                  <li>
                    {#if s.url}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>{:else}{s.title}{/if}
                    <span class="mc-source-meta"> — {s.publisher}{s.datePublished ? `, ${s.datePublished}` : ''}</span>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}
        </aside>
      {/if}
    </div>
  </div>

  <!-- Step cards (scrollytell mode only; poster/no-JS never renders these) -->
  {#if scrolly}
    <div class="mc-steps" bind:this={stepsEl}>
      {#each STEPS as s, i (s.id)}
        <div class="mc-step" data-i={i}>
          <div class="mc-card" class:mc-card-active={step === i}>
            <p class="mc-card-phase">{s.phase === 'map' ? 'The map' : 'The stack'} · <span class="mc-card-n">{i + 1}/{STEPS.length}</span></p>
            <h4>{s.title}</h4>
            <p>{s.body}</p>
            {#if s.keyArrivals.length}
              <ul class="mc-card-key" aria-label="How to read this">
                {#each keyFor(s.keyArrivals) as k (k.id)}
                  <li><span class="mc-key-glyph g-{k.glyph}" aria-hidden="true"></span><span>{k.text}</span></li>
                {/each}
              </ul>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</section>

<style>
  .mc {
    position: relative;
    width: 100%;
  }

  .mc-sticky {
    position: sticky;
    top: 0;
    height: 100svh;
    overflow: hidden;
  }

  .mc-canvas {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .mc-mapwrap,
  .mc-overlay {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .mc-mapwrap :global(svg) {
    width: 100%;
    height: 100%;
    display: block;
  }

  .mc-mapwrap {
    transition: opacity 900ms ease;
  }

  .map-faded .mc-mapwrap {
    opacity: 0.07;
  }

  /* ── Bridge ── */
  .mc-bridge {
    opacity: 0;
    transition: opacity 600ms ease;
  }

  .mc-bridge.on {
    opacity: 1;
  }

  .mc-bridge path {
    stroke: var(--cs-text);
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-dasharray: 3 9;
  }

  .mc-bridge .mc-bridge-after {
    opacity: 0.3;
  }

  .mc-bridge .mc-bridge-break {
    stroke: var(--cs-pink);
    stroke-width: 3;
    stroke-dasharray: none;
  }

  /* ── Labels ── */
  .mc-maplabels {
    opacity: 0;
    transition: opacity 600ms ease;
  }

  .mc-maplabels.on {
    opacity: 1;
  }

  .mc-label {
    font-family: 'DM Sans', sans-serif;
    font-size: 17px;
    letter-spacing: 0.04em;
    fill: var(--cs-muted);
  }

  .mc-label-city {
    font-size: 14px;
    fill: var(--cs-text);
    opacity: 0.75;
  }

  /* Poster / non-scrolly: no map labels (map is a watermark) */
  .mc:not(.scrolly) .mc-maplabels {
    opacity: 0;
  }

  /* ── Stack ── */
  .mc-stack {
    opacity: 0;
    transition: opacity 700ms ease;
  }

  .mc-stack.on {
    opacity: 1;
  }

  .mc-band rect {
    fill: var(--cs-surface);
    stroke: var(--cs-border);
    stroke-width: 1.5;
    transition: stroke 400ms ease, fill 400ms ease;
  }

  .mc-band.band-hi rect,
  .mc-band.band-filter-hi rect {
    stroke: var(--cs-purple);
    stroke-width: 2.5;
  }

  .mc-band-label {
    font-family: 'Syne', sans-serif;
    font-size: 24px;
    font-weight: 600;
    fill: var(--cs-text);
  }

  .mc-band-count {
    font-family: 'DM Sans', sans-serif;
    font-size: 22px;
    fill: var(--cs-muted);
  }

  /* ── Dots ── */
  .mc-dot {
    transition: transform 1100ms cubic-bezier(0.65, 0, 0.35, 1);
    cursor: default;
    outline: none;
  }

  .mc-dot .mc-dot-hit {
    fill: transparent;
    stroke: none;
  }

  /* keyboard focus ring: a separate circle outside the (enlarged) mark, so it is never covered by it */
  .mc-dot .mc-dot-ring {
    fill: none;
    stroke: var(--cs-purple);
    stroke-width: 2.5;
    opacity: 0;
    pointer-events: none;
  }

  .mc-dot:focus-visible .mc-dot-ring {
    opacity: 1;
  }

  .mc-dot .mc-dot-mark {
    fill: var(--cs-text);
    stroke: var(--cs-text);
    stroke-width: 0;
    transform: scale(0);
    transform-origin: center;
    transform-box: fill-box;
    transition:
      transform 500ms cubic-bezier(0.16, 1, 0.3, 1),
      fill 500ms ease,
      stroke 500ms ease,
      opacity 400ms ease;
  }

  .mc-dot.is-visible .mc-dot-mark {
    transform: scale(1);
  }

  .k-platform { --dot: var(--cs-purple); }
  .k-tool { --dot: var(--cs-pink); }
  .k-institution { --dot: var(--cs-orange); }
  .k-sector { --dot: var(--cs-yellow); }

  .mc-dot.is-coloured .mc-dot-mark {
    fill: var(--dot);
    stroke: var(--dot);
  }

  /* Ghost: dashed hollow */
  .mc-dot.is-ghost .mc-dot-mark {
    fill: transparent !important;
    stroke-width: 2.5;
    stroke-dasharray: 4 4;
  }

  /* Gap: pink dashed */
  .mc-dot.is-gap .mc-dot-mark {
    fill: transparent !important;
    stroke: var(--cs-pink) !important;
    stroke-width: 2.5;
    stroke-dasharray: 3 5;
  }

  .mc-dot.is-hi .mc-dot-mark {
    transform: scale(1.45);
  }

  .mc-dot.is-dim .mc-dot-mark {
    opacity: 0.18;
  }

  .explorer .mc-dot {
    cursor: pointer;
  }

  .explorer .mc-dot:hover .mc-dot-mark,
  .explorer .mc-dot:focus-visible .mc-dot-mark,
  .mc-dot.is-selected .mc-dot-mark {
    transform: scale(1.5);
  }

  .mc-dot:focus-visible .mc-dot-mark,
  .mc-dot.is-selected .mc-dot-mark {
    stroke: var(--cs-text);
    stroke-width: 2;
    stroke-dasharray: none;
  }

  /* ── Key panel ── */
  .mc-key {
    position: absolute;
    top: 14px;
    right: 14px;
    max-width: min(320px, 52vw);
    background: color-mix(in srgb, var(--cs-bg) 92%, transparent);
    border: 1.5px solid var(--cs-border);
    border-radius: var(--cs-radius);
    padding: 14px 16px;
    z-index: 4;
  }

  .mc-key h4 {
    font-family: 'Syne', sans-serif;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin: 0 0 8px;
    color: var(--cs-text);
  }

  .mc-key ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .mc-key li {
    display: flex;
    gap: 8px;
    font-size: 11.5px;
    line-height: 1.45;
    color: var(--cs-muted);
    animation: mc-key-in 500ms ease;
  }

  /* the entry the active step introduces reads in full ink, so the key teaches in context */
  .mc-key li.fresh { color: var(--cs-text) !important; }

  .mc-inset { fill: none; stroke: var(--cs-muted); stroke-opacity: .45; stroke-width: 1.2; stroke-dasharray: 3 5; }

  @keyframes mc-key-in {
    from { opacity: 0; transform: translateY(4px); }
    to { opacity: 1; transform: none; }
  }

  .mc-card-key {
    list-style: none;
    margin: 14px 0 0;
    padding: 12px 0 0;
    border-top: 1px solid var(--cs-border);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .mc-card-key li {
    display: flex;
    gap: 10px;
    font-size: 13.5px;
    line-height: 1.5;
    color: #5f5380;
  }

  .mc-key-glyph {
    flex: 0 0 14px;
    width: 14px;
    height: 14px;
    margin-top: 2px;
    border-radius: 50%;
  }

  .g-dot { background: var(--cs-text); }
  .g-ghost { border: 2px dashed var(--cs-text); }
  .g-gap { border: 2px dashed var(--cs-pink); }
  .g-colour {
    background: conic-gradient(var(--cs-purple) 0 25%, var(--cs-pink) 0 50%, var(--cs-orange) 0 75%, var(--cs-yellow) 0);
  }
  .g-row {
    border-radius: 3px;
    border: 1.5px solid var(--cs-muted);
    height: 8px;
    margin-top: 5px;
  }

  /* ── Steps ── */
  .mc-steps {
    position: relative;
    z-index: 5;
    margin-top: -100svh;
    pointer-events: none;
  }

  .mc-step {
    min-height: 90svh;
    display: flex;
    align-items: center;
    padding: 0 clamp(16px, 4vw, 64px);
  }

  .mc-step:last-child {
    align-items: flex-start;
    padding-top: 8svh;
    min-height: 130svh;
  }

  .mc-card {
    pointer-events: auto;
    max-width: 340px;
    background: color-mix(in srgb, var(--cs-bg) 96%, transparent);
    border: 1.5px solid var(--cs-border);
    border-left: 4px solid var(--cs-purple);
    border-radius: var(--cs-radius);
    padding: 20px 22px;
    box-shadow: 0 6px 24px rgba(15, 10, 30, 0.08);
    opacity: 0.55;
    transition: opacity 300ms ease;
  }

  .mc-card-active {
    opacity: 1;
  }

  .mc-card-phase {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--cs-muted);
    margin: 0 0 6px;
  }

  .mc-card h4 {
    font-family: 'Syne', sans-serif;
    font-size: 18px;
    font-weight: 700;
    margin: 0 0 8px;
    color: var(--cs-text);
  }

  .mc-card p {
    font-size: 14px;
    line-height: 1.6;
    color: var(--cs-text);
    margin: 0;
  }

  /* ── Filters ── */
  .mc-filters {
    /* the page's standard viewport inset: the same clamp the step cards and the key use */
    --mc-inset: clamp(16px, 4vw, 64px);
    position: absolute;
    left: var(--mc-inset);
    right: var(--mc-inset);
    bottom: var(--mc-inset);
    z-index: 4;
    background: color-mix(in srgb, var(--cs-bg) 94%, transparent);
    border: 1.5px solid var(--cs-border);
    border-radius: var(--cs-radius);
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .mc-filter-row {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
  }

  .mc-filter-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--cs-muted);
    flex: 0 0 92px;
  }

  .mc-pill {
    font-family: 'Syne', sans-serif;
    font-size: 11px;
    font-weight: 600;
    padding: 4px 10px;
    border: 1px solid var(--cs-border);
    border-radius: var(--cs-radius-tag);
    background: transparent;
    color: var(--cs-muted);
    cursor: pointer;
    transition: all 0.15s;
  }

  .mc-pill:hover {
    border-color: var(--cs-purple);
    color: var(--cs-purple);
  }

  .mc-pill.active {
    background: var(--cs-purple);
    border-color: var(--cs-purple);
    color: #fff;
  }

  .mc-filter-count {
    font-size: 11px;
    color: var(--cs-muted);
    margin: 0;
  }

  /* ── Record panel ── */
  .mc-record {
    position: absolute;
    top: 14px;
    left: 14px;
    bottom: 14px;
    width: min(400px, calc(100vw - 28px));
    overflow-y: auto;
    z-index: 6;
    background: var(--cs-bg);
    border: 1.5px solid var(--cs-border);
    border-top: 4px solid var(--cs-purple);
    border-radius: var(--cs-radius);
    padding: 22px 24px;
    box-shadow: 0 10px 36px rgba(15, 10, 30, 0.16);
  }

  .mc-record-close {
    position: absolute;
    top: 10px;
    right: 12px;
    font-size: 22px;
    line-height: 1;
    background: none;
    border: none;
    color: var(--cs-muted);
    cursor: pointer;
    padding: 4px 8px;
  }

  .mc-record-kind {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--cs-muted);
    margin: 0 24px 6px 0;
  }

  .mc-record h4 {
    font-family: 'Syne', sans-serif;
    font-size: 20px;
    font-weight: 700;
    margin: 0 0 10px;
    color: var(--cs-text);
  }

  .mc-record-annotation,
  .mc-record-flag {
    font-size: 12px;
    font-style: italic;
    color: var(--cs-muted);
    border-left: 3px solid var(--cs-orange);
    padding-left: 10px;
    margin: 0 0 10px;
  }

  .mc-record-flag.flag-gap {
    border-left-color: var(--cs-pink);
  }

  .mc-record-merged {
    font-size: 12px;
    color: var(--cs-purple);
    font-weight: 600;
    margin: 0 0 10px;
  }

  .mc-record-member {
    border-top: 1px solid var(--cs-border);
    padding: 12px 0;
  }

  .mc-record-member p {
    font-size: 13px;
    line-height: 1.6;
    color: var(--cs-text);
    margin: 0 0 8px;
  }

  .mc-record-conf {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--cs-muted);
  }

  .mc-record-sources {
    border-top: 1px solid var(--cs-border);
    padding-top: 12px;
  }

  .mc-record-sources h5 {
    font-family: 'Syne', sans-serif;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin: 0 0 8px;
    color: var(--cs-text);
  }

  .mc-record-sources ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .mc-record-sources li {
    font-size: 12px;
    line-height: 1.5;
  }

  .mc-record-sources a {
    color: var(--cs-purple);
    text-decoration: underline;
  }

  .mc-source-meta {
    color: var(--cs-muted);
  }

  /* ── Mobile ── */
  @media (max-width: 640px) {
    .mc-key {
      max-width: 60vw;
      padding: 10px 12px;
    }

    .mc-key li {
      font-size: 10px;
    }

    .mc-card {
      max-width: none;
      margin: 0 auto;
    }

    .mc-step {
      align-items: flex-end;
      padding-bottom: 12svh;
    }

    .mc-filter-label {
      flex-basis: 100%;
    }

    .mc-record {
      top: auto;
      left: 8px;
      right: 8px;
      bottom: 8px;
      width: auto;
      max-height: 62svh;
    }
  }


  /* ── Explorer chrome: filters behind a toggle, key folds to its heading ── */
  .mc-filters { right: auto; max-width: calc(100% - 2 * var(--mc-inset)); }
  .mc-filters.open { right: var(--mc-inset); }
  .mc-filter-body { display: none; flex-direction: column; gap: 6px; }
  .mc-filters.open .mc-filter-body { display: flex; margin-top: 8px; }
  .mc-filter-toggle {
    align-self: flex-start; display: inline-flex; align-items: center; gap: 10px;
    font: inherit; font-size: 13px; color: var(--cs-text); background: transparent;
    border: 1px solid var(--cs-border); border-radius: 999px; padding: 6px 14px; cursor: pointer;
  }
  .mc-filter-toggle::after { content: ''; width: 6px; height: 6px; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: rotate(-135deg) translate(-1px, -1px); }
  .mc-filters.open .mc-filter-toggle::after { transform: rotate(45deg) translate(-2px, -2px); }
  .mc-filter-toggle-n { font-size: 12px; color: var(--cs-muted); }
  .mc-filters.shifted { left: calc(min(400px, 100vw - 28px) + 28px); }
  .mc-key { transition: opacity 300ms ease; }
  .mc-key.unpinned { opacity: 0; visibility: hidden; pointer-events: none; }
  .mc-card.under-key { -webkit-mask-image: linear-gradient(to bottom, transparent var(--cut), #000 calc(var(--cut) + 22px)); mask-image: linear-gradient(to bottom, transparent var(--cut), #000 calc(var(--cut) + 22px)); }
  .mc-key.collapsed ul { display: none; }
  .mc-key.collapsed h4 { margin: 0; }
  .mc-key-toggle { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; }
  .mc-key-toggle::after { content: ''; width: 6px; height: 6px; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: rotate(45deg) translate(-2px, -2px); }
  .mc-key:not(.collapsed) .mc-key-toggle::after { transform: rotate(-135deg) translate(-1px, -1px); }
  .mc-key-toggle:focus-visible, .mc-filter-toggle:focus-visible { outline: 2px solid var(--cs-purple); outline-offset: 3px; }
  @media (max-width: 640px) {
    .mc-filters.shifted { display: none; }
    .mc-filters.open { left: var(--mc-inset); right: var(--mc-inset); bottom: var(--mc-inset); max-width: none; max-height: 58svh; overflow-y: auto; }
  }

  /* ── Reduced motion: designed still, no transitions ── */
  @media (prefers-reduced-motion: reduce) {
    .mc-dot,
    .mc-dot .mc-dot-mark,
    .mc-mapwrap,
    .mc-stack,
    .mc-bridge,
    .mc-maplabels,
    .mc-band rect {
      transition: none !important;
      animation: none !important;
    }

    .mc-key li {
      animation: none !important;
    }
  }
</style>

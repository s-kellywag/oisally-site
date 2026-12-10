<script lang="ts">
  // ============================================================
  // Opening, option 2: editorial scale.
  // A magazine cover on the LATAM colour fields: the title large and
  // calm, Brazil cropped huge and bleeding off the right edge, and a
  // glass lens over the São Paulo–Rio corridor showing the records
  // that crowd it. "58 / 72" is the caption's own figure, set in
  // Space Mono. Four depths drift a little with the cursor.
  // ============================================================
  import { onMount } from 'svelte';
  import { brazil, cities, caption, brazilDots, KIND_COLOUR, MAP_LABEL } from '../../lib/latam-ai/hero';

  let { scrollTo = 'orientation' }: { scrollTo?: string } = $props();
  // only the treatment chosen by ?hero= (html[data-hero], default 1) runs its motion
  const isActive = () => document.documentElement.dataset.hero === '2';

  const VB = { x: 420, y: 262, w: 520, h: 500 };
  // the lens: focus on the São Paulo–Rio corridor, drawn to the west of it
  const F = { x: 738, y: 583 };
  const L = { x: 604, y: 470, r: 78 };
  const Z = 3.2;
  const toLens = (p: { x: number; y: number }) => ({ x: L.x + (p.x - F.x) * Z, y: L.y + (p.y - F.y) * Z });
  const inLens = (p: { x: number; y: number }) => Math.hypot(p.x - F.x, p.y - F.y) * Z < L.r - 6;
  const lensCities = cities.filter((c) => c.name === 'São Paulo' || c.name === 'Rio').map((c) => ({ ...c, p: toLens(c) }));
  const mapCities = cities.filter((c) => !lensCities.some((l) => l.name === c.name));
  // where the cord leaves the lens and meets the focus ring
  const ang = Math.atan2(F.y - L.y, F.x - L.x);
  const cord = { x1: L.x + Math.cos(ang) * L.r, y1: L.y + Math.sin(ang) * L.r, x2: F.x - Math.cos(ang) * (L.r / Z), y2: F.y - Math.sin(ang) * (L.r / Z) };

  // labels on the big map, on short leader lines (as in map A): each one clear of the lens and its ring
  const LBL: Record<string, { lx: number; ly: number; side: 'start' | 'end' }> = {
    'João Pessoa': { lx: 824, ly: 404, side: 'end' },
    'Belo Horizonte': { lx: 784, ly: 530, side: 'start' },
    Curitiba: { lx: 680, ly: 634, side: 'end' },
  };
  // inside the lens: São Paulo to the lower left of its point, Rio to the upper right
  const LENS_LBL: Record<string, { dx: number; dy: number; side: 'start' | 'end' }> = {
    'São Paulo': { dx: -10, dy: 20, side: 'end' },
    'Rio': { dx: 8, dy: -12, side: 'start' },
  };

  let px = $state(0);
  let py = $state(0);
  let reduced = $state(false);
  let ready = $state(false);
  let el: HTMLElement;
  let raf = 0, ev: PointerEvent | null = null;
  function onMove(e: PointerEvent) {
    if (reduced || e.pointerType !== 'mouse') return;
    ev = e;
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0; if (!ev) return;
      const r = el.getBoundingClientRect();
      px = Math.round(((ev.clientX - r.left) / r.width - 0.5) * 100) / 100;
      py = Math.round(((ev.clientY - r.top) / r.height - 0.5) * 100) / 100;
    });
  }
  onMount(() => {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isActive()) requestAnimationFrame(() => requestAnimationFrame(() => (ready = true)));
    return () => raf && cancelAnimationFrame(raf);
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="h2" class:ready bind:this={el} onpointermove={onMove} onpointerleave={() => { px = 0; py = 0; }} style="--px:{px};--py:{py}">
  <div class="fields" aria-hidden="true"></div>

  <figure class="map" aria-label={MAP_LABEL} role="group">
    <svg viewBox="{VB.x} {VB.y} {VB.w} {VB.h}" class="m-shadow" aria-hidden="true"><path d={brazil.d} /></svg>
    <svg viewBox="{VB.x} {VB.y} {VB.w} {VB.h}" class="m-land">
      <defs>
        <linearGradient id="h2-light" x1="0" y1="0" x2=".9" y2="1">
          <stop offset="0" stop-color="#f4a273" /><stop offset=".55" stop-color="#dc6a44" /><stop offset="1" stop-color="#b2442d" />
        </linearGradient>
        <filter id="h2-riso" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.2" result="speck" />
          <feComposite in="SourceGraphic" in2="speck" operator="in" />
        </filter>
        <filter id="h2-bloom" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id="h2-lens"><circle cx={L.x} cy={L.y} r={L.r} /></clipPath>
      </defs>
      <path class="base" d={brazil.d} />
      <path class="off" d={brazil.d} transform="translate(3 -2)" />
      <path class="ink" d={brazil.d} filter="url(#h2-riso)" />
      <path class="edge" d={brazil.d} />
      <!-- the records, small on the big map -->
      <g filter="url(#h2-bloom)">
        {#each brazilDots as d (d.id)}<circle class="rec" cx={d.x} cy={d.y} r="2.2" style="fill:{KIND_COLOUR[d.kind]}" />{/each}
      </g>
      <!-- the three cities outside the lens -->
      {#each mapCities as c (c.name)}
        {@const l = LBL[c.name]}
        <g class="city">
          <line x1={c.x} y1={c.y} x2={l.side === 'end' ? l.lx + 3 : l.lx - 3} y2={l.ly - 4} />
          <circle cx={c.x} cy={c.y} r="3.2" />
          <text x={l.lx} y={l.ly} text-anchor={l.side}>{c.name}</text>
        </g>
      {/each}
      <!-- focus ring + cord -->
      <circle class="focus" cx={F.x} cy={F.y} r={L.r / Z} />
      <line class="cord" x1={cord.x1} y1={cord.y1} x2={cord.x2} y2={cord.y2} />
    </svg>
    <!-- the lens: its own plane, nearer the reader -->
    <svg viewBox="{VB.x} {VB.y} {VB.w} {VB.h}" class="m-lens" aria-hidden="true">
      <circle class="lens-shadow" cx={L.x + 6} cy={L.y + 14} r={L.r} />
      <!-- a true magnification: the same ground, the same land, the same records -->
      <circle class="lens-ground" cx={L.x} cy={L.y} r={L.r} />
      <g clip-path="url(#h2-lens)">
        <g transform="translate({L.x} {L.y}) scale({Z}) translate({-F.x} {-F.y})">
          <path class="base" d={brazil.d} />
          <path class="off" d={brazil.d} transform="translate(3 -2)" />
          <path class="ink" d={brazil.d} filter="url(#h2-riso)" />
          <path class="edge" d={brazil.d} />
          {#each brazilDots as d (d.id)}{#if inLens(d)}<circle class="rec-in" cx={d.x} cy={d.y} r="1.7" style="fill:{KIND_COLOUR[d.kind]}" />{/if}{/each}
        </g>
      </g>
      <circle class="lens-ring" cx={L.x} cy={L.y} r={L.r} />
      <path class="lens-glint" d="M {L.x - L.r * 0.72} {L.y - L.r * 0.36} A {L.r * 0.82} {L.r * 0.82} 0 0 1 {L.x - L.r * 0.2} {L.y - L.r * 0.78}" />
    </svg>
    <!-- lens labels, nearest of all -->
    <svg viewBox="{VB.x} {VB.y} {VB.w} {VB.h}" class="m-labels">
      {#each lensCities as c (c.name)}
        {@const l = LENS_LBL[c.name]}
        <g class="lcity">
          <circle cx={c.p.x} cy={c.p.y} r="4.2" />
          <text x={c.p.x + l.dx} y={c.p.y + l.dy} text-anchor={l.side}>{c.name}</text>
        </g>
      {/each}
    </svg>
  </figure>

  <header class="hdr">
    <a href="/">Sally Kellaway</a>
    <a href="/work" class="back">← Work</a>
  </header>

  <div class="body">
    <div class="k"><span></span>Consumer &amp; Creative AI &middot; Brazil</div>
    <h1>The Market<br /><em>Beneath</em><br /><span class="g">the Model.</span></h1>
    <p class="lede">
      The most interesting creator AI opportunities in Brazil may not be content generation. They may be about helping creators
      <em>capture value, protect attribution, and participate economically</em>
      in a market where creativity already functions as infrastructure.
    </p>
    <div class="figure">
      <p class="big" aria-hidden="true">58<span>/</span>72</p>
      <p class="cap">{caption}</p>
    </div>
    <a class="down" href="#{scrollTo}" aria-label="Start reading">↓</a>
  </div>
</div>

<style>
  .h2 {
    --cream: #fbf3e7; --ease: cubic-bezier(.16, 1, .3, 1);
    position: relative; overflow: hidden; color: var(--cream);
    min-height: max(660px, min(100svh, 940px)); display: flex; flex-direction: column;
    background: #1c0b33;
  }
  /* the LATAM colour fields, drifting a little with the cursor (deepest plane) */
  .fields { position: absolute; inset: -40px; pointer-events: none;
    transform: translate(calc(var(--px) * -10px), calc(var(--py) * -8px)); transition: transform 1.2s var(--ease);
    background:
      radial-gradient(55% 60% at 88% 18%, oklch(48% 0.27 285 / .95), transparent 70%),
      radial-gradient(45% 50% at 64% 72%, oklch(58% 0.28 335 / .55), transparent 70%),
      radial-gradient(50% 55% at 6% 100%, oklch(68% 0.20 42 / .55), transparent 70%),
      radial-gradient(40% 40% at 30% 12%, oklch(42% 0.18 300 / .7), transparent 75%); }
  .fields::after { content: ''; position: absolute; inset: 0; opacity: .55; mix-blend-mode: soft-light;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .45 0 0 0 0 .4 0 0 0 .5 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }

  .hdr { position: relative; z-index: 5; height: 61px; flex: none; display: flex; justify-content: space-between; align-items: center; padding: 8px 26px 0; border-bottom: 1px solid rgba(251, 243, 231, .16); font-size: 12px; letter-spacing: .24em; text-transform: uppercase; }
  .hdr a { color: var(--cream); text-decoration: none; }
  .hdr .back { text-transform: none; letter-spacing: 0; font-size: 15px; }
  .hdr a:focus-visible, .down:focus-visible { outline: 2px solid #ffc9a3; outline-offset: 3px; }

  /* top-aligned, with the figure pinned to the foot, so the text settling as Fraunces loads moves nothing else */
  .body { position: relative; z-index: 4; flex: 1; display: flex; flex-direction: column; justify-content: flex-start; padding: clamp(28px, 6svh, 72px) clamp(20px, 5vw, 72px) 28px; width: var(--tw); box-sizing: border-box; }
  .k { display: flex; align-items: center; gap: 14px; margin: 0 0 24px; font-size: 11px; letter-spacing: .3em; text-transform: uppercase; color: #ffb48a; }
  .k span { width: 34px; height: 1px; background: currentColor; }
  h1 { font-weight: 300; font-size: clamp(52px, 6vw, 108px); line-height: .94; letter-spacing: -.03em; margin: 0 0 26px; color: var(--cream); text-shadow: 0 18px 40px rgba(10, 0, 30, .35); }
  h1 em { font-style: italic; font-weight: 300; background: linear-gradient(90deg, #ffb0d8, #d9c2ff); -webkit-background-clip: text; background-clip: text; color: transparent; padding-right: .06em; }
  h1 .g { background: linear-gradient(90deg, #d9c2ff, #ffc9a3); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .lede { margin: 0; max-width: 40ch; font-size: 18px; line-height: 1.55; font-weight: 300; color: rgba(251, 243, 231, .88); }
  .lede em { font-style: italic; color: var(--cream); border-bottom: 1px solid rgba(255, 201, 163, .7); }
  :global(html.lx-fonts-pending) .lede, :global(html.lx-fonts-pending) .figure, :global(html.lx-fonts-pending) .down { visibility: hidden; }
  .figure { margin-top: auto; padding-top: 30px; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 22px; align-items: end; max-width: 560px; }
  .big { margin: 0; font-family: 'Space Mono', ui-monospace, monospace !important; font-size: clamp(52px, 5.6vw, 84px); line-height: .9; letter-spacing: -.04em !important; color: #ffc9a3; }
  .big span { color: rgba(251, 243, 231, .45); margin: 0 .04em; }
  .cap { margin: 0; font-size: 14.5px; font-style: italic; line-height: 1.45; color: #ddd0f2; max-width: 34ch; }
  .down { margin-top: 30px; width: 40px; height: 40px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(251, 243, 231, .45); display: grid; place-items: center; color: var(--cream); text-decoration: none; }

  /* the map, cropped huge and bleeding off the right edge: four planes */
  /* the text column and the map never share space: the map starts where the text column ends,
     is sized from the viewport (not the hero box, so font loading can't move it) and bleeds a
     little off the right edge */
  .h2 { --hh: max(660px, min(100svh, 940px)); --tw: min(620px, 46vw); }
  .map { position: absolute; z-index: 2; margin: 0; left: calc(var(--tw) + 8px); top: calc(var(--hh) * .5); width: calc((100vw - var(--tw) - 8px) * 1.08); aspect-ratio: 520 / 500; transform: translateY(-50%); }
  .map svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .m-shadow { transform: translate(calc(18px + var(--px) * -6px), calc(30px + var(--py) * -6px)); filter: blur(22px); opacity: .55; transition: transform 1.2s var(--ease); }
  .m-shadow path { fill: #0b0218; }
  .m-land { transform: translate(calc(var(--px) * -14px), calc(var(--py) * -10px)); transition: transform 1.2s var(--ease); }
  .m-lens { transform: translate(calc(var(--px) * -24px), calc(var(--py) * -18px)); transition: transform 1.2s var(--ease); }
  .m-labels { transform: translate(calc(var(--px) * -28px), calc(var(--py) * -21px)); transition: transform 1.2s var(--ease); }
  .base { fill: #d4623e; }
  .ink { fill: url(#h2-light); }
  .off { fill: oklch(58% 0.28 335 / .35); mix-blend-mode: screen; }
  .edge { fill: none; stroke: #ffc9a3; stroke-opacity: .7; stroke-width: 1.2; vector-effect: non-scaling-stroke; }
  .rec { opacity: .95; }
  .city circle { fill: #fff4e6; stroke: #24081e; stroke-width: 1.2; vector-effect: non-scaling-stroke; }
  /* labels as in hero 1: Fraunces, sentence case, a fine halo; cream here, to sit on the deep land and the dark ground alike */
  .city text, .lcity text { font-family: 'Fraunces', Georgia, serif; font-size: 14px; font-weight: 550; letter-spacing: 0; fill: #fff4e6; paint-order: stroke; stroke: rgba(36, 8, 30, .62); stroke-width: 2.6px; stroke-linejoin: round; }
  .city line { stroke: rgba(255, 244, 230, .7); stroke-width: 1px; vector-effect: non-scaling-stroke; }
  .focus { fill: none; stroke: var(--cream); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
  .cord { stroke: var(--cream); stroke-width: 1.2; vector-effect: non-scaling-stroke; stroke-dasharray: 2 4; }
  .lens-shadow { fill: #0b0218; opacity: .45; filter: blur(10px); }
  .lens-ring { fill: none; stroke: var(--cream); stroke-width: 2.2; vector-effect: non-scaling-stroke; }
  .lens-glint { fill: none; stroke: #fff; stroke-opacity: .7; stroke-width: 2; stroke-linecap: round; vector-effect: non-scaling-stroke; }
  .lcity text { font-size: 13px; }
  .lens-ground { fill: #4a1462; }
  .lcity circle { fill: #fff4e6; stroke: #24081e; stroke-width: 1.2; vector-effect: non-scaling-stroke; }


  /* tablets and phones: one column, the map straight after the title (above the fold),
     the caption under it; the big 58/72 is left out here because the caption says it */
  @media (max-width: 899px) {
    .h2 { min-height: 100svh; }
    .hdr { order: 1; padding: 6px 20px 0; height: 52px; letter-spacing: .2em; }
    .body { display: contents; }
    .k, h1, .lede, .figure, .down { margin-left: 20px; margin-right: 20px; position: relative; z-index: 4; }
    .k { order: 2; letter-spacing: .2em; margin-top: 18px; margin-bottom: 12px; font-size: 10.5px; }
    h1 { order: 3; font-size: clamp(42px, 12vw, 64px); margin-bottom: 4px; }
    .map { order: 4; position: relative; left: auto; top: auto; transform: none; width: min(108vw, 60svh * 520 / 500); margin: 0 0 0 4px; align-self: flex-start; }
    .figure { order: 5; margin-top: 0; padding-top: 0; grid-template-columns: minmax(0, 1fr); }
    .big { display: none; }
    .city text { font-size: 15px; }
    .lcity text { font-size: 15px; }
    .cap { font-size: 13.5px; max-width: 46ch; }
    .lede { order: 6; margin-top: 18px; font-size: 15.5px; line-height: 1.5; }
    .down { order: 7; margin-top: 18px; margin-bottom: 24px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .fields, .map svg, .ready .map svg { transition: none; transform: none; }
    .map svg { opacity: 1; }
  }
</style>

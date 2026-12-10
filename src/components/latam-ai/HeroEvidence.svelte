<script lang="ts">
  // ============================================================
  // Opening, option 1: Brazil made of the evidence.
  // Map A (Brazil, five named cities, the caption) on a tilted plane,
  // with the 58 Brazilian records of the 72 standing on it at their
  // real map positions, coloured by kind. Four depths: cast shadow,
  // riso-inked land, glowing dots, labels. The cursor tilts the plane
  // a little and lights the dots near it; hovering a dot names it.
  // ============================================================
  import { onMount } from 'svelte';
  import { brazil, cities, caption, brazilDots, KIND_COLOUR, hash, BRAZIL_VIEW, MAP_LABEL } from '../../lib/latam-ai/hero';

  let { scrollTo = 'orientation' }: { scrollTo?: string } = $props();
  // only the treatment chosen by ?hero= (html[data-hero], default 1) runs its motion
  const isActive = () => document.documentElement.dataset.hero === '1';

  const V = BRAZIL_VIEW;
  const vb = `${V.x} ${V.y} ${V.w} ${V.h}`;
  // settle-in: every dot drifts in from a short, deterministic offset, nearest São Paulo first
  const SP = cities[0];
  const dots = brazilDots.map((d) => {
    const a = hash(d.id) * Math.PI * 2;
    const r = 26 + hash(d.id + 'r') * 34;
    const dist = Math.hypot(d.x - SP.x, d.y - SP.y);
    return { ...d, dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r - 18), delay: Math.round(160 + dist * 2.2) };
  });

  let ready = $state(false);
  let settled = $state(false);
  let reduced = $state(false);
  let rx = $state(0);
  let ry = $state(0);
  let lit = $state<Record<string, number>>({});
  let tip = $state<{ name: string; kind: string; x: number; y: number } | null>(null);
  let activeCity = $state<string | null>(null);
  let stageEl: HTMLElement;
  let dotEls: Record<string, SVGGElement> = {};
  let frame = 0;
  let lastEvt: PointerEvent | null = null;

  function update() {
    frame = 0;
    const e = lastEvt;
    if (!e || !stageEl) return;
    const r = stageEl.getBoundingClientRect();
    ry = Math.round(((e.clientX - r.left) / r.width - 0.5) * 8 * 10) / 10;
    rx = Math.round(((e.clientY - r.top) / r.height - 0.5) * -6 * 10) / 10;
    const next: Record<string, number> = {};
    let best: { d: number; id: string } | null = null;
    for (const d of dots) {
      const el = dotEls[d.id];
      if (!el) continue;
      const b = el.getBoundingClientRect();
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (dist < 90) next[d.id] = Math.round((1 - dist / 90) * 100) / 100;
      if (dist < 16 && (!best || dist < best.d)) best = { d: dist, id: d.id };
    }
    lit = next;
    if (best) {
      const d = dots.find((x) => x.id === best!.id)!;
      const b = dotEls[d.id].getBoundingClientRect();
      tip = { name: d.name, kind: d.kindLabel, x: Math.round(b.left + b.width / 2 - r.left), y: Math.round(b.top - r.top) };
    } else tip = null;
  }
  function onMove(e: PointerEvent) {
    if (reduced || e.pointerType !== 'mouse') return;
    lastEvt = e;
    if (!frame) frame = requestAnimationFrame(update);
  }
  function onLeave() { rx = 0; ry = 0; lit = {}; tip = null; }

  // cities light the records near them (keyboard and touch too)
  function cityLit(name: string | null) {
    if (!name) { lit = {}; return; }
    const c = cities.find((x) => x.name === name)!;
    const next: Record<string, number> = {};
    for (const d of dots) { const dist = Math.hypot(d.x - c.x, d.y - c.y); if (dist < 40) next[d.id] = 1 - dist / 60; }
    lit = next;
  }
  const press = (name: string) => { activeCity = activeCity === name ? null : name; cityLit(activeCity); };
  const key = (e: KeyboardEvent, name: string) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(name); } };

  onMount(() => {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isActive()) return;
    requestAnimationFrame(() => requestAnimationFrame(() => (ready = true)));
    const t = setTimeout(() => (settled = true), 3400);
    return () => { clearTimeout(t); if (frame) cancelAnimationFrame(frame); };
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="h1" class:ready class:settled class:reduced>
  <header class="hdr">
    <a href="/">Sally Kellaway</a>
    <a href="/work" class="back">← Work</a>
  </header>

  <div class="body">
    <div class="text">
      <div class="k"><span></span>Consumer &amp; Creative AI &middot; Brazil</div>
      <h1>The Market<br /><em>Beneath</em><br /><span class="g">the Model.</span></h1>
      <p class="lede">
        The most interesting creator AI opportunities in Brazil may not be content generation. They may be about helping creators
        <em>capture value, protect attribution, and participate economically</em>
        in a market where creativity already functions as infrastructure.
      </p>
    </div>

    <figure class="fig">
      <div class="stage" bind:this={stageEl} onpointermove={onMove} onpointerleave={onLeave} role="group" aria-label={MAP_LABEL}>
        <div class="plane" style="--rx:{rx}deg;--ry:{ry}deg">
          <!-- depth 0: the cast shadow -->
          <svg class="l l-shadow" viewBox={vb} aria-hidden="true"><path d={brazil.d} /></svg>
          <!-- depth 1: the land, riso-inked, lit from the top left -->
          <svg class="l l-land" viewBox={vb} aria-hidden="true">
            <defs>
              <linearGradient id="h1-light" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#fbe2cc" /><stop offset=".55" stop-color="#f6c9a6" /><stop offset="1" stop-color="#eba57c" />
              </linearGradient>
              <filter id="h1-riso" x="-5%" y="-5%" width="110%" height="110%">
                <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="7" result="n" />
                <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.25" result="speck" />
                <feComposite in="SourceGraphic" in2="speck" operator="in" />
              </filter>
            </defs>
            <path class="base" d={brazil.d} />
            <path class="ink-off" d={brazil.d} transform="translate(2.4 -1.6)" />
            <path class="ink" d={brazil.d} filter="url(#h1-riso)" />
            <path class="edge" d={brazil.d} />
          </svg>
          <!-- depth 2: the records, glowing -->
          <svg class="l l-dots" viewBox={vb} aria-hidden="true">
            <defs>
              <filter id="h1-bloom" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <g filter="url(#h1-bloom)">
              {#each dots as d (d.id)}
                <g class="dot" bind:this={dotEls[d.id]} style="--c:{KIND_COLOUR[d.kind]};--dx:{d.dx}px;--dy:{d.dy}px;--delay:{d.delay}ms;--lit:{lit[d.id] ?? 0}">
                  <circle cx={d.x} cy={d.y} r="3.6" />
                </g>
              {/each}
            </g>
          </svg>
          <!-- depth 3: the five cities (map A), always named -->
          <svg class="l l-labels" viewBox={vb}>
            {#each cities as c, i (c.name)}
              <g class="pt" class:on={activeCity === c.name} tabindex="0" role="button" aria-label={c.name} aria-pressed={activeCity === c.name}
                 style="--i:{i}" onclick={() => press(c.name)} onkeydown={(e) => key(e, c.name)}>
                <line class="leader" x1={c.x} y1={c.y} x2={c.lx} y2={c.ly - 5} />
                <circle class="cdot" cx={c.x} cy={c.y} r="4.5" />
                <rect class="hit" x={c.side === 'start' ? c.lx - 8 : c.lx - c.name.length * 11 - 8} y={c.ly - 30} width={c.name.length * 11 + 16} height="46" rx="10" />
                <text x={c.lx} y={c.ly} text-anchor={c.side}>{c.name}</text>
              </g>
            {/each}
          </svg>
        </div>
        {#if tip}
          <div class="tip" style="left:{tip.x}px;top:{tip.y}px" aria-hidden="true"><b>{tip.name}</b><span>{tip.kind}</span></div>
        {/if}
      </div>
      <figcaption>{caption}</figcaption>
      <a class="down" href="#{scrollTo}" aria-label="Start reading">↓</a>
    </figure>
  </div>
</div>

<style>
  .h1 {
    --ink: #0f0a1e; --ease: cubic-bezier(.16, 1, .3, 1);
    position: relative; overflow: hidden; color: var(--ink);
    min-height: max(640px, min(100svh, 920px)); display: flex; flex-direction: column;
    background:
      radial-gradient(70% 60% at 78% 42%, rgba(255, 236, 214, .9), rgba(255, 236, 214, 0) 70%),
      radial-gradient(60% 50% at 12% 90%, oklch(68% 0.20 42 / .10), transparent 70%),
      #f4eee2;
  }
  /* paper grain, under everything */
  .h1::before { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: .5; mix-blend-mode: multiply;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .38 0 0 0 0 .32 0 0 0 .16 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
  .hdr { position: relative; z-index: 5; height: 61px; flex: none; display: flex; justify-content: space-between; align-items: center; padding: 8px 26px 0; border-bottom: 1px solid rgba(15,10,40,.12); font-size: 12px; letter-spacing: .24em; text-transform: uppercase; }
  .hdr a { color: var(--ink); text-decoration: none; }
  .hdr .back { text-transform: none; letter-spacing: 0; font-size: 15px; }
  .body { position: relative; z-index: 2; flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: clamp(24px, 4vw, 64px); align-items: center; padding: 24px clamp(20px, 5vw, 64px) 22px; }
  .k { display: flex; align-items: center; gap: 14px; margin: 0 0 22px; font-size: 11px; letter-spacing: .28em; text-transform: uppercase; color: #a8470f; }
  .k span { width: 34px; height: 1px; background: currentColor; opacity: .7; }
  h1 { font-weight: 300; font-size: clamp(52px, 7vw, 104px); line-height: .98; letter-spacing: -.025em; margin: 0 0 26px; color: var(--ink); }
  h1 em { font-style: italic; font-weight: 300; background: linear-gradient(90deg, var(--cs-pink), var(--cs-purple)); -webkit-background-clip: text; background-clip: text; color: transparent; padding-right: .06em; }
  h1 .g { background: linear-gradient(90deg, var(--cs-purple), var(--cs-pink)); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .lede { margin: 0; max-width: 40ch; font-size: 18px; line-height: 1.55; font-weight: 300; color: rgba(15,10,30,.84); }
  .lede em { font-style: italic; color: var(--ink); background: linear-gradient(transparent 58%, oklch(78% 0.20 82 / .45) 58%, oklch(78% 0.20 82 / .45) 92%, transparent 92%); -webkit-box-decoration-break: clone; box-decoration-break: clone; }

  /* the stage: a tilted plane in perspective, four layers at four depths */
  .fig { margin: 0; display: flex; flex-direction: column; align-items: center; }
  .stage { position: relative; width: 100%; aspect-ratio: 480 / 450; max-height: calc(min(100svh, 920px) - 230px); perspective: 1300px; perspective-origin: 50% 30%; }
  .plane { position: absolute; inset: 0; transform-style: preserve-3d; transform: rotateX(calc(16deg + var(--rx))) rotateY(var(--ry)) rotateZ(-2deg); transition: transform .9s var(--ease); }
  .l { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .l-shadow { transform: translateZ(-46px) translate(10px, 26px); filter: blur(16px); opacity: .32; }
  .l-shadow path { fill: #3b1d4a; }
  .l-land { transform: translateZ(0); filter: drop-shadow(0 2px 1px rgba(80, 30, 40, .18)); }
  .base { fill: #f9dcc3; }
  .ink { fill: url(#h1-light); }
  .ink-off { fill: oklch(58% 0.28 335 / .10); mix-blend-mode: multiply; }
  .edge { fill: none; stroke: var(--cs-orange); stroke-width: 1.3; vector-effect: non-scaling-stroke; stroke-linejoin: round; opacity: .55; }
  .l-dots { transform: translateZ(26px); pointer-events: none; }
  .l-labels { transform: translateZ(54px); }

  /* the records settle in, then respond to light */
  .dot { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(.4); transform-box: fill-box; transform-origin: center;
    transition: opacity .9s var(--ease) var(--delay), transform 1.4s var(--ease) var(--delay); }
  .ready .dot { opacity: 1; transform: translate(0, 0) scale(calc(1 + var(--lit) * .9)); }
  .dot circle { fill: var(--c); }
  /* once settled, the light responds at once */
  .settled .dot { transition: transform .5s var(--ease); }

  .pt { cursor: pointer; outline: none; }
  .pt .hit { fill: transparent; }
  .pt .cdot { fill: var(--ink); stroke: #fff6ea; stroke-width: 1.6; vector-effect: non-scaling-stroke; }
  .pt .leader { stroke: rgba(15,10,30,.42); stroke-width: 1px; vector-effect: non-scaling-stroke; }
  .pt text { font-family: 'Fraunces', Georgia, serif; font-size: 16px; fill: #2b2340; paint-order: stroke; stroke: #fbf3e7; stroke-width: 4.5px; stroke-linejoin: round; }
  .pt:hover text, .pt:focus-visible text, .pt.on text { fill: var(--ink); font-weight: 500; }
  .pt:focus-visible .hit { stroke: var(--cs-purple); stroke-width: 2px; vector-effect: non-scaling-stroke; }
  .pt.on .cdot { fill: var(--cs-pink); }

  .tip { position: absolute; z-index: 6; transform: translate(-50%, calc(-100% - 10px)); pointer-events: none; white-space: nowrap;
    background: #fffaf2; border-radius: 10px; padding: 7px 11px; box-shadow: 0 14px 30px -14px rgba(40, 20, 60, .45), 0 0 0 1px rgba(15,10,40,.08);
    display: flex; flex-direction: column; gap: 1px; }
  .tip b { font-weight: 500; font-size: 14px; }
  .tip span { font-variant-caps: all-small-caps; font-size: 13px; letter-spacing: .08em; color: #5f5380; }

  figcaption { margin-top: 6px; max-width: 50ch; text-align: center; font-size: 14.5px; font-style: italic; line-height: 1.45; color: #5f5380; position: relative; z-index: 3; }
  .down { margin-top: 12px; width: 38px; height: 38px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(15,10,40,.3); display: grid; place-items: center; color: var(--ink); text-decoration: none; }
  .down:focus-visible { outline: 2px solid var(--cs-purple); outline-offset: 3px; }

  @media (max-width: 1023px) { .body { align-items: start; } }
  @media (max-width: 719px) {
    .h1 { min-height: 100svh; }
    .hdr { padding: 6px 20px 0; height: 52px; letter-spacing: .2em; }
    .body { grid-template-columns: minmax(0, 1fr); padding: 14px 20px 12px; gap: 8px; }
    .k { letter-spacing: .2em; margin-bottom: 12px; font-size: 10.5px; }
    h1 { font-size: clamp(40px, 11.5vw, 52px); margin-bottom: 14px; }
    .lede { font-size: 15px; line-height: 1.5; }
    .stage { max-height: none; width: min(100%, 44svh * 480 / 450); margin: 0 auto; }
    .pt text { font-size: 17px; stroke-width: 2.4px; }
    .stage { width: min(92%, 44svh * 480 / 450); margin-right: 8%; }
    figcaption { font-size: 13px; max-width: 36ch; }
    .down { width: 34px; height: 34px; margin-top: 8px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .plane { transition: none; }
    .dot, .ready .dot { transition: none; opacity: 1; transform: none; }
  }
</style>

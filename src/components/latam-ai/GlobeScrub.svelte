<script lang="ts">
  // ============================================================
  // The live globe: takes over from the static poster once the browser is
  // idle or the reader first scrolls. Only then does it fetch the geometry
  // (globe.json), d3-geo and GSAP. It also sizes the city labels so they
  // are never under 12px on screen (posters included).
  // ============================================================
  import { onMount } from 'svelte';
  import type { Frame, GlobeCity, GlobeRecord } from '../../lib/latam-ai/globe';

  let { cities, records, label }: { cities: GlobeCity[]; records: GlobeRecord[]; label: string } = $props();
  const W = 640, H = 600;
  const MIN_PX = 12.5;

  let f = $state<Frame | null>(null);
  let host: HTMLElement;

  onMount(() => {
    const hg = host.closest('.hg') as HTMLElement;
    const fig = host.closest('.fig') as HTMLElement;
    // labels: never smaller than 12.5px on screen, whatever the stage's size
    const sizeLabels = () => {
      const stage = fig.querySelector<SVGSVGElement>('.stage:not([style*="display: none"])');
      const shown = [...fig.querySelectorAll<SVGSVGElement>('svg.stage')].find((s) => s.getBoundingClientRect().width > 0);
      const w = (shown ?? stage)?.getBoundingClientRect().width ?? 0;
      if (!w) return;
      const base = window.matchMedia('(max-width: 719px)').matches ? 21 : 17;
      hg.style.setProperty('--lbl', `${Math.max(base, Math.ceil((MIN_PX * W) / w))}px`);
    };
    sizeLabels();
    const ro = new ResizeObserver(sizeLabels);
    ro.observe(fig);

    const ref = document.documentElement.dataset.hero;
    const mq = window.matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 640px)');
    if (ref === '1' || ref === '2' || !mq.matches) return () => ro.disconnect();

    let started = false, cleanup = () => {};
    const start = async () => {
      if (started) return;
      started = true;
      removeEventListener('scroll', start);
      const [globeMod, data, gsapMod, stMod] = await Promise.all([
        import('../../lib/latam-ai/globe'),
        import('../../assets/latam-ai/globe.json'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      const g = globeMod.createGlobe((data as any).default ?? data, cities, records);
      const phone = window.matchMedia('(max-width: 719px)').matches;
      const { gsap } = gsapMod, { ScrollTrigger } = stMod;
      gsap.registerPlugin(ScrollTrigger);
      const cap = hg.querySelector<HTMLElement>('.cap');
      let last = -1, raf = 0, want = 0;
      const draw = () => {
        raf = 0;
        if (Math.abs(want - last) < 1e-4) return;
        last = want;
        f = g.frame(want, phone);
        if (cap) cap.style.opacity = String(f.capO);
      };
      const st = ScrollTrigger.create({
        trigger: hg, start: 'top top', end: 'bottom bottom', scrub: 0.5,
        onUpdate: (self) => { want = Math.round(self.progress * 2000) / 2000; if (!raf) raf = requestAnimationFrame(draw); },
      });
      want = Math.round(st.progress * 2000) / 2000;
      draw();
      // the live svg replaces the poster in the same box: no shift
      hg.classList.add('live');
      sizeLabels();
      cleanup = () => { st.kill(); if (raf) cancelAnimationFrame(raf); };
    };
    addEventListener('scroll', start, { passive: true, once: true });
    const idle = (window as any).requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1200));
    idle(start, { timeout: 2500 });
    return () => { ro.disconnect(); removeEventListener('scroll', start); cleanup(); };
  });
</script>

<div class="live-host" bind:this={host}>
  {#if f}
    <svg class="stage live-stage" viewBox="0 0 {W} {H}" role="img" aria-label={label}>
      {#if f.rimO > 0.01}
        <circle class="rim" cx={f.cx} cy={f.cy} r={f.k * 1.075} style="opacity:{f.rimO}" />
        <ellipse class="cast" cx={f.cx + f.k * 0.06} cy={f.cy + f.k * 1.02} rx={f.k * 0.8} ry={f.k * 0.09} style="opacity:{f.rimO * 0.5}" />
      {/if}
      {#if f.oceanO > 0.01}<path class="ocean" d={f.sphere} style="opacity:{f.oceanO}" />{/if}
      {#if f.gratO > 0.01}<path class="grat" d={f.grat} style="opacity:{f.gratO * 0.9}" />{/if}
      <g class="land" style="opacity:{f.landO}">
        {#each f.far as d, i (i)}<path d={d} />{/each}
        {#each f.near as d, i (i)}<path d={d} />{/each}
      </g>
      <defs>
        <path id="hg-live-br" d={f.brazil} />
        <pattern id="hg-live-w" href="#hg-wave" patternTransform="translate({f.bx} {f.by}) scale({f.ps * 0.3})" />
        <pattern id="hg-live-t" href="#hg-tess" patternTransform="translate({f.bx} {f.by}) scale({f.ps * 0.3})" />
      </defs>
      <use href="#hg-live-br" class="br-shadow" transform="translate(6 14)" />
      <use href="#hg-live-br" class="br" />
      <use href="#hg-live-br" class="br-wave" style="fill:url(#hg-live-w)" />
      <use href="#hg-live-br" class="br-tess" style="fill:url(#hg-live-t);opacity:{f.tessO}" />
      <use href="#hg-live-br" class="br-edge" />
      {#if f.shadeO > 0.01}<circle class="shade" cx={f.cx} cy={f.cy} r={f.k} style="opacity:{f.shadeO}" />{/if}
      {#if f.dotsO > 0.01}
        <g class="recs" filter="url(#hg-bloom)" style="opacity:{f.dotsO}">
          {#each records as d, i (d.id)}{#if f.dots[i].vis}<circle cx={f.dots[i].x} cy={f.dots[i].y} r="3.2" style="fill:{d.colour}" />{/if}{/each}
        </g>
      {/if}
      {#each cities as c, i (c.name)}
        {@const p = f.cities[i]}
        {#if p.vis && p.on > 0.01}
          <g class="city" style="opacity:{p.on}">
            <line x1={p.x} y1={p.y} x2={p.x + c.dx + (c.side === 'end' ? 4 : -4)} y2={p.y + c.dy - 5} />
            <circle class="halo" cx={p.x} cy={p.y} r="7" />
            <circle class="pt" cx={p.x} cy={p.y} r="4.4" />
            <text x={p.x + c.dx} y={p.y + c.dy} text-anchor={c.side}>{c.name}</text>
          </g>
        {/if}
      {/each}
    </svg>
  {/if}
</div>

<style>
  /* the live stage takes the poster's place in the figure */
  .live-host { display: contents; }
</style>

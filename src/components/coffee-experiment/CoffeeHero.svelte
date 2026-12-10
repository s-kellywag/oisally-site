<script>
  import { onMount } from 'svelte';

  let {
    kickerHtml, titleHtml, ledeHtml,
    peakValue, peakLabel, peakPrice,
    scrollTo, scrollLabel, cup,
  } = $props();
  // the painted cup: its saucer's underside is the image's bottom edge; the rim sits at RIM of its height
  const RIM = 0.51;

  // the curve's shape (same as the live hero), in its original 960×340 frame
  const SEGS = [
    [[0, 300], [150, 300], [330, 172], [500, 172]],
    [[500, 172], [650, 172], [730, 238], [850, 268]],
    [[850, 268], [900, 284], [940, 290], [960, 292]],
  ];

  let sw = $state(1280), sh = $state(720), ready = $state(false);
  let stageEl;
  const phone = $derived(sw < 720);

  // layout in stage pixels
  const G = $derived.by(() => {
    const w = Math.max(sw, 320), h = Math.max(sh, 280);
    if (phone) {
      const peakX = Math.round(w * 0.42), peakY = Math.round(h * 0.6), baseY = Math.round(h * 0.9);
      const cupW = Math.round(Math.min(w * 0.3, 124, (peakY - 8) / cup.ratio));
      return { w, h, peakX, peakY, baseY, cupW, cupX: Math.round(Math.min(w * 0.76, w - cupW / 2 - 10)), pad: 20, labelGap: 26, step: 20 };
    }
    const peakX = Math.round(w * 700 / 1280), peakY = Math.round(h * 478 / 720), baseY = Math.round(h * 690 / 720);
    const cupW = Math.round(Math.min(250, w * 0.195, (peakY - 70) / cup.ratio)); // the approved plush's footprint
    return { w, h, peakX, peakY, baseY, cupW, cupX: Math.round(w * 1050 / 1280), pad: 64, labelGap: 26, step: 10 };
  });

  const mapPt = (g, [x, y]) => [
    x <= 500 ? (x / 500) * g.peakX : g.peakX + ((x - 500) / 460) * (g.w - g.peakX),
    g.peakY + ((y - 172) / 128) * (g.baseY - g.peakY),
  ];
  const segs = $derived(SEGS.map((s) => s.map((p) => mapPt(G, p))));
  const f1 = (n) => n.toFixed(1);
  const P = $derived('M' + segs[0][0].map(f1).join(',') + segs.map((s) => ' C' + s.slice(1).map((p) => p.map(f1).join(',')).join(' ')).join(''));
  // sampled once per layout, for the scrub dot
  const samples = $derived.by(() => {
    const pts = [];
    for (const [a, b, c, d] of segs) for (let i = 0; i <= 60; i++) {
      const t = i / 60, u = 1 - t;
      pts.push([u*u*u*a[0] + 3*u*u*t*b[0] + 3*u*t*t*c[0] + t*t*t*d[0], u*u*u*a[1] + 3*u*u*t*b[1] + 3*u*t*t*c[1] + t*t*t*d[1]]);
    }
    return pts;
  });
  const yAt = (x) => {
    const s = samples;
    for (let i = 1; i < s.length; i++) if (s[i][0] >= x) { const [x0, y0] = s[i - 1], [x1, y1] = s[i]; return x1 === x0 ? y1 : y0 + ((x - x0) / (x1 - x0)) * (y1 - y0); }
    return s[s.length - 1][1];
  };

  // price scale: the peak is the profit-max price, so the axis follows it
  const price = (x) => (peakPrice * x) / G.peakX;
  const ticks = $derived.by(() => { const max = price(G.w), t = []; for (let v = 0; v <= max - 2; v += G.step) if (v === 0 || Math.abs((v / max) * G.w - G.peakX) > 44) t.push(v); return t.map((v) => ({ v, left: (v / max) * 100 })); });
  const echoes = Array.from({ length: 16 }, (_, k) => k + 1);

  // scrub state
  let sx = $state(null);
  let drift = $state([0, 0]);
  const near = $derived(sx != null && Math.abs(sx - G.peakX) < 16);
  const sy = $derived(sx == null ? 0 : yAt(sx));

  function onMove(e) {
    const r = stageEl.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    drift = [((e.clientX - r.left) / r.width - 0.5) * -18, ((e.clientY - r.top) / r.height - 0.5) * -10];
    if (y < G.peakY - 90 || y > r.height || x < 0 || x > r.width) { sx = null; return; }
    sx = Math.max(8, Math.min(G.w - 8, x));
  }
  function onLeave() { sx = null; drift = [0, 0]; }

  onMount(() => {
    const ro = new ResizeObserver(() => { sw = stageEl.clientWidth; sh = stageEl.clientHeight; ready = true; });
    ro.observe(stageEl);
    return () => ro.disconnect();
  });

  const cupH = $derived(G.cupW * cup.ratio);
  const cupTop = $derived(G.peakY - cupH * 0.994); // the saucer's underside (its last opaque rows) rests on the tangent
  const btnTop = $derived(G.h - 18 - 38);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="hero" class:phone class:ready onpointermove={onMove} onpointerleave={onLeave}>
  <div class="glow"></div><div class="vig"></div><div class="grain"></div>

  <header class="hdr">
    <a href="/">Sally Kellaway</a>
    <a href="/work" class="back">← Work</a>
  </header>

  <div class="text">
    <div class="k"><span></span>{@html kickerHtml}</div>
    <h1>{@html titleHtml}</h1>
    <p class="lede">{@html ledeHtml}</p>
  </div>

  <div class="stage" bind:this={stageEl}>
    <div class="fade">
      <!-- echoes of the curve, behind everything -->
      <div class="echo" aria-hidden="true">
        <svg width={G.w} height={G.h} viewBox="0 0 {G.w} {G.h}" style="transform:translate({drift[0]}px,{drift[1]}px)">
          {#each echoes as i}
            <path d={P} transform="translate(0 {-i * 30}) translate(0 {G.baseY}) scale(1 {1 + i * 0.06}) translate(0 {-G.baseY})" fill="none" stroke="#F4E7D4" stroke-width="1" vector-effect="non-scaling-stroke" opacity={(0.2 - i * 0.0105).toFixed(3)} />
          {/each}
        </svg>
      </div>

      <svg class="curve" width={G.w} height={G.h} viewBox="0 0 {G.w} {G.h}" aria-hidden="true">
        <defs>
          <linearGradient id="ce-fill" x1="0" y1={G.peakY} x2="0" y2={G.h} gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#F4E7D4" stop-opacity=".13" /><stop offset="1" stop-color="#F4E7D4" stop-opacity="0" /></linearGradient>
          <radialGradient id="ce-glow"><stop offset="0" stop-color="#9BE0B0" stop-opacity=".55" /><stop offset="1" stop-color="#9BE0B0" stop-opacity="0" /></radialGradient>
        </defs>
        <path d="{P} L{G.w},{G.h} L0,{G.h} Z" fill="url(#ce-fill)" />
        <path d={P} fill="none" stroke="#F4E7D4" stroke-width="1.6" stroke-linecap="round" opacity=".85" />
        <line x1={G.peakX} x2={G.w} y1={G.peakY} y2={G.peakY} stroke="#F4E7D4" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="1 7" opacity=".55" />
        <line x1={G.peakX} x2={G.peakX} y1={G.peakY + 9} y2={G.h} stroke="#9BE0B0" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="0.5 6" opacity=".7" />
        <circle cx={G.peakX} cy={G.peakY} r="22" fill="url(#ce-glow)" />
        <circle cx={G.peakX} cy={G.peakY} r="11" fill="none" stroke="#9BE0B0" stroke-width="1" opacity=".55" />
        <circle cx={G.peakX} cy={G.peakY} r="5" fill="#9BE0B0" />
        <g class="scrub" opacity={sx != null && !near ? 1 : 0}>
          {#if sx != null}
            <line x1={sx} x2={sx} y1={sy + 9} y2={G.h} stroke="#F4E7D4" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="0.5 6" opacity=".7" />
            <circle cx={sx} cy={sy} r="13" fill="#FFF9EF" opacity=".12" />
            <circle cx={sx} cy={sy} r="5.5" fill="#FFF9EF" />
          {/if}
        </g>
      </svg>

      <div class="tag peak" style="left:{G.peakX}px;top:{G.peakY - G.labelGap}px;opacity:{sx != null && !near && Math.abs(sx - G.peakX) < 110 ? 0.3 : 1}">
        <div class="n">{peakValue}</div><div class="l">{peakLabel}</div>
      </div>
      {#if sx != null}
        <div class="tag rd" style="left:{sx}px;top:{sy - 18}px;opacity:{near ? 0 : 1}"><div class="n">R${price(sx).toFixed(1)}</div></div>
      {/if}

      <div class="axis" style="--pad:{G.pad}px" aria-hidden="true">
        {#each ticks as t}<span style="left:{t.left}%">R${t.v}</span>{/each}
      </div>

      <!-- Cafezinho, level on the tangent -->
      <div class="cup" style="left:{G.cupX - G.cupW / 2}px;top:{cupTop}px;width:{G.cupW}px;height:{cupH}px" aria-hidden="true">
        <div class="bob">
          <img src={cup.src} srcset={cup.srcset} sizes="(max-width: 719px) 124px, 250px" alt="" width={G.cupW} height={Math.round(cupH)} decoding="async" fetchpriority="high" />
          <!-- steam, rising from the coffee beside her, over the cup's rim (the art is mirrored to face the text, so the coffee is on the right) -->
          <svg class="steam" viewBox="0 0 100 100" preserveAspectRatio="none" style="top:{(RIM - 0.3) * 100}%;height:30%" aria-hidden="true">
            <path class="w a" d="M 84.0 100 C 88.0 82 78.0 70 84.0 52 S 87.0 22 83.0 6" />
            <path class="w b" d="M 80.0 100 C 76.0 84 85.0 68 79.0 50 S 77.0 24 81.0 8" />
            <path class="w c" d="M 86.0 100 C 90.0 86 82.0 74 87.0 58 S 89.0 32 86.0 16" />
          </svg>
        </div>
        <span class="ripple"></span><span class="ripple r2"></span>
      </div>

      <!-- scroll nudge: a drop falls from the peak into the button -->
      <span class="drip" style="left:{G.peakX}px;top:{G.peakY + 8}px;--fall:{btnTop - G.peakY - 8}px" aria-hidden="true"></span>
      <a class="down" href="#{scrollTo}" aria-label={scrollLabel} style="left:{G.peakX}px;top:{btnTop}px">↓</a>
    </div>
  </div>
</div>

<style>
  .hero {
    --mono: 'Space Mono', ui-monospace, monospace;
    --ease: cubic-bezier(.16, 1, .3, 1);
    position: relative; overflow: hidden; color: #F4E7D4;
    height: max(620px, min(100svh, 900px));
    background: radial-gradient(120% 95% at 82% -8%, #CDB088 0%, #8C6244 46%, #47292A 100%);
    font-family: 'Fraunces', Georgia, serif;
  }
  .hero::before { content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none; background: radial-gradient(96% 96% at 20% 46%, rgba(40,20,12,.5), transparent 72%); opacity: .55; }
  .glow { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: radial-gradient(36% 46% at 79% 40%, rgba(255,214,160,.26), rgba(255,214,160,0) 70%); }
  .vig { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: radial-gradient(130% 100% at 50% 35%, rgba(0,0,0,0) 55%, rgba(20,8,6,.45) 100%); }
  .grain { position: absolute; inset: 0; z-index: 1; pointer-events: none; opacity: .14; mix-blend-mode: overlay;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }

  /* home-style header, transparent over the hero */
  .hdr { position: absolute; left: 0; right: 0; top: 0; z-index: 6; height: 61px; display: flex; justify-content: space-between; align-items: center; padding: 8px 26px 0; border-bottom: 1px solid rgba(240,223,194,.22); font-size: 12px; letter-spacing: .24em; text-transform: uppercase; }
  .hdr a { color: #F4E7D4; text-decoration: none; }
  .hdr a, .k, .lede, .tag, .down { text-shadow: 0 0 1px rgba(56,30,24,.9), 0 0 6px rgba(56,30,24,.75), 0 0 16px rgba(56,30,24,.55); }
  .hdr .back { text-transform: none; letter-spacing: 0; font-size: 15px; display: inline-block; transition: transform .7s var(--ease); }
  .hdr .back:hover { transform: translateX(-4px); }

  .text { position: relative; z-index: 2; padding: 122px 64px 0; max-width: 760px; pointer-events: none; }
  .k { display: flex; align-items: center; gap: 14px; margin: 0 0 22px; font-size: 11px; letter-spacing: .28em; text-transform: uppercase; color: #F0DFC2; }
  .k span { width: 34px; height: 1px; background: rgba(240,223,194,.5); flex: none; }
  h1 { font-family: 'Fraunces', Georgia, serif; font-weight: 300; font-size: clamp(56px, 8.75vw, 120px); line-height: .95; letter-spacing: -.025em; color: #FFF9EF; margin: 0 0 18px; }
  h1 :global(em) { font-style: italic; font-weight: 300; color: #F0DFC2; }
  .lede { margin: 0; max-width: 36ch; font-size: 18px; line-height: 1.5; font-weight: 300; color: #F4E7D4; }
  .lede :global(strong) { font-weight: 300; font-style: italic; color: #FFF9EF !important; }

  /* the curve stage: the whole hero on desktop, a band under the text on phones */
  .stage { position: absolute; inset: 0; z-index: 2; }
  .fade { position: absolute; inset: 0; opacity: 0; transition: opacity .8s var(--ease); }
  .ready .fade { opacity: 1; }
  .echo { position: absolute; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;
    -webkit-mask-image: radial-gradient(42% 44% at 22% 42%, rgba(0,0,0,.25), #000 100%); mask-image: radial-gradient(42% 44% at 22% 42%, rgba(0,0,0,.25), #000 100%); }
  .echo svg { position: absolute; left: 0; top: 0; transition: transform 1.2s var(--ease); }
  .curve { position: absolute; left: 0; top: 0; overflow: visible; cursor: crosshair; }
  .scrub { transition: opacity .35s; }

  .tag { position: absolute; transform: translate(-50%, -100%); text-align: center; pointer-events: none; white-space: nowrap; transition: opacity .4s; z-index: 2; }
  .tag .n { font-family: var(--mono); font-size: 20px; color: #FFF9EF; letter-spacing: -.01em; }
  .tag .l { font-size: 12px; color: #F4E7D4; letter-spacing: .02em; }
  .tag.peak .n { color: #9BE0B0; }
  .tag.rd .n { font-size: 15px; background: rgba(40,20,14,.55); padding: 3px 8px; border-radius: 999px; box-shadow: inset 0 0 0 1px rgba(240,223,194,.25); }

  .axis { position: absolute; left: 0; right: 0; bottom: 8px; height: 14px; pointer-events: none; }
  .axis span { position: absolute; transform: translateX(-50%); font-family: var(--mono); font-size: 10.5px; color: rgba(240,223,194,.9); white-space: nowrap; }
  .axis span:first-child { transform: none; padding-left: var(--pad); }

  .cup { position: absolute; z-index: 3; pointer-events: none; }
  .cup img { width: 100%; height: auto; display: block; }
  .bob { position: relative; }
  .steam { position: absolute; left: 0; width: 100%; overflow: visible; pointer-events: none; }
  .steam .w { fill: none; stroke: rgba(255,249,239,.55); stroke-width: 2.2; stroke-linecap: round; vector-effect: non-scaling-stroke; opacity: 0; animation: ce-steam 5.4s ease-in-out infinite; }
  .steam .b { animation-delay: -1.8s; } .steam .c { animation-delay: -3.6s; }
  @keyframes ce-steam { 0% { opacity: 0; transform: translateY(8px); } 30% { opacity: .9; } 70% { opacity: .5; } 100% { opacity: 0; transform: translateY(-14px); } }
  .bob { animation: ce-float 4.6s ease-in-out infinite; }
  @keyframes ce-float { 0%, 100% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-5px) rotate(-.8deg); } }
  .ripple { position: absolute; left: 50%; bottom: 0; width: 70%; height: 16px; margin: 0 0 -8px -35%; border-radius: 50%; box-shadow: 0 0 0 1px rgba(244,231,212,.35); opacity: 0; animation: ce-ripple 4.6s ease-out infinite; }
  .ripple.r2 { animation-delay: -2.3s; }
  @keyframes ce-ripple { 0% { transform: scale(.8); opacity: .55; } 100% { transform: scale(1.35); opacity: 0; } }

  .drip { position: absolute; z-index: 4; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); background: #9BE0B0; opacity: 0; pointer-events: none; animation: ce-fall 3.2s cubic-bezier(.55,0,.85,.4) infinite; }
  @keyframes ce-fall { 0% { opacity: 0; translate: 0 0; } 12% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; translate: 0 var(--fall); } }
  .down { position: absolute; z-index: 4; transform: translate(-50%, 0); width: 38px; height: 38px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(240,223,194,.45); display: grid; place-items: center; color: #FFF9EF; font-size: 16px; text-decoration: none; transition: background-color .7s var(--ease); }
  .down:hover { background: rgba(255,248,236,.1); }

  /* phones: text first, then the curve band with the cup on its tangent */
  .phone { height: auto; }
  .phone .text { padding: 104px 20px 0; }
  .phone h1 { font-size: clamp(48px, 14vw, 64px); }
  .phone .lede { font-size: 17px; }
  .phone .stage { position: relative; inset: auto; height: clamp(300px, 88vw, 380px); margin-top: 8px; touch-action: pan-y; }
  .phone .tag .n { font-size: 17px; }
  .phone .k { letter-spacing: .2em; }
  .phone .echo { -webkit-mask-image: linear-gradient(to bottom, transparent, #000 45%); mask-image: linear-gradient(to bottom, transparent, #000 45%); }
  @media (max-width: 719px) {
    /* the phone layout comes from the media query, so the server-rendered page
       already matches the hydrated one and nothing shifts */
    .hero { height: auto; }
    .text { padding: 104px 20px 0; }
    .stage { position: relative; inset: auto; height: clamp(300px, 88vw, 380px); margin-top: 8px; touch-action: pan-y; }
    h1 { font-size: clamp(48px, 14vw, 64px); }
    .lede { font-size: 17px; }
    .k { letter-spacing: .2em; }
  }
  @media (prefers-reduced-motion: reduce) {
    .bob, .ripple, .drip, .steam .w { animation: none !important; }
    .steam .w { opacity: .6; }
    .echo svg { transition: none; }
  }
</style>

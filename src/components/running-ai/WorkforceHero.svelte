<script lang="ts">
  import { onMount } from 'svelte';
  import { agentRoster } from '@data/running-ai/agent-roster';
  import { figure, poseAt } from './salFigure';

  type Key = 'in' | 'mid' | 'out';
  // node labels and lines are verbatim from VerifiedMiddle.svelte (§3)
  const NODES: { key: Key; k: string; n: string; d: string }[] = [
    { key: 'in', k: 'Human · input', n: 'Trusted data in', d: 'Real data, checked by people I trust — not whatever the model can scrape or guess.' },
    { key: 'mid', k: 'Agent · middle', n: 'The verified middle', d: 'The agent re-presents the trusted data, flags its own discrepancies and questions, and writes in my coached voice.' },
    { key: 'out', k: 'Human · output', n: 'Comprehending review', d: 'Nothing ships until a human who understands the material has reviewed it.' },
  ];

  type Img = { src: string; srcset: string };
  let { robots }: {
    robots: { climb: Img; climbPole?: Img; ledge: Img; walkLav: Img; walkAmber: Img; confer: Img; post: Img };
  } = $props();

  let stageEl: HTMLDivElement;
  let sw = $state(1280), sh = $state(720), ready = $state(false);
  let reduce = $state(false);
  const phone = $derived(sw < 720);

  let held: Key | null = $state(null);     // hover or keyboard focus
  let picked: Key | null = $state(null);   // a tap or click
  const lit = $derived(held ?? picked ?? 'in');
  const caption = $derived(NODES.find((n) => n.key === lit)!);

  // measured geometry (stage pixels), for the wires only: everything else is CSS
  let rows: { d: string; anchors: number[]; y: number }[] = $state([]);
  let trunk: string[] = $state([]);
  let flow: string[] = $state([]);
  let spine = $state('');
  let spineEnd = $state({ x: 0, y: 0 });   // phones: the team's line into the middle
  let midBox = $state({ x: 640, y: 576, b: 605 });
  let btnTop = $state(664);
  let downEl: HTMLElement;
  let chipEls: HTMLElement[] = $state([]);
  let nodeEls: HTMLElement[] = $state([]);
  let rosterEl: HTMLElement;
  let ledeEl: HTMLElement;
  let titleEl: HTMLElement;
  let heroEl: HTMLElement;
  let climbEl: HTMLElement;
  let conferEl: HTMLElement;
  let ledgeEl: HTMLElement;
  let poleDots: { x: number; y: number }[] = $state([]);
  let trunkEnd = $state({ x: 0, y: 0 });
  let chipRow: number[] = $state([]);
  let salEl: HTMLElement;
  let salL = $state(99999);
  let rosterL: number | null = $state(null);
  let cards = $state<{ l: number; r: number; b: number }[]>([]);

  const f = (n: number) => n.toFixed(1);
  // the caption sits under the card it describes, never under the ↓ and its drip
  const capStyle = $derived.by(() => {
    const i = lit === 'in' ? 0 : lit === 'mid' ? 1 : 2, c = cards[i], gap = 30;
    if (!c) return '';
    let l = c.l, r = Math.min(sw - 64, Math.max(c.r, c.l + 300));
    if (i === 0) r = Math.min(r, midBox.x - gap);
    if (i === 1) { l = midBox.x + gap; r = Math.min(sw - 64, Math.max(c.r, l + 300)); }
    if (i === 2) r = Math.min(r, salL - 14);
    return `translate:${Math.round(l - 64)}px 0;width:${Math.round(Math.max(180, r - l))}px`;
  });

  // nothing is measured until the web fonts are in: fallback glyphs are wider
  let fontsOk = false;
  function measure() {
    if (!stageEl || !fontsOk) return;
    const s = stageEl.getBoundingClientRect();
    sw = s.width; sh = s.height;
    const textR = (el: HTMLElement) => { const g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect().right - s.left; };
    const rel = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top, cx: (r.left + r.right) / 2 - s.left, cy: (r.top + r.bottom) / 2 - s.top }; };
    if (nodeEls.length < 3 || nodeEls.some((e) => !e)) return;
    if (!phone && ledeEl && titleEl) {
      // Layout lives in CSS (see .wf-stage). The script only corrects two inputs, once:
      // the flow keeps at least 48px under the intro, and the roles start clear of the title.
      // the flow keeps 48px under the intro, and where the conferring pair stands under the
      // intro's text, the pair's antennae keep 24px clear of it too
      const base = parseFloat(getComputedStyle(stageEl).getPropertyValue('--ft0')) / 100 || 0.76;
      // robots standing above the cards and under the intro's text keep clear of it:
      // the pair's antennae by 24px, a walker by 12px (measured from the card top, which is --ft)
      const lede = rel(ledeEl), lr = textR(ledeEl), cardT = nodeEls[1] ? rel(nodeEls[1]).t : sh * base;
      let clear = 48;
      for (const [el, pad] of [[conferEl, 24], [walk1El, 12], [ledgeEl, 7]] as [HTMLElement, number][]) {
        if (!el) continue; const r = rel(el);
        if (r.l < lr + 8) clear = Math.max(clear, cardT - r.t + pad);
      }
      const ft = Math.round(Math.max(lede.b + clear, sh * base));
      const cssRl = Math.max(sw * 0.5, 533);
      const rl = Math.round(Math.max(cssRl, textR(titleEl) + 64, textR(ledeEl) + 56));
      const want = { ft: ft > sh * base + 1 ? `${ft}px` : '', rl: rl > cssRl + 2 ? `${rl}px` : '' };
      const cur = { ft: stageEl.style.getPropertyValue('--ft'), rl: stageEl.style.getPropertyValue('--rl') };
      if (want.ft !== cur.ft || want.rl !== cur.rl) {
        for (const [k, v] of Object.entries(want)) v ? stageEl.style.setProperty(`--${k}`, v) : stageEl.style.removeProperty(`--${k}`);
        requestAnimationFrame(measure); return;
      }
      rosterL = rl;
    }
    ready = true;   // the final layout pass: only now do the flow and its robots appear
    const [a, m, o] = nodeEls.map(rel);
    midBox = { x: m.cx, y: m.t, b: m.b };
    cards = [a, m, o].map((c) => ({ l: c.l, r: c.r, b: c.b }));
    btnTop = downEl ? downEl.getBoundingClientRect().top - stageEl.getBoundingClientRect().top : sh - 18 - 38;
    if (phone) {
      // straight down beside the card column, then into the middle card's edge
      const rb = rel(rosterEl), x = Math.min(sw - 14, Math.max(a.r, m.r) + 22);
      spine = `M${f(x)},${f(rb.b + 6)} V${f(m.cy - 10)} Q${f(x)},${f(m.cy)} ${f(x - 10)},${f(m.cy)} H${f(m.r)}`;
      spineEnd = { x: m.r, y: m.cy };
      const sx = a.l + Math.min(110, (a.r - a.l) / 2);
      flow = [`M${f(sx)},${f(a.b)} V${f(m.t)}`, `M${f(sx)},${f(m.b)} V${f(o.t)}`];
      rows = []; trunk = [];
      return;
    }
    spine = '';
    flow = [`M${f(a.r + 6)},${f(a.cy)} L${f(m.l - 6)},${f(m.cy)}`, `M${f(m.r + 6)},${f(m.cy)} L${f(o.l - 6)},${f(o.cy)}`];
    // blueprint routing: each row of roles hangs on one wire, the wires meet a
    // trunk, and the trunk drops into the middle card (left of the conferring pair)
    const chips = chipEls.filter(Boolean).map(rel);
    const T = (rosterL ?? Math.max(sw * 0.5, 533)) - 22;
    const byRow = new Map<number, typeof chips>();
    for (const c of chips) { const k = Math.round(c.cy / 8); byRow.set(k, [...(byRow.get(k) ?? []), c]); }
    const keys = [...byRow.keys()];
    chipRow = chips.map((c) => keys.indexOf(Math.round(c.cy / 8)));
    rows = [...byRow.values()].map((r) => ({ y: r[0].cy, d: `M${f(T)},${f(r[0].cy)} H${f(Math.max(...r.map((c) => c.l)))}`, anchors: r.map((c) => c.l - 3) }));
    // the trunk drops down to the conferring pair and ends on a dot just above them:
    // the team's work arrives where the agents confer. Its run passes above their antennae.
    const top = Math.min(...rows.map((r) => r.y));
    const cf = conferEl ? rel(conferEl) : { l: m.l, r: m.r, t: m.t - 40, b: m.t, cx: m.cx, cy: m.t - 20 };
    const endX = cf.cx, endY = cf.t - 4, joinY = cf.t - 20, rad = Math.min(12, (T - endX) / 2);
    trunkEnd = { x: endX, y: endY };
    if (salEl) { const sr = rel(salEl); salL = sr.l + (sr.r - sr.l) * 0.12; }
    const bend = `V${f(joinY - rad)} Q${f(T)},${f(joinY)} ${f(T - rad)},${f(joinY)} H${f(endX + rad)} Q${f(endX)},${f(joinY)} ${f(endX)},${f(joinY + rad)} V${f(endY)}`;
    // the climber's painted pole IS the trunk where it hangs: the drawn wire stops at a dot
    // above it and resumes from a dot below it
    const pole = climbEl ? rel(climbEl) : null;
    const hasPole = pole && pole.t > top && pole.b < joinY - rad;
    poleDots = hasPole ? [{ x: T, y: pole.t + 3 }, { x: T, y: pole.b - 3 }] : [];
    trunk = hasPole
      ? [`M${f(T)},${f(top)} V${f(pole.t + 3)}`, `M${f(T)},${f(pole.b - 3)} ${bend}`]
      : [`M${f(T)},${f(top)} ${bend}`];
  }

  let wrapEl: HTMLElement;
  let walk1El: HTMLElement, handoffEl: HTMLElement;
  // the story is built (or not needed): the flow may show, its carrier already in place
  let built = $state(false);
  let qEl: HTMLElement, bglowMidEl: HTMLElement, approveEl: HTMLElement, ringEl: HTMLElement;
  let sparkEls: HTMLElement[] = [];
  // the approval's sparks: where each flies to from the stamp (px), mostly up and out, never into the card
  const SPARKS = [[-100, -40], [-80, -92], [-36, -118], [10, -128], [56, -112], [96, -80], [124, -34], [-118, -8], [140, 6], [-58, -64], [34, -76], [80, -136], [-10, -84], [112, -112]];
  const SAL_END = figure(poseAt(1)), SAL_START = figure(poseAt(0));
  let salBody: SVGPathElement, salLocks: SVGPathElement, salElbow: SVGCircleElement;
  let salArm: SVGPathElement[] = [];
  function drawSal(t: number) {
    if (!salBody) return;
    const f = figure(poseAt(t));
    salBody.setAttribute('d', f.body);
    f.arm.forEach((d, i) => salArm[i]?.setAttribute('d', d));
    salLocks.setAttribute('d', f.locks);
    salElbow.setAttribute('cx', String(f.elbow.x)); salElbow.setAttribute('cy', String(f.elbow.y)); salElbow.setAttribute('r', String(f.elbow.r));
  }
  let killStory: (() => void) | null = null;
  async function buildStory() {
    if (reduce || shortScreen() || !wrapEl || killStory || building) { built = true; return; }
    building = true;
    try { await makeStory(); } finally { building = false; built = true; }
  }
  let building = false;
  async function makeStory() {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
    gsap.registerPlugin(ScrollTrigger);
    // tall phones: the opening sticks with its foot at the bottom of the screen
    const setHH = () => heroEl.style.setProperty('--hh', `${heroEl.offsetHeight}px`);
    setHH(); ScrollTrigger.addEventListener('refreshInit', setHH);
    // every painting is decoded before the first frame, so nothing pops in mid-scrub
    await Promise.all([...heroEl.querySelectorAll('img')].map((i) => (i as HTMLImageElement).decode().catch(() => {})));
    const R = (el: Element) => el.getBoundingClientRect();
    const gapPx = () => R(nodeEls[1]).left - R(nodeEls[0]).right;
    const snap = { x: 1, y: 1 };
    // the CSS first frame uses calc() and can land on half pixels; hand GSAP whole-pixel starts
    // so that any revert (refresh, resize) also lands on whole pixels
    gsap.set(walk1El, { x: Math.round(-(gapPx() / 2 + 12)) });

    let route: { x: number; y: number; d: number }[] = [];
    const along = { u: 0 };
    function plan() {
      gsap.set(handoffEl, { x: 0, y: 0 });
      const hb = R(handoffEl), mid = R(nodeEls[1]), out = R(nodeEls[2]);
      const pts: [number, number][] = [];
      const line = (x0: number, y0: number, x1: number, y1: number) => {
        const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2));
        for (let i = 0; i <= n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
      };
      // a quadratic arc: the step, eased by its own shape (it rises, crests, settles)
      const arc = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) => {
        for (let i = 0; i <= 40; i++) { const t = i / 40, m = 1 - t; pts.push([m * m * x0 + 2 * m * t * cx + t * t * x1, m * m * y0 + 2 * m * t * cy + t * t * y1]); }
      };
      if (!phone) {
        const yFlow = mid.top + mid.height / 2 - hb.bottom;          // standing on the flow line
        const xStart = mid.right + 8 - hb.left;                       // just off the middle card
        const xEdge = Math.max(xStart, out.left - 4 - hb.right);      // toes at the review card's edge
        const xOn = out.left + 6 - hb.left;                           // standing on its top edge
        line(xStart, yFlow, xEdge, yFlow);
        arc(xEdge, yFlow, xEdge + (xOn - xEdge) * 0.45, -16, xOn, 0);
        line(xOn, 0, 0, 0);
      } else {
        // phones: the cards are stacked, so the route is short: from beside the middle card,
        // a small hop down to beside the review card
        const x0 = mid.right + 6 - hb.left, y0 = mid.bottom - 2 - hb.bottom;
        arc(x0, y0, x0 / 2 + 12, y0 - 22, 0, 0);
      }
      let d = 0;
      route = pts.map(([x, y], i) => { if (i) d += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); return { x, y, d }; });
      walk();
    }
    function walk() {
      if (!route.length) return;
      const total = route[route.length - 1].d, at = along.u * total;
      let i = 1; while (i < route.length - 1 && route[i].d < at) i++;
      const a = route[i - 1], b = route[i], f = b.d > a.d ? (at - a.d) / (b.d - a.d) : 0;
      gsap.set(handoffEl, { x: Math.round(a.x + (b.x - a.x) * f), y: Math.round(a.y + (b.y - a.y) * f), force3D: true });
    }
    plan();
    ScrollTrigger.addEventListener('refresh', plan);

    const carryFrom = phone ? 0.55 : 0.35, landAt = phone ? 0.78 : 0.62;
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.fromTo(walk1El, { x: () => Math.round(-(gapPx() / 2 + 12)) }, { x: 0, duration: 0.2, ease: 'power1.inOut', snap, force3D: true }, 0)
      .fromTo(bglowMidEl, { opacity: 0.35 }, { opacity: 1, duration: 0.15 }, 0.2)
      .fromTo(along, { u: 0 }, { u: 1, duration: 0.85 - carryFrom, ease: 'power1.inOut', onUpdate: walk }, carryFrom)
      .fromTo(heroEl, { '--glow': 0 }, { '--glow': 1, duration: 0.04 }, landAt)
      .fromTo(heroEl, { '--rim': 0 }, { '--rim': 1, duration: 0.37, ease: 'sine.inOut' }, 0.48)
      .fromTo(qEl, { opacity: 1 }, { opacity: 0, duration: 0.3, ease: 'sine.inOut' }, 0.5)
      // the approval, as her hand lands on her hip: '✓ Approve' stamps onto the review card, a
      // ring and a burst of sparks go out from it, and the card flares, then settles
      .fromTo(approveEl, { scale: 2.3, rotation: -14, opacity: 0 }, { scale: 1, rotation: -3, opacity: 1, duration: 0.035, ease: 'back.out(2.2)' }, 0.845)
      .fromTo(heroEl, { '--pop': 0 }, { '--pop': 1, duration: 0.012 }, 0.875)
      .fromTo(heroEl, { '--pop': 1 }, { '--pop': 0.3, duration: 0.07, ease: 'power1.out', immediateRender: false }, 0.887)
      .fromTo(ringEl, { scale: 0.3, opacity: 1 }, { scale: 3.4, opacity: 0, duration: 0.07, ease: 'power2.out', immediateRender: false }, 0.876);
    sparkEls.forEach((el, i) => {
      const [x, y] = SPARKS[i];
      tl.fromTo(el, { x: 0, y: 0, scale: 1, rotation: 0 }, { x, y, scale: 0, rotation: i % 2 ? 160 : -160, duration: 0.085, ease: 'power3.out', snap: { x: 1, y: 1 }, immediateRender: false }, 0.876 + (i % 3) * 0.004);
    });
    // Her pose is drawn from the story time itself, so it is continuous and reverses with the
    // scroll: the confused hold with a head-scratch fidget (40-64%), then the arm comes down to
    // her hip (65-88%) and the settled pose holds (see salFigure.ts).
    const pose = { t: 0 };
    const showFrame = () => drawSal(pose.t);
    tl.fromTo(pose, { t: 0 }, { t: 0.9999, duration: 0.9999, ease: 'none', onUpdate: showFrame }, 0)
      .to({}, { duration: 0.09 }, 0.91);
    const st = ScrollTrigger.create({
      trigger: wrapEl,
      // the story starts once the whole opening is in view (tall phones scroll to its foot first)
      start: () => `top+=${Math.max(0, heroEl.offsetHeight - innerHeight)} top`,
      end: 'bottom bottom',
      scrub: 0.4,
      // phones hide the first walker and the conferring pair, so their shorter scroll plays the second half
      animation: phone ? tl.tweenFromTo(0.5, tl.duration(), { paused: true, ease: 'none' }) : tl,
      invalidateOnRefresh: true,
    });
    // tearing down hands the scene back to CSS: the finished scene under reduced motion or on a
    // short screen, the first frame otherwise (a rebuild then starts from it)
    killStory = () => {
      st.kill(); tl.kill(); ScrollTrigger.removeEventListener('refresh', plan);
      gsap.set([walk1El, handoffEl, qEl, bglowMidEl, approveEl, ringEl, ...sparkEls].filter(Boolean), { clearProps: 'transform,opacity' });
      drawSal(0);
      heroEl.style.removeProperty('--glow'); heroEl.style.removeProperty('--rim'); heroEl.style.removeProperty('--pop');
      killStory = null;
    };
  }
  // short screens (under 620px tall, any width) keep the finished scene: the opening is at
  // least 620px tall, so a pinned story would play below the fold
  const shortScreen = () => innerHeight < 620;
  // the scroll cue breathes only while the page is at the very top
  let atTop = $state(true);
  const stopTour = () => {};
  function select(k: Key) { picked = picked === k ? null : k; }
  function onKey(e: KeyboardEvent, k: Key) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(k); } }

  // role pills: the chosen role lights, its wire pulses into the flow, and the climber reacts
  let role: number | null = $state(null);
  let pulse = $state(0);
  function pickRole(i: number) {
    role = role === i ? null : i; pulse += 1;
    // the climber slides up its pole (45 sprite rows, inside the 50 clipped off its top, so its
    // own painted pole never pokes past the still one)
    const hop = climbEl ? Math.round((climbEl.offsetWidth / 332) * 45) : 0;
    if (!reduce && climbEl) climbEl.animate([{ translate: '0 0' }, { translate: `0 -${hop}px` }, { translate: '0 0' }], { duration: 520, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  }
  // the cursor drifts the grid and the glow a few pixels
  function onMove(e: PointerEvent) {
    if (reduce || e.pointerType !== 'mouse' || !heroEl) return;
    const r = heroEl.getBoundingClientRect();
    heroEl.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    heroEl.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  }

  onMount(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const setReduce = () => { reduce = mq.matches; if (reduce) killStory?.(); else buildStory(); };
    reduce = mq.matches;
    mq.addEventListener('change', setReduce);
    const ro = new ResizeObserver(() => measure());
    ro.observe(stageEl);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { fontsOk = true; measure(); requestAnimationFrame(() => buildStory()); });
    const onScroll = () => { atTop = scrollY <= 0; };
    // crossing the short-screen line switches between the pinned story and the finished scene
    const onResize = () => { if (shortScreen()) killStory?.(); else if (!reduce && fontsOk) buildStory(); };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    return () => { ro.disconnect(); killStory?.(); mq.removeEventListener('change', setReduce); removeEventListener('scroll', onScroll); removeEventListener('resize', onResize); };
  });

  let lastPhone: boolean | null = null;
  $effect(() => {
    phone; requestAnimationFrame(measure);
    // crossing the phone breakpoint changes which robots walk: rebuild the story for it
    if (lastPhone !== null && lastPhone !== phone && killStory) { killStory(); buildStory(); }
    lastPhone = phone;
  });
</script>

<div class="wf-scrub" bind:this={wrapEl}>
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="wf-hero" bind:this={heroEl} onpointermove={onMove} class:wf-ready={ready} class:wf-built={built} class:wf-moved={!atTop}>
  <div class="wf-dots"></div><div class="wf-glow"></div><div class="wf-vig"></div><div class="wf-grain"></div>

  <header class="wf-hdr">
    <a href="/">Sally Kellaway</a>
    <a href="/work" class="wf-back">← Work</a>
  </header>

  <div class="wf-text">
    <div class="wf-k"><span></span>Case study 02 · a point of view</div>
    <h1 bind:this={titleEl}>Where the<br /><em>Human Goes</em></h1>
    <p class="wf-lede" bind:this={ledeEl}>I went from asking AI for answers to directing teams of agents. This is the working philosophy I'm writing as I go — hypotheses, not commandments.</p>
  </div>

  <div class="wf-stage" bind:this={stageEl}>
    <span class="wf-corner wf-c1"></span><span class="wf-corner wf-c3"></span>
    <svg class="wf-wires" width={sw} height={sh} viewBox="0 0 {sw} {sh}" aria-hidden="true">
      {#each rows as r, ri}
        <path d={r.d} class="wf-link" class:wf-on={lit === 'mid'} />
        {#if role != null && chipRow[role] === ri}{#key pulse}<path d={r.d} class="wf-pulse" />{#each trunk as d}<path {d} class="wf-pulse wf-pulse-late" />{/each}{/key}{/if}
        {#each r.anchors as x}<circle cx={x} cy={r.y} r="2.4" class="wf-anchor" />{/each}
      {/each}
      {#each trunk as d}<path {d} class="wf-link wf-trunk" class:wf-on={lit === 'mid'} />{/each}
      {#each poleDots as d}<circle cx={d.x} cy={d.y} r="2.6" class="wf-anchor wf-poledot" />{/each}
      {#if trunk.length}<circle cx={trunkEnd.x} cy={trunkEnd.y} r="2.6" class="wf-anchor wf-poledot" />{/if}
      {#each flow as d}<path {d} class="wf-wire" />{/each}
      {#if spine}<path d={spine} class="wf-link wf-spine" /><circle cx={spineEnd.x} cy={spineEnd.y} r="3" class="wf-spine-dot" />{/if}
      {#if !phone}<line x1={midBox.x} x2={midBox.x} y1={midBox.b + 8} y2={btnTop - 4} class="wf-drop" />{/if}
    </svg>

    <!-- the robots' antennae light the scene: a faint amber glow behind each cluster -->
    <span class="wf-bglow wf-bglow-mid" bind:this={bglowMidEl} aria-hidden="true"></span>
    <span class="wf-bglow wf-bglow-team" aria-hidden="true"></span>

    <!-- one robot climbs the trunk wire; its painted pole stands in for that stretch of wire -->
    <!-- the climber's pole is its own still layer, so the climber can slide up it without the
         pole ever leaving the line -->
    {#if robots.climbPole}<img class="wf-climb-pole" src={robots.climbPole.src} srcset={robots.climbPole.srcset} sizes="70px" alt="" aria-hidden="true" decoding="async" />{/if}
    <img class="wf-bot wf-climb" bind:this={climbEl} src={robots.climb.src} srcset={robots.climb.srcset} sizes="70px" alt="" aria-hidden="true" decoding="async" />


    <div class="wf-flow">
      {#each NODES as n, i}
        <div
          class="wf-node wf-n-{n.key} {n.key === 'mid' ? 'wf-agent' : 'wf-human'}"
          class:wf-lit={lit === n.key}
          bind:this={nodeEls[i]}
          tabindex="0"
          role="button"
          aria-pressed={picked === n.key}
          aria-label="{n.k} {n.n}{n.key === 'out' ? ' ✓ Approve' : ''}"
          aria-describedby="wf-d-{n.key}"
          onclick={() => select(n.key)}
          onkeydown={(e) => onKey(e, n.key)}
          onpointerenter={(e) => { if (e.pointerType === 'mouse') { stopTour(); held = n.key; } }}
          onpointerleave={() => (held = null)}
          onfocus={() => { stopTour(); held = n.key; }}
          onblur={() => (held = null)}
        >
          <span class="wf-nk">{#if n.key === 'mid'}<span class="wf-cluster"><i></i><i></i><i></i></span>{:else}<span class="wf-ndot"></span>{/if}{n.k}</span>
          <span class="wf-nn">{#if n.key === 'mid'}The <em>verified</em> middle{:else}{n.n}{/if}</span>
          <span class="wf-sr" id="wf-d-{n.key}">{n.d}</span>
          {#if n.key === 'in'}
            <!-- a reader sits on the input card's top edge, legs tucked behind it (its painted
                 plank is clipped away, so the seat is the card's own edge) -->
            <img class="wf-bot wf-ledge" bind:this={ledgeEl} src={robots.ledge.src} srcset={robots.ledge.srcset} sizes="78px" alt="" aria-hidden="true" decoding="async" />
          {/if}
          {#if n.key === 'mid'}
            <!-- two confer on the middle card; one brings a lavender card in from the input,
                 another sets off with an amber card for the review -->
            <img class="wf-bot wf-confer" bind:this={conferEl} src={robots.confer.src} srcset={robots.confer.srcset} sizes="102px" alt="" aria-hidden="true" decoding="async" />
            <img class="wf-bot wf-walk1" bind:this={walk1El} src={robots.walkLav.src} srcset={robots.walkLav.srcset} sizes="60px" alt="" aria-hidden="true" decoding="async" />
            <img class="wf-bot wf-climb-phone" src={robots.climb.src} srcset={robots.climb.srcset} sizes="44px" alt="" aria-hidden="true" decoding="async" />
          {/if}
          {#if n.key === 'out'}
            <!-- and posts it into the review card's edge -->
            <!-- the approval (the hook demo's own button label), stamped as she settles -->
            <span class="wf-approve" bind:this={approveEl} aria-hidden="true">✓ Approve</span>
            <span class="wf-burst" aria-hidden="true"><b bind:this={ringEl}></b>{#each SPARKS as _, i}<i bind:this={sparkEls[i]} class="wf-s{i % 3}"></i>{/each}</span>
            <img bind:this={handoffEl} class="wf-bot wf-handoff" src={robots.walkLav.src} srcset={robots.walkLav.srcset} sizes="60px" alt="" aria-hidden="true" decoding="async" />
            <!-- one sits on the review card's top edge, reading; its legs hang behind the card -->
          {/if}
        </div>
      {/each}
    </div>

    <div class="wf-roster" bind:this={rosterEl} aria-label="The agent team">
      {#each agentRoster as r, i}
        <button type="button" class="wf-chip" class:wf-chip-on={role === i} aria-pressed={role === i} bind:this={chipEls[i]} onclick={() => pickRole(i)}>{r}</button>
      {/each}
    </div>

    <p class="wf-caption" aria-hidden="true" class:wf-capshow={held != null || picked != null} class:wf-cappick={picked != null} style={phone || !ready || !cards.length ? '' : capStyle}>{#key lit}<span>{caption.d}</span>{/key}</p>

    <a class="wf-down" bind:this={downEl} href="#wf-facts" aria-label="Skip to content">↓</a>

    <span class="wf-q" bind:this={qEl} aria-hidden="true">?</span>
    <div class="wf-sal" bind:this={salEl} aria-hidden="true">
      <!-- a silhouette drawn in code: one dark fill over the union of her outline, loose locks and
           her jointed arm (the filter melts the joints together and backlights the edge). The finished pose is the
           no-JS / reduced-motion / short-screen figure; the live one is the story's. -->
      <svg viewBox="0 0 1024 1536" width="1024" height="1536">
        <defs>
          <linearGradient id="wf-silfill" gradientUnits="userSpaceOnUse" x1="140" y1="760" x2="760" y2="380">
            <stop offset="0" stop-color="#0A0C1E" /><stop offset=".55" stop-color="#14132F" /><stop offset="1" stop-color="#2B1A3D" />
          </linearGradient>
          <filter id="wf-sil" filterUnits="userSpaceOnUse" x="-320" y="-80" width="1640" height="1760" color-interpolation-filters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="b" />
            <feComponentTransfer in="b" result="goo"><feFuncA type="linear" slope="5" intercept="-2" /></feComponentTransfer>
            <feMorphology in="SourceGraphic" operator="dilate" radius="4" result="col" />
            <feComposite in="col" in2="goo" operator="in" result="body" />
            <feGaussianBlur in="goo" stdDeviation="2.6" result="gs" />
            <feOffset in="gs" dx="-4.5" dy="1.6" result="gsl" />
            <feComposite in="goo" in2="gsl" operator="arithmetic" k2="1" k3="-1" result="core" />
            <feGaussianBlur in="goo" stdDeviation="6" result="gb" />
            <feOffset in="gb" dx="-12" dy="4" result="gbl" />
            <feComposite in="goo" in2="gbl" operator="arithmetic" k2=".4" k3="-.4" /><feGaussianBlur stdDeviation="2.5" result="fall" />
            <feComposite in="core" in2="fall" operator="arithmetic" k2="1" k3="1" /><feComposite in2="goo" operator="in" result="edgeL" />
            <feFlood flood-color="#F7C27E" flood-opacity=".95" /><feComposite in2="edgeL" operator="in" result="amber" />
            <feOffset in="gs" dx="4" dy="0.6" result="gbr" />
            <feComposite in="goo" in2="gbr" operator="arithmetic" k2="1" k3="-1" result="edgeR" />
            <feFlood flood-color="#C4B5FD" flood-opacity=".38" /><feComposite in2="edgeR" operator="in" result="lav" />
            <feGaussianBlur in="goo" stdDeviation="16" /><feOffset dx="-30" dy="12" result="wb" />
            <feComposite in="goo" in2="wb" operator="arithmetic" k2="1" k3="-1" /><feGaussianBlur stdDeviation="10" />
            <feComposite in2="goo" operator="in" result="wm" /><feFlood flood-color="#F2B66D" flood-opacity=".14" /><feComposite in2="wm" operator="in" result="warm" />
            <feGaussianBlur in="goo" stdDeviation="10" /><feOffset dx="6" dy="-2" /><feComposite in2="goo" operator="out" result="og" />
            <feFlood flood-color="#F2B66D" flood-opacity=".32" /><feComposite in2="og" operator="in" result="glow" />
            <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" /><feColorMatrix values="0 0 0 0 .6  0 0 0 0 .55  0 0 0 0 .8  0 0 0 .06 0" />
            <feComposite in2="goo" operator="in" result="tex" />
            <feMerge><feMergeNode in="glow" /><feMergeNode in="body" /><feMergeNode in="tex" /><feMergeNode in="warm" /><feMergeNode in="lav" /><feMergeNode in="amber" /></feMerge>
          </filter>
          <filter id="wf-sil-sm" filterUnits="userSpaceOnUse" x="-320" y="-80" width="1640" height="1760" color-interpolation-filters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation="7.5" result="b" />
            <feComponentTransfer in="b" result="goo"><feFuncA type="linear" slope="5" intercept="-2" /></feComponentTransfer>
            <feMorphology in="SourceGraphic" operator="dilate" radius="12" result="col" />
            <feComposite in="col" in2="goo" operator="in" result="body" />
            <feGaussianBlur in="goo" stdDeviation="7.8" result="gs" />
            <feOffset in="gs" dx="-13.5" dy="4.8" result="gsl" />
            <feComposite in="goo" in2="gsl" operator="arithmetic" k2="1" k3="-1" result="core" />
            <feGaussianBlur in="goo" stdDeviation="18" result="gb" />
            <feOffset in="gb" dx="-36" dy="12" result="gbl" />
            <feComposite in="goo" in2="gbl" operator="arithmetic" k2=".4" k3="-.4" /><feGaussianBlur stdDeviation="7.5" result="fall" />
            <feComposite in="core" in2="fall" operator="arithmetic" k2="1" k3="1" /><feComposite in2="goo" operator="in" result="edgeL" />
            <feFlood flood-color="#F7C27E" flood-opacity=".95" /><feComposite in2="edgeL" operator="in" result="amber" />
            <feOffset in="gs" dx="12" dy="1.8" result="gbr" />
            <feComposite in="goo" in2="gbr" operator="arithmetic" k2="1" k3="-1" result="edgeR" />
            <feFlood flood-color="#C4B5FD" flood-opacity=".38" /><feComposite in2="edgeR" operator="in" result="lav" />
            <feGaussianBlur in="goo" stdDeviation="48" /><feOffset dx="-90" dy="36" result="wb" />
            <feComposite in="goo" in2="wb" operator="arithmetic" k2="1" k3="-1" /><feGaussianBlur stdDeviation="30" />
            <feComposite in2="goo" operator="in" result="wm" /><feFlood flood-color="#F2B66D" flood-opacity=".14" /><feComposite in2="wm" operator="in" result="warm" />
            <feGaussianBlur in="goo" stdDeviation="30" /><feOffset dx="18" dy="-6" /><feComposite in2="goo" operator="out" result="og" />
            <feFlood flood-color="#F2B66D" flood-opacity=".32" /><feComposite in2="og" operator="in" result="glow" />
            <feTurbulence type="fractalNoise" baseFrequency="0.18" numOctaves="2" seed="3" /><feColorMatrix values="0 0 0 0 .6  0 0 0 0 .55  0 0 0 0 .8  0 0 0 .06 0" />
            <feComposite in2="goo" operator="in" result="tex" />
            <feMerge><feMergeNode in="glow" /><feMergeNode in="body" /><feMergeNode in="tex" /><feMergeNode in="warm" /><feMergeNode in="lav" /><feMergeNode in="amber" /></feMerge>
          </filter>
        </defs>
        <g class="wf-pose wf-pose-end" filter="url(#wf-sil)">
          <path class="wf-pose-body" d={SAL_END.body} /><path d={SAL_END.locks} />{#each SAL_END.arm as d}<path {d} />{/each}
          <circle cx={SAL_END.elbow.x} cy={SAL_END.elbow.y} r={SAL_END.elbow.r} />
        </g>
        <g class="wf-pose wf-pose-live" filter="url(#wf-sil)">
          <path class="wf-pose-body" bind:this={salBody} d={SAL_START.body} /><path bind:this={salLocks} d={SAL_START.locks} />{#each SAL_START.arm as d, i}<path bind:this={salArm[i]} {d} />{/each}
          <circle bind:this={salElbow} cx={SAL_START.elbow.x} cy={SAL_START.elbow.y} r={SAL_START.elbow.r} />
        </g>
      </svg>
    </div>
  </div>
</div>
  <!-- the extra scroll the story plays over (the opening sticks while this passes) -->
  <div class="wf-scrub-tail" aria-hidden="true"></div>
</div>

<style>
  /* Fallbacks tuned so Georgia wraps like Fraunces while the web font is on its way
     (the roles and the intro: 104%; the large title: 95%), so nothing reflows when it lands. */
  @font-face { font-family: 'Fraunces WF Fallback'; src: local('Georgia'); size-adjust: 104%; ascent-override: 95%; descent-override: 25%; line-gap-override: 0%; }
  @font-face { font-family: 'Fraunces WF Title Fallback'; src: local('Georgia'); size-adjust: 95%; ascent-override: 95%; descent-override: 25%; line-gap-override: 0%; }
  .wf-hero {
    --mono: 'Space Mono', ui-monospace, monospace;
    --ease: cubic-bezier(.16, 1, .3, 1);
    --lav: #C4B5FD;
    position: relative; overflow: hidden; color: #fff;
    height: max(620px, 100svh);
    background: radial-gradient(120% 95% at 82% -8%, #33307A 0%, #1B2240 48%, #0F1328 100%);
    font-family: 'Fraunces', 'Fraunces WF Fallback', Georgia, serif;
  }
  .wf-dots { position: absolute; inset: 0; z-index: 0; pointer-events: none; background-image: radial-gradient(rgba(196,181,253,.16) 1px, transparent 1px); background-size: 26px 26px;
    -webkit-mask-image: radial-gradient(90% 80% at 70% 45%, #000 30%, transparent 85%); mask-image: radial-gradient(90% 80% at 70% 45%, #000 30%, transparent 85%); }
  .wf-glow { position: absolute; inset: 0; z-index: 1; pointer-events: none;
    background: radial-gradient(34% 44% at 82% 30%, rgba(201,128,150,.13), transparent 70%), radial-gradient(40% 50% at 12% 98%, rgba(124,58,237,.30), transparent 70%); }
  .wf-vig { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: radial-gradient(130% 100% at 50% 35%, rgba(0,0,0,0) 55%, rgba(6,8,22,.5) 100%); }
  .wf-grain { position: absolute; inset: 0; z-index: 1; pointer-events: none; opacity: .12; mix-blend-mode: overlay;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
  .wf-corner { position: absolute; z-index: 2; width: 22px; height: 22px; border: 0 solid rgba(196,181,253,.38); pointer-events: none; }
  .wf-c1 { top: 80px; left: 26px; border-width: 1.5px 0 0 1.5px; } .wf-c2 { top: 80px; right: 26px; border-width: 1.5px 1.5px 0 0; }
  .wf-c3 { bottom: 26px; left: 26px; border-width: 0 0 1.5px 1.5px; } .wf-c4 { bottom: 26px; right: 26px; border-width: 0 1.5px 1.5px 0; }

  /* home-style header, transparent over the hero */
  .wf-hdr { position: absolute; left: 0; right: 0; top: 0; z-index: 6; height: 61px; display: flex; justify-content: space-between; align-items: center; padding: 8px 26px 0; border-bottom: 1px solid rgba(196,181,253,.2); font-size: 12px; letter-spacing: .24em; text-transform: uppercase; }
  .wf-hdr a { color: #fff; text-decoration: none; }
  .wf-hdr .wf-back { text-transform: none; letter-spacing: 0; font-size: 15px; display: inline-block; transition: transform .7s var(--ease); }
  .wf-hdr .wf-back:hover { transform: translateX(-4px); }

  .wf-text { position: relative; z-index: 3; margin-left: max(0px, calc((100% - 1600px) / 2)); margin-top: max(0px, calc((100svh - 940px) / 2)); padding: 122px 64px 0; max-width: 760px; pointer-events: none; }
  .wf-k { display: flex; align-items: center; gap: 14px; margin: 0 0 22px; font-size: 11px; letter-spacing: .28em; text-transform: uppercase; color: rgba(196,181,253,.9); }
  .wf-k span { width: 34px; height: 1px; background: rgba(196,181,253,.55); flex: none; }
  h1 { font-family: 'Fraunces', 'Fraunces WF Title Fallback', Georgia, serif; font-weight: 300; font-size: clamp(56px, 8.75vw, 118px); line-height: .95; letter-spacing: -.025em; color: #fff; margin: 0; }
  /* squarer, shorter screens (e.g. 1024x640): a slightly smaller title gives the flow room under the intro */
  @media (max-aspect-ratio: 17/10) and (min-width: 720px) { h1 { font-size: clamp(56px, min(8.75vw, 12.5vh), 118px); } }
  /* squarer narrow screens: the flow sits a little lower so the conferring pair clears the intro */
  @media (max-aspect-ratio: 17/10) and (min-width: 720px) and (max-width: 1099px) { .wf-stage { --ft0: 81%; } h1 { font-size: clamp(52px, min(8.75vw, 11vh), 118px); } }
  /* short wide screens (e.g. 1280x600, 1280x640): the whole opening is fitted to the window by
     height-based clamps, the way the LATAM hero does, so the cards and the cue are all on screen */
  @media (min-width: 720px) and (max-height: 700px) {
    h1 { font-size: clamp(46px, min(8.75vw, 10.5vh), 118px); }
    .wf-text { padding-top: calc(61px + 3.5vh); }
    .wf-k { margin-bottom: 12px; }
    h1::after { margin: 14px 0 12px; }
    .wf-lede { font-size: 16px; line-height: 1.42; }
  }
  @media (min-width: 720px) and (max-height: 619px) {
    .wf-hero { height: 100svh; }
    .wf-stage { --H: 100svh; }
  }
  h1 em { font-style: italic; font-weight: 300; color: var(--lav); }
  /* the study's signature gradient rule, in the scene's colours: lavender, dusky rose, antenna amber */
  h1::after { content: ''; display: block; width: 120px; height: 3px; border-radius: 3px; margin: 24px 0 20px; background: linear-gradient(90deg, #A78BFA, #D98C9C, #F2B66D); }
  .wf-lede { margin: 0; max-width: 37ch; font-size: 18px; line-height: 1.5; font-weight: 300; color: rgba(255,255,255,.86); }

  .wf-stage { position: absolute; z-index: 2; top: max(0px, calc((100% - 940px) / 2)); bottom: max(0px, calc((100% - 940px) / 2)); left: max(0px, calc((100% - 1600px) / 2)); right: max(0px, calc((100% - 1600px) / 2));
    --W: min(100vw, 1600px); --H: min(max(620px, 100svh), 940px); --ft0: 76%; --ft: var(--ft0); --rl: max(calc(var(--W) * .5), 533px); --Yr: 232px;
    --inw: 214px; --midw: 214px; --outw: 228px; --gap: clamp(96px, calc(var(--W) * .0875 - 16px), 150px); --rs: .19;
    --outR: calc(64px + var(--inw) + var(--midw) + var(--outw) + 2 * var(--gap));
    --midx: calc(64px + var(--inw) + var(--gap) + var(--midw) / 2);
    /* the last term keeps her arm in frame mid-swing: it reaches 7.8% of her width past her box */
    --salw: min(calc((var(--H) - var(--Yr) - 12px) * .667), 420px, calc((var(--W) - 24px - var(--outR)) / .86), calc((var(--W) - 6px - var(--outR) - var(--saldx, 0px)) / .938)); }
  @media (min-width: 1440px) { .wf-stage { --rs: .21; } }
  @media (min-width: 1700px) and (min-height: 1000px) { .wf-stage { --hoR: 4px; } }
  .wf-wires { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; opacity: 0; transition: opacity .9s var(--ease); }
  .wf-ready .wf-wires { opacity: 1; }
  .wf-link { fill: none; stroke: rgba(196,181,253,.28); stroke-width: 1; stroke-dasharray: 2 6; stroke-linecap: round; transition: stroke .7s var(--ease); }
  .wf-link.wf-on { stroke: rgba(196,181,253,.6); }
  .wf-wire { fill: none; stroke: rgba(255,255,255,.45); stroke-width: 1.2; stroke-dasharray: 1 7; stroke-linecap: round; }
  .wf-drop { stroke: rgba(242,182,109,.6); stroke-width: 1.2; stroke-dasharray: .5 6; stroke-linecap: round; }
    .wf-anchor { fill: rgba(196,181,253,.55); }
  .wf-trunk { stroke: rgba(196,181,253,.34); }
  .wf-spine { stroke: rgba(196,181,253,.6); stroke-width: 1.2; }
  .wf-spine-dot { fill: var(--lav); }

  .wf-roster { position: absolute; bottom: calc(100% - var(--Yr)); right: 40px; left: var(--rl); display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px 8px; pointer-events: auto; z-index: 2; }
  .wf-chip { position: relative; white-space: nowrap; font-size: 12.5px; letter-spacing: .01em; color: rgba(255,255,255,.9);
    padding: 6px 13px; border-radius: 999px; background: #1E2550; box-shadow: inset 0 0 0 1px rgba(196,181,253,.34); }



  /* the flow sits on the 64px text gutter, with fixed gaps */
  .wf-flow { position: absolute; z-index: 3; left: 64px; top: var(--ft); display: flex; align-items: center; gap: var(--gap); }
  .wf-node { position: relative; display: flex; flex-direction: column; gap: 4px; padding: 12px 18px; border-radius: 14px; text-align: left; cursor: default;
    background: #182044; box-shadow: inset 0 0 0 1px rgba(196,181,253,.3), 0 24px 46px -26px rgba(0,0,0,.6); backdrop-filter: blur(4px);
    transition: transform .7s var(--ease), box-shadow .7s var(--ease), background-color .7s var(--ease); outline: none; }
  .wf-node.wf-human { box-shadow: 0 0 0 0 transparent, 0 24px 46px -26px rgba(0,0,0,.6); border: 1.2px dashed rgba(196,181,253,.6); }
  .wf-node.wf-agent { border-left: 3px solid #A78BFA; }
  .wf-node.wf-lit { transform: translateY(-3px); background: #262760; }
  .wf-node.wf-human.wf-lit { border-color: var(--lav); }
  .wf-node.wf-agent.wf-lit { box-shadow: inset 0 0 0 1px rgba(196,181,253,.6), 0 0 0 6px rgba(167,139,250,.12), 0 24px 46px -26px rgba(0,0,0,.6); }
  /* keyboard focus: a ring, distinct from the tour's lit state */
  .wf-node:focus-visible { outline: 2px solid var(--lav); outline-offset: 3px; }
  .wf-node { cursor: pointer; }
  .wf-n-in { width: var(--inw); } .wf-n-mid { width: var(--midw); } .wf-n-out { width: var(--outw); }
  .wf-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
  .wf-nk { display: flex; align-items: center; gap: 7px; font-size: 10.5px; letter-spacing: .16em; text-transform: uppercase; color: var(--lav); }
  .wf-ndot { width: 6px; height: 6px; border-radius: 50%; background: var(--lav); flex: none; }
  .wf-cluster { display: inline-flex; gap: 2px; } .wf-cluster i { width: 4px; height: 4px; border-radius: 50%; background: var(--lav); display: block; }
  .wf-nn { font-size: 17px; color: #fff; font-weight: 400; }
  .wf-nn em { font-style: italic; background: linear-gradient(135deg, #C4B5FD, #E7B3BE, #F2B66D); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }

  /* the robots, on the diagram itself (sizes from the painted sheet x --rs) */
  .wf-bot { position: absolute; z-index: 4; display: block; height: auto; pointer-events: none; max-width: none; }
  .wf-climb, .wf-climb-pole { left: calc(var(--rl) - 22px - 67px * var(--rs)); bottom: calc(100% - var(--ft) + 451px * var(--rs) + 40px); width: calc(332px * var(--rs)); }
  .wf-climb { clip-path: inset(calc(50px * var(--rs)) 0 0 0); }
  .wf-climb-pole { position: absolute; z-index: 3; display: block; height: auto; max-width: none; pointer-events: none; }
  /* sits on the pill's top edge; its legs hang behind the pill */
  /* the sprite's seat line (the top of its painted plank, row 353 of 461) is put exactly on the
     card's outer top edge (100% of the padding box + the 1px border) and everything below it
     (plank, legs) is clipped away */
  .wf-ledge { left: 22px; bottom: calc(100% + 1px - 108px * var(--rs)); width: calc(368px * var(--rs)); clip-path: inset(0 0 calc(108px * var(--rs)) 0); }
  .wf-ledge:hover, .wf-ledge:active { translate: none; }
  /* the review card must not form its own stacking context, so the reader's legs sit behind it */
  .wf-n-out { backdrop-filter: none; } .wf-n-out.wf-lit { transform: none; }
  .wf-confer { right: 6px; bottom: calc(100% - 1px); width: calc(483px * var(--rs)); }
  .wf-walk1 { right: calc(100% + (var(--gap) - 280px * var(--rs)) / 2); bottom: 50%; width: calc(280px * var(--rs)); transition: transform 1.8s cubic-bezier(.45,0,.2,1); }
  .wf-climb-phone { display: none; }
  .wf-walk1, .wf-handoff { scale: -1 1; }
  /* their antennae light the scene: a faint amber glow behind each cluster */
  .wf-bglow { position: absolute; z-index: 1; border-radius: 50%; pointer-events: none; background: radial-gradient(closest-side, rgba(242,182,109,.15), rgba(242,182,109,.05) 55%, rgba(242,182,109,0)); }
  .wf-bglow-mid { left: calc(64px + var(--inw) + var(--gap) + var(--midw) - 6px - 241px * var(--rs) - 100px); top: calc(var(--ft) - 150px); width: 200px; height: 190px; }
  .wf-bglow-team { right: 0; top: calc(var(--Yr) - 140px); width: 260px; height: 200px; }
  .wf-sal { position: absolute; z-index: 2; left: calc(var(--outR) - var(--salw) * .14 + var(--saldx, 0px)); bottom: calc(-1 * max(0px, (100svh - 940px) / 2)); width: var(--salw); transform: scaleX(-1); pointer-events: none; }
  /* her silhouette keeps the paintings' 1024x1536 box; her arm may swing a little past it */
  .wf-sal svg { display: block; width: 100%; height: auto; overflow: visible; }
  /* deep navy, warming to a hint of plum toward the lit side (the gradient is in the SVG) */
  .wf-pose { fill: url(#wf-silfill); }
  /* her outline has curls with background inside them */
  .wf-pose-body { fill-rule: evenodd; }
  /* the finished pose is the default (no JS, reduced motion, short screens) */
  .wf-pose-live { display: none; }
  /* the carrier: its resting spot beside her, card raised (this is also the no-JS / reduced end state) */
  .wf-handoff { right: var(--hoR, 22px); bottom: calc(100% - 2px); width: calc(280px * var(--rs) * 1.05); z-index: 4; }
  /* her rim light, warmed by the robots' antennae once the card is in (on by default) */
  /* her rim brightens for a moment as the approval lands (--pop rises above its resting .3) */
  .wf-sal { filter: drop-shadow(0 0 26px rgba(242,182,109,calc(.42 * var(--rim, 1)))) drop-shadow(0 0 34px rgba(242,182,109,calc(.75 * (var(--pop, .3) - .3)))); }
  /* the review card warms when the last card is posted (on by default) */
  /* the approval: stamped on the review card's top edge (the finished scene shows it), with a
     ring and sparks that burst from it once and are gone at rest */
  .wf-approve { position: absolute; z-index: 5; left: 16px; top: -19px; font-family: var(--mono); font-weight: 700; font-size: 13.5px; letter-spacing: .03em; line-height: 1; white-space: nowrap; padding: 8px 15px; border-radius: 999px; background: #F2B66D; color: #141A33; box-shadow: 0 0 0 3px rgba(242,182,109,.22), 0 0 24px rgba(242,182,109,.5); transform: rotate(-3deg); pointer-events: none; }
  .wf-burst { position: absolute; z-index: 4; left: 72px; top: -4px; width: 0; height: 0; pointer-events: none; }
  .wf-burst b { position: absolute; left: -40px; top: -40px; width: 80px; height: 80px; border-radius: 50%; border: 3px solid rgba(242,182,109,.95); box-shadow: 0 0 18px rgba(242,182,109,.5); opacity: 0; }
  .wf-burst i { position: absolute; left: -6px; top: -6px; width: 12px; height: 12px; border-radius: 3px; transform: scale(0); box-shadow: 0 0 10px currentColor; }
  .wf-burst .wf-s0 { background: #F2B66D; color: rgba(242,182,109,.7); } .wf-burst .wf-s1 { background: #C4B5FD; color: rgba(196,181,253,.7); border-radius: 50%; } .wf-burst .wf-s2 { background: #E7B3BE; color: rgba(231,179,190,.7); width: 14px; height: 6px; }
  .wf-n-out { box-shadow: 0 0 0 1px rgba(242,182,109,calc(.55 * var(--glow, 1))), 0 0 40px rgba(242,182,109,calc(.36 * var(--glow, 1))), 0 0 calc(90px * var(--pop, .3)) calc(8px * var(--pop, .3)) rgba(242,182,109,calc(.5 * var(--pop, .3))), 0 24px 46px -26px rgba(0,0,0,.6) !important; border-color: color-mix(in srgb, rgba(242,182,109,.85) calc(var(--glow, 1) * 100%), rgba(196,181,253,.6)) !important; }
  /* a wordless cue while her hand is in her hair */
  .wf-q { position: absolute; z-index: 3; left: calc(var(--outR) - var(--salw) * .14 + var(--saldx, 0px) + var(--salw) * .2); bottom: calc(-1 * max(0px, (100svh - 940px) / 2) + var(--salw) * 1.5 * .9); font-size: calc(var(--salw) * .14); line-height: 1; color: rgba(242,182,109,.85); font-style: italic; pointer-events: none; opacity: 0; }
  /* the chosen role: its pill lights and its wire pulses amber into the flow */
  .wf-chip { font-family: inherit; font-weight: inherit; line-height: inherit; cursor: pointer; border: 0; transition: background-color .5s var(--ease), box-shadow .5s var(--ease), color .5s; }
  .wf-chip:hover { box-shadow: inset 0 0 0 1px rgba(196,181,253,.7); }
  .wf-chip-on { background: #2B2C6A; box-shadow: inset 0 0 0 1px rgba(242,182,109,.8), 0 0 18px rgba(242,182,109,.22); color: #fff; }
  .wf-chip:focus-visible { outline: 2px solid var(--lav); outline-offset: 2px; }
  .wf-pulse { fill: none; stroke: rgba(242,182,109,.85); stroke-width: 1.6; stroke-dasharray: 3 9; stroke-linecap: round; animation: wf-pulse 1.4s ease-out both; }
  .wf-pulse-late { animation-delay: .35s; }
  @keyframes wf-pulse { 0% { stroke-dashoffset: 48; opacity: 0; } 20% { opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0; } }
  /* robots answer a hover with a small lift and a brighter antenna */
  .wf-bot { pointer-events: auto; }
  .wf-bot:hover, .wf-bot:active { translate: 0 -3px; filter: drop-shadow(0 0 7px rgba(242,182,109,.55)) brightness(1.06); }
  .wf-bot { transition: translate .35s ease, filter .35s ease; }

  /* until the script has placed the diagram (after the fonts), the flow and its robots wait,
     so they never visibly shift into place; without scripting they show at once */
  :global(html.wf-js) .wf-hero:not(.wf-ready) .wf-flow, :global(html.wf-js) .wf-hero:not(.wf-ready) .wf-climb, :global(html.wf-js) .wf-hero:not(.wf-ready) .wf-climb-pole, :global(html.wf-js) .wf-hero:not(.wf-ready) .wf-caption, :global(html.wf-js) .wf-hero:not(.wf-ready) .wf-bglow { opacity: 0; }
  .wf-flow, .wf-climb, .wf-climb-pole, .wf-caption { transition: opacity .5s ease; }
  .wf-ran:not(.wf-used) .wf-n-in { box-shadow: 0 0 0 1px rgba(242,182,109,.5), 0 0 22px rgba(242,182,109,.16), 0 24px 46px -26px rgba(0,0,0,.6); }
  /* the cursor drifts the grid and the glow */
  .wf-dots { translate: calc(var(--px, 0) * -10px) calc(var(--py, 0) * -6px); transition: translate 1.2s var(--ease); }
  .wf-glow { translate: calc(var(--px, 0) * 14px) calc(var(--py, 0) * 9px); transition: translate 1.4s var(--ease); }
  /* the scrubbed story's first frame (only when scripting runs and motion is welcome);
     GSAP takes over from exactly these values. Otherwise the CSS default is the finished scene. */
  @media (prefers-reduced-motion: no-preference) {
    :global(html.wf-js) .wf-hero { --glow: 0; --rim: 0; --pop: 0; }
    :global(html.wf-js) .wf-walk1 { transform: translateX(calc(-1 * (var(--gap) / 2 + 12px))); }
    /* the flow waits until the story is built, so the carrier is first seen at the start of its
       route (never at its resting spot first); it shows with the rest of the flow, then never fades */
    :global(html.wf-js) .wf-hero:not(.wf-built) .wf-flow { opacity: 0; }
    :global(html.wf-js) .wf-pose-end { display: none; }
    :global(html.wf-js) .wf-pose-live { display: inline; }
    :global(html.wf-js) .wf-q { opacity: 1; }
    :global(html.wf-js) .wf-approve { opacity: 0; }
    :global(html.wf-js) .wf-bglow-mid { opacity: .35; }
    /* the opening holds for an extra stretch of scroll while the story plays */
    :global(html.wf-js) .wf-scrub-tail { height: 150svh; }
    :global(html.wf-js) .wf-hero { position: sticky; top: 0; }
  }
  @media (prefers-reduced-motion: no-preference) and (max-width: 719px) {
    :global(html.wf-js) .wf-scrub-tail { height: 90svh; }
    :global(html.wf-js) .wf-hero { top: min(0px, calc(100svh - var(--hh, 100svh))); }
  }
  @media (prefers-reduced-motion: no-preference) and (max-height: 619px) {
    :global(html.wf-js) .wf-scrub-tail { height: 0; }
    :global(html.wf-js) .wf-hero { position: relative; }
    :global(html.wf-js) .wf-hero { --glow: 1; --rim: 1; --pop: .3; }
    :global(html.wf-js) .wf-walk1, :global(html.wf-js) .wf-handoff { transform: none; }
    :global(html.wf-js) .wf-q { opacity: 0; }
    :global(html.wf-js) .wf-approve { opacity: 1; }
    :global(html.wf-js) .wf-pose-end { display: inline; }
    :global(html.wf-js) .wf-pose-live { display: none; }
    :global(html.wf-js) .wf-handoff, :global(html.wf-js) .wf-bglow-mid { opacity: 1; }
  }

  .wf-caption { position: absolute; left: 64px; top: calc(var(--ft) + 80px); width: min(300px, calc(var(--midx) - 94px)); margin: 0; font-size: 14px; line-height: 1.45; font-weight: 300; font-style: italic; color: rgba(255,255,255,.72); pointer-events: none; }
  .wf-caption span { display: block; animation: wf-in .9s var(--ease); }
  @keyframes wf-in { from { opacity: 0; translate: 0 6px; } to { opacity: 1; translate: 0 0; } }

  .wf-down { position: absolute; z-index: 4; left: var(--midx); bottom: 18px; transform: translate(-50%, 0); width: 38px; height: 38px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(196,181,253,.5); display: grid; place-items: center; color: #fff; font-size: 16px; text-decoration: none; transition: background-color .7s var(--ease); }
  .wf-down:hover { background: rgba(255,255,255,.1); }
  /* short desktop windows: the cards sit low, so the cue drops closer to the foot */
  @media (min-width: 720px) and (max-height: 760px) { .wf-down { bottom: 8px; } }
  /* short wide screens: the opening is its 620px minimum, so the cue would sit on the middle
     card's label; the page simply scrolls on from the finished scene there */
  /* (the cue now stays: short screens tighten the layout instead, see the height clamps below) */
  @media (prefers-reduced-motion: no-preference) {
    :global(html.wf-js) .wf-down { animation: wf-cue 2.4s ease-in-out infinite; }
    :global(html.wf-js) .wf-hero.wf-moved .wf-down { animation: none; }
  }
  @keyframes wf-cue { 0%, 100% { box-shadow: inset 0 0 0 1px rgba(196,181,253,.45), 0 0 0 0 rgba(196,181,253,0); } 50% { box-shadow: inset 0 0 0 1px rgba(196,181,253,.9), 0 0 0 6px rgba(196,181,253,.12); } }




  /* narrower desktops: compact cards (media queries, so the server-rendered page is right before any script runs) */
  @media (min-width: 720px) and (max-width: 1099px) {
    .wf-chip { font-size: 12px; padding: 5px 11px; }
    .wf-roster { gap: 8px 6px; }
    .wf-stage { --gap: 70px; --inw: 152px; --midw: 176px; --outw: 206px; --Yr: 300px; --rs: .13; --saldx: 14px; }
    .wf-node { padding: 11px 15px; }
    .wf-nn { font-size: 15.5px; }
  }
  @media (max-width: 719px) {
    .wf-hero { height: auto; min-height: 100svh; padding-bottom: 10px; display: flex; flex-direction: column; }
    .wf-text { padding: 80px 20px 0; }
    .wf-k { margin-bottom: 14px; font-size: 10px; }
    h1::after { margin: 14px 0 14px; }
    h1 { font-size: clamp(42px, 11vw, 56px); }
    .wf-lede { font-size: 16px; line-height: 1.4; }
    .wf-k { letter-spacing: .2em; }
    .wf-corner { display: none; }
    .wf-stage { position: relative; inset: auto; margin-top: 18px; padding: 0 20px; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; flex: 1 0 auto; }
    .wf-roster { position: static; display: flex; flex-wrap: wrap; justify-content: flex-start; gap: 5px; }
    .wf-chip { position: relative; transform: none; font-size: 11.5px; padding: 3px 9px; animation: none; }
    .wf-flow { display: contents; }
    .wf-roster { order: 1; }
    .wf-node { order: 2; margin-top: 8px; }
    .wf-node:first-child { margin-top: 14px; }
    .wf-caption { display: none; order: 4; }
    /* phones: only a tap opens it (a hover would push the opening while it scrubs) */
    .wf-caption.wf-cappick { display: block; }
    .wf-down { order: 5; margin-top: 10px; }
    .wf-flow::before { display: none; content: ''; position: absolute; left: calc(min(100% - 44px, 280px) / 2); top: 10px; bottom: 10px; border-left: 1.2px dashed rgba(255,255,255,.4); }
    .wf-stage { --cw: min(176px, calc(100% - 178px)); --psal: min(168px, 44vw); }
    .wf-node, .wf-n-in, .wf-n-mid, .wf-n-out { width: var(--cw); padding: 8px 12px; gap: 1px; }
    .wf-stage { --rs: .13; padding-bottom: 46px; }
    .wf-climb, .wf-climb-pole, .wf-ledge, .wf-confer, .wf-walk1, .wf-bglow-mid { display: none; }
    .wf-climb-phone { display: block; left: calc(100% + 22px - 67px * var(--rs)); bottom: calc(100% + 4px); width: calc(332px * var(--rs)); }
    .wf-bglow-team { display: none; }
    /* same left edge as before; narrower and further in, so the swinging arm stays on screen */
    .wf-sal { left: auto; right: 4px; bottom: -10px; width: var(--psal); }
    /* at this size her rim is drawn wider in her own units, so it stays a few pixels soft */
    .wf-pose { filter: url(#wf-sil-sm); }
    .wf-q { left: auto; right: calc(4px + var(--psal) * .42); bottom: calc(var(--psal) * 1.5 * .9); font-size: 26px; }
    /* phones: the stamp sits on the review card's top edge, at the right */
    .wf-approve { left: auto; right: 10px; top: -14px; font-size: 10.5px; padding: 6px 10px; }
    .wf-burst { left: auto; right: 50px; top: -2px; }
    .wf-handoff { left: calc(100% + 6px); right: auto; bottom: 0; }
    .wf-nn { font-size: 15px; }
    .wf-nk { font-size: 9.5px; }
    .wf-caption { position: static; width: 100%; max-width: 330px; text-align: left; margin: 12px 0 0; font-size: 13px; }
    .wf-down { position: relative; left: auto; bottom: auto; transform: none; margin-left: calc(var(--cw) / 2 - 19px); }
  }
  @media (max-width: 380px) { .wf-handoff { width: calc(280px * var(--rs) * .82); } }
  /* short phones (e.g. 375x667): tighter type; the ↓ still falls below the fold there */
  @media (max-width: 719px) and (max-height: 739px) {
    .wf-hero { padding-bottom: 10px; }
    .wf-text { padding-top: 76px; }
    h1 { font-size: 38px; }
    h1::after { margin: 10px 0 10px; }
    .wf-k { margin-bottom: 10px; }
    .wf-lede { font-size: 15px; }
    .wf-stage { margin-top: 10px; }
    .wf-roster { gap: 4px; }
    .wf-chip { font-size: 11.5px; padding: 2px 8px; }
    .wf-flow { margin-top: 12px; gap: 7px; }
    .wf-node { padding: 6px 12px; }
    .wf-nn { font-size: 14px; }
    .wf-down { margin-top: 10px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .wf-caption span, .wf-down { animation: none !important; }
    .wf-bot, .wf-sal, .wf-n-out, .wf-dots, .wf-glow { transition: none !important; }
    .wf-pulse, .wf-n-in { animation: none !important; }
    .wf-q { display: none; }
    .wf-node, .wf-wires, .wf-link { transition: none; }
  }
</style>

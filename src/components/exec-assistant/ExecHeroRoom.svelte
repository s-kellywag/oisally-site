<script>
  import { onMount, tick } from 'svelte';

  let { seat, titleMain, titleEm, dek, layers, scrollTo, scrollLabel, boardLabel, scene } = $props();

  const INK = ['#845E00', '#4A6542', '#782810', '#2F6390', '#155C4F'];
  const NOTE = ['#F6E08F', '#C9DDB8', '#F2B79C', '#B9D3EC', '#A9D3C4']; // painted-note stand-in colours
  const IW = 1536, IH = 1024;

  // ---- the scene, in plate pixels ----
  const SAL = { x: 480, y: 240, w: 436, h: 620 }; // her desk in the left-centre foreground, turned to the easel
  // the easel's inner board on the plate, measured: TL, TR, BR, BL. The notes,
  // their writing and the slip live in a flat BW×BH "board space" that a
  // matrix3d fitted to these corners lays onto the painted board.
  const BOARD = [[1005, 158], [1440, 92], [1405, 652], [962, 608]];
  const BW = 440, BH = 500;
  // each painted sprite's own rotation (degrees, mean of its top and bottom
  // edges) and the centre/side of its painted square, as fractions of the
  // sprite box — measured from note-1…5.png
  const SPRITE = [
    { a: -8.09, cx: 0.496, cy: 0.492, side: 0.862 },
    { a: 8.31, cx: 0.5, cy: 0.498, side: 0.871 },
    { a: 5.93, cx: 0.507, cy: 0.496, side: 0.863 },
    { a: -6.75, cx: 0.494, cy: 0.486, side: 0.882 },
    { a: 7.37, cx: 0.504, cy: 0.499, side: 0.901 },
  ];
  const BOTS = [
    { x: 1352, feet: 668, h: 118 },
    { x: 962, feet: 812, h: 124 },
    { x: 1066, feet: 772, h: 120 },
    { x: 1262, feet: 728, h: 96 },
    { x: 1186, feet: 830, h: 158 },
  ];
  const BEND = [-70, 50, -40, 60, -90]; // each note's path bows its own way
  // robots 1, 2, 3 and 5 are painted already holding a note, so theirs emerges
  // from that hand; only robot 4 (waving) visibly carries its layer's note
  const EMPTY_HANDED = [false, false, false, true, false];
  // slots in board space (3 + 2), the note size, and the slip
  const SLOT_D = [[4, 30], [150, 24], [296, 18], [76, 180], [222, 174]];
  const NOTE_D = 140;
  const SLOT_P = [[6, 24], [148, 20], [290, 16], [74, 188], [216, 184]]; // phone: bigger notes (≥44px)
  const NOTE_P = 146;
  const SLIP = [62, 338, 318];
  const PHONE_CROP = [460, 60, 1490, 860];

  let heroEl;
  let vw = $state(1280), rw = $state(1280), rh = $state(659), ready = $state(false);
  const phone = $derived(vw < 720);

  // ---- picking ----
  let sel = $state(null), focusK = $state(0);
  const btnEls = [];
  const cap = $derived.by(() => { const k = sel ?? 0; return { k, tag: layers[k].tag, body: `${layers[k].name}: ${layers[k].desc}` }; });
  function pick(k) { settle(); sel = k; }
  // hover picks and moves the roving focus with it, so focus and pick never disagree
  function hoverPick(k) { pick(k); focusK = k; if (btnEls.includes(document.activeElement)) btnEls[k]?.focus({ preventScroll: true }); }
  async function onKey(e) {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d == null && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    focusK = e.key === 'Home' ? 0 : e.key === 'End' ? 4 : (focusK + d + 5) % 5;
    sel = focusK; await tick(); btnEls[focusK]?.focus();
  }

  // ---- arrival: each robot sticks its note on, once ----
  let stage = $state([2, 2, 2, 2, 2]), timers = [], done = false; // 0 held · 1 on its way · 2 stuck on the board
  const STEP = 950;
  function settle() { timers.forEach(clearTimeout); timers = []; stage = [2, 2, 2, 2, 2]; done = true; }

  // ---- parallax (fine pointers, motion allowed) ----
  let px = $state(0), py = $state(0), parallax = false;
  function onMove(e) {
    if (!parallax) return;
    const r = heroEl.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width - 0.5; py = (e.clientY - r.top) / r.height - 0.5;
  }
  const plane = (d) => `transform:translate3d(${(-px * d).toFixed(2)}px,${(-py * d * 0.6).toFixed(2)}px,0)`;

  onMount(() => {
    const ro = new ResizeObserver(() => { vw = heroEl.clientWidth; tick().then(() => (ready = true)); });
    ro.observe(heroEl);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const upd = () => { parallax = fine.matches && !mq.matches; if (!parallax) { px = 0; py = 0; } if (mq.matches) settle(); };
    upd(); mq.addEventListener('change', upd); fine.addEventListener('change', upd);
    if (!mq.matches) stage = [0, 0, 0, 0, 0];
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !done && !mq.matches) {
        done = true;
        const order = [1, 2, 3, 0, 4];
        order.forEach((k, i) => {
          timers.push(setTimeout(() => { stage[k] = 1; }, 700 + i * STEP));
          timers.push(setTimeout(() => { stage[k] = 2; }, 700 + i * STEP + 620));
        });
      } else if (!en.isIntersecting && stage.some((v) => v < 2)) settle();
    }, { threshold: 0.35 });
    io.observe(heroEl);
    return () => { ro.disconnect(); io.disconnect(); mq.removeEventListener('change', upd); fine.removeEventListener('change', upd); settle(); };
  });

  // ---- fitting the plate to the screen ----
  const V = $derived.by(() => {
    if (phone) {
      const [x0, y0, x1, y1] = PHONE_CROP, w = rw, s = w / (x1 - x0);
      return { s, ox: -x0 * s, oy: -y0 * s, w, h: (y1 - y0) * s };
    }
    const bw = rw, bh = rh, s = Math.max(bw / IW, bh / IH);
    const ox = bw - IW * s; // right-aligned: the room's window side gives way first
    const oy = Math.max(bh - IH * s, Math.min(0, -40 * s));
    return { s, ox, oy, w: bw, h: bh };
  });
  const P = (x, y) => ({ x: V.ox + x * V.s, y: V.oy + y * V.s });
  const salX = $derived(!phone && vw < 1100 ? SAL.x + 110 : SAL.x);

  // unit square → board quad (Heckbert), its inverse, and the CSS matrix3d
  function sq2quad([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
    return [[x1 - x0 + g * x1, x3 - x0 + h * x3, x0], [y1 - y0 + g * y1, y3 - y0 + h * y3, y0], [g, h, 1]];
  }
  const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  function inv(m) {
    const [[a, b, c], [d, e, f], [g, h, i]] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    return [[A, -(b * i - c * h), b * f - c * e], [B, a * i - c * g, -(a * f - c * d)], [C, -(a * h - b * g), a * e - b * d]].map((r) => r.map((v) => v / det));
  }
  const H = sq2quad(BOARD); // board unit square → plate
  const HI = inv(H);
  const boardCss = $derived.by(() => {
    const N = mul(mul([[V.s, 0, V.ox], [0, V.s, V.oy], [0, 0, 1]], H), [[1 / BW, 0, 0], [0, 1 / BH, 0], [0, 0, 1]]);
    return `matrix3d(${[N[0][0], N[1][0], 0, N[2][0], N[0][1], N[1][1], 0, N[2][1], 0, 0, 1, 0, N[0][2], N[1][2], 0, N[2][2]].map((v) => +v.toFixed(8)).join(',')})`;
  });
  // a plate point expressed in board space (for notes still in a robot's hands)
  const toBoard = ([x, y]) => { const w = HI[2][0] * x + HI[2][1] * y + HI[2][2]; return [((HI[0][0] * x + HI[0][1] * y + HI[0][2]) / w) * BW, ((HI[1][0] * x + HI[1][1] * y + HI[1][2]) / w) * BH]; };
  const SLOT = $derived(phone ? SLOT_P : SLOT_D), NSZ = $derived(phone ? NOTE_P : NOTE_D);
  const robotBox = (k) => { const r = scene.robots[k], { x, feet, h } = BOTS[k], w = h * r.ratio; return { x: x - w / 2, y: feet - h, w, h }; };
  // a note in its robot's hands, before it's stuck on
  const heldAt = (k) => { const b = robotBox(k); const [u, v] = toBoard([b.x + b.w * 0.5, b.y + b.h * 0.15]); return [u - NSZ * 0.31, v - NSZ * 0.31]; };
  const noteAt = (k) => {
    if (stage[k] === 2) return SLOT[k];
    const h = heldAt(k);
    if (stage[k] === 0) return h;
    const t = SLOT[k]; return [(h[0] + t[0]) / 2 + BEND[k], Math.min(h[1], t[1]) - 50 + Math.abs(BEND[k]) * 0.4];
  };
  const tilt = [-2.5, 1.5, -1, 2, -1.8];

</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="hero" class:phone class:ready bind:this={heroEl} onpointermove={onMove} onfocusin={settle}>
  <svg class="defs" width="0" height="0" aria-hidden="true" focusable="false">
    <filter id="rm-wc" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="4" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" result="d" />
      <feMorphology in="d" operator="erode" radius="1.4" result="core" />
      <feComposite in="d" in2="core" operator="out" result="rim" />
      <feColorMatrix in="rim" type="matrix" values=".8 0 0 0 0  0 .8 0 0 0  0 0 .8 0 0  0 0 0 .5 0" result="rimd" />
      <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="9" result="g" />
      <feComposite in="d" in2="g" operator="arithmetic" k1=".12" k2=".92" k3="0" k4="0" result="grain" />
      <feMerge><feMergeNode in="grain" /><feMergeNode in="rimd" /></feMerge>
    </filter>
  </svg>

  <header class="hdr">
    <a href="/">Sally Kellaway</a>
    <a href="/work" class="back">← Work</a>
  </header>

  {#snippet titleBlock()}
    <div class="k"><span class="hl"></span><span class="kt">{seat}</span></div>
    <h1>{titleMain} <em>{titleEm}</em></h1>
    <p class="lede">{dek}</p>
  {/snippet}

  <!-- the title first in the page order; set on the room's wall on desktop -->
  <div class="text">{@render titleBlock()}</div>

  <div class="room" bind:clientWidth={rw} bind:clientHeight={rh}>
    <!-- plane 1: the room plate -->
    <div class="plane" style={plane(4)}>
      <img class="plate" src={scene.plate.src} srcset={scene.plate.srcset} sizes="(max-width: 719px) calc((100vw - 32px) * 1.4913), max(100vw, calc((min(100vh, 1080px) - 61px) * 1.5))" alt="" aria-hidden="true" loading="eager" fetchpriority="high" decoding="async"
        style="left:{V.ox}px;top:{V.oy}px;width:{IW * V.s}px;height:{IH * V.s}px" />
      <!-- the board: the notes (the buttons), their writing and the pinned slip,
           laid onto the painted easel's plane -->
      <div class="board" style="width:{BW}px;height:{BH}px;transform:{boardCss};--u:{(1 / V.s).toFixed(4)}">
        <div class="notes" role="group" aria-label={boardLabel} onkeydown={onKey}>
          {#each layers as l, k}
            {@const at = noteAt(k)}
            {@const sp = SPRITE[k]}
            <button type="button" class="note" class:on={sel === k} class:held={stage[k] < 2} class:emerge={stage[k] === 0 && !EMPTY_HANDED[k]} class:painted={!!scene.notes?.[k]} bind:this={btnEls[k]} tabindex={focusK === k ? 0 : -1}
              aria-pressed={sel === k} aria-label={phone ? `${l.n}. ${l.tag}: ${l.name}. ${l.desc}` : `${l.n}\u00a0${l.name}. ${l.tag}. ${l.desc}`}
              style="width:{NSZ}px;height:{NSZ}px;transform:translate({at[0]}px,{at[1]}px) rotate({stage[k] === 0 ? tilt[k] * 3 : stage[k] === 1 ? -tilt[k] * 2 : 0}deg) scale({stage[k] === 0 ? 0.62 : stage[k] === 1 ? 0.85 : 1});--nc:{NOTE[k]};--c:{INK[k]};--r:{sp.a}deg"
              onfocus={() => (focusK = k)} onmouseenter={() => hoverPick(k)} onclick={() => pick(k)}>
              {#if scene.notes?.[k]}<img class="nimg" src={scene.notes[k].src} srcset={scene.notes[k].srcset} alt="" aria-hidden="true" />{:else}<span class="nwash" aria-hidden="true"></span>{/if}
              <span class="nring" aria-hidden="true" style="left:{sp.cx * 100}%;top:{sp.cy * 100}%;width:{sp.side * 100}%;height:{sp.side * 100}%"></span>
              <span class="nt" style="left:{sp.cx * 100}%;top:{sp.cy * 100}%;width:{sp.side * 93}%"><span class="nn">{l.n}</span>{#if !phone}{"\u00a0"}{l.name}{/if}</span>
            </button>
          {/each}
        </div>
        {#if !phone}
          <div class="slip" aria-hidden="true" style="left:{SLIP[0]}px;top:{SLIP[1]}px;width:{SLIP[2]}px">
            <span class="pin" style="background:{INK[cap.k]}"></span>
            {#key cap.k}<div class="slip-in"><b style="color:{INK[cap.k]}">{cap.tag}</b><span>{cap.body}</span></div>{/key}
          </div>
        {/if}
      </div>
    </div>

    <div class="plane" style={plane(8)}>
      {#if scene.sal}
        {@const a = P(salX, SAL.y)}
        <img class="layer" src={scene.sal.src} srcset={scene.sal.srcset} sizes="40vw" alt="" aria-hidden="true" loading="eager" decoding="async"
          style="left:{a.x}px;top:{a.y}px;width:{SAL.w * V.s}px;height:{SAL.h * V.s}px" />
      {/if}
    </div>

    <!-- plane 3: the robots (one on a step at the board) -->
    <div class="plane" style={plane(12)}>
      {#each scene.robots as r, k}
        {@const b = robotBox(k)}
        {@const a = P(b.x, b.y)}
        <img class="layer robot" class:reach={stage[k] === 1} src={r.src} alt="" aria-hidden="true" loading="eager" decoding="async"
          style="left:{a.x}px;top:{a.y}px;width:{b.w * V.s}px;height:{b.h * V.s}px" />
      {/each}
    </div>

    <!-- plane 4: the post-its (the buttons) and the foreground plant -->
    <div class="plane front" style={plane(16)}>
      {#if scene.plant}
        {@const pl = scene.plant}
        {@const a = P(pl.x, pl.y)}
        <img class="layer plant" src={pl.src} alt="" aria-hidden="true" loading="eager" decoding="async" style="left:{a.x}px;top:{a.y}px;width:{pl.w * V.s}px;height:{pl.h * V.s}px" />
      {/if}
    </div>

  </div>

  <!-- phone: the description below the room (hidden on desktop by CSS, so SSR matches) -->
  {#if true}
    <div class="pslip" aria-hidden="true">
      <span class="pin" style="background:{INK[cap.k]}"></span>
      {#key cap.k}<div class="slip-in"><b style="color:{INK[cap.k]}">{cap.tag}</b><span>{cap.body}</span></div>{/key}
    </div>
  {/if}

  <div class="nudge">
    <span class="guide" aria-hidden="true"></span><span class="drip" aria-hidden="true"></span>
    <a class="down" href="#{scrollTo}" aria-label={scrollLabel}>↓</a>
  </div>
</div>

<style>
  .hero {
    --ink: #2B2119; --accent: #6B4226; --paper: #FAF8F3; --slow: cubic-bezier(.22, .61, .36, 1); --mono: 'Space Mono', ui-monospace, monospace;
    position: relative; overflow: hidden; color: var(--ink); background: var(--paper);
    height: max(640px, min(100svh, 1080px)); font-family: 'Fraunces', Georgia, serif;
  }
  .defs { position: absolute; }
  .hero .hdr { position: relative; z-index: 6; height: 61px; display: flex; justify-content: space-between; align-items: center; padding: 8px 26px 0; border-bottom: 1px solid rgba(43,33,25,.14); background: var(--paper); font-size: 12px; letter-spacing: .24em; text-transform: uppercase; }
  .hero .hdr a, .hero .hdr a:hover { color: var(--ink); text-decoration: none; }
  .hero .hdr .back { text-transform: none; letter-spacing: 0; font-size: 15px; }

  /* the room fills the hero below the header; hidden until the layers are laid
     out from its measured size, so nothing visible moves on hydration */
  .room { position: absolute; left: 0; right: 0; top: 61px; bottom: 0; overflow: hidden; opacity: 1; transition: opacity .6s var(--slow); }
  .hero:not(.ready) .room { visibility: hidden; opacity: 0; }
  .plane { position: absolute; inset: 0; pointer-events: none; transition: transform 1.6s var(--slow); will-change: transform; }
  .plane.front { z-index: 4; }
  .plate { position: absolute; max-width: none; display: block; }
  .layer { position: absolute; max-width: none; display: block; pointer-events: none; }

  /* the title, typeset straight on the room's wall */
  .text { position: absolute; z-index: 5; left: 64px; top: 95px; width: min(28vw, 360px); }
  @media (min-width: 720px) and (max-width: 1099px) {
    .text { width: max(200px, min(28vw, calc(100vw - 946 * max(100vw / 1536, (max(640px, min(100svh, 1080px)) - 61px) / 1024) - 86px))); }
  }
  .text .k .kt { text-wrap: balance; }
  @media (min-width: 1100px) { .text .k .kt { white-space: nowrap; } }
  /* the kicker is set a shade darker than the accent: at 11px it sits on the sunlit window */
  .hero .k { display: flex; align-items: center; gap: 14px; margin: 0 0 16px; font-size: 11px; letter-spacing: .26em; text-transform: uppercase; color: #4F2F1B; }
  .k .hl { width: 34px; height: 1px; background: var(--accent); flex: none; }
  .hero .text h1 { font-family: 'Fraunces', Georgia, serif; font-weight: 300; font-size: clamp(36px, 3.8vw, 56px); line-height: 1.04; letter-spacing: -.025em; color: var(--ink); margin: 0 0 16px; text-wrap: balance; }
  .hero .text h1 em { display: block; font-style: italic; font-weight: 300; color: var(--accent); }
  .hero .text .lede { margin: 0; font-size: 17px; line-height: 1.55; font-weight: 400; color: var(--ink); text-wrap: pretty; }

  /* robots: the one with its note going up rises a little, then settles */
  .robot { transition: transform 1.1s var(--slow); }
  .robot.reach { animation: rm-reach 1.4s var(--slow) 1 both; }
  @keyframes rm-reach { 0% { transform: none; } 45% { transform: translateY(-5%) rotate(-2deg); } 100% { transform: none; } }

  /* the post-its */
  .board { position: absolute; left: 0; top: 0; transform-origin: 0 0; z-index: 2; }
  .notes { position: absolute; inset: 0; pointer-events: none; }
  .hero .note { position: absolute; left: 0; top: 0; pointer-events: auto; border: 0; padding: 0; margin: 0; background: none; cursor: pointer; text-align: left; transform-origin: 50% 50%;
    transition: transform .95s var(--slow), filter .9s var(--slow); }
  .note .nwash, .note .nimg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .note .nwash { background: var(--nc); border-radius: 2px 3px 7px 2px; filter: url(#rm-wc); box-shadow: 0 10px 16px -12px rgba(43,33,25,.45); transition: box-shadow .9s var(--slow), translate .9s var(--slow); }
  /* the writing: on the note's own rotation, centred on its painted square, ink multiplied into the paper */
  .note .nt { position: absolute; transform: translate(-50%, -50%) rotate(var(--r)); text-align: center; font-style: italic; font-weight: 400;
    font-size: 17.5px; line-height: 1.06; hyphens: manual; color: rgba(43,33,25,.92); mix-blend-mode: multiply; text-wrap: balance; transition: translate .9s var(--slow); }
  .note .nn { font-style: normal; font-family: var(--mono); font-size: .8em; font-weight: 700; color: var(--c); }
  .note.held { filter: drop-shadow(0 6px 6px rgba(43,33,25,.18)); }
  .note.emerge { opacity: 0; }
  .hero .note { transition: transform .95s var(--slow), filter .9s var(--slow), opacity .5s var(--slow); }
  /* on the painted notes the number is walnut too: the layer inks fall under AA on their mottled washes */
  .note.painted .nn { color: var(--ink); }
  .note.painted .nimg { filter: drop-shadow(0 8px 10px rgba(43,33,25,.22)); transition: translate .9s var(--slow), filter .9s var(--slow); }
  /* picked or hovered: the note lifts off the board in its own plane, its shadow following the painted (tilted) edge */
  .note.painted.on .nimg, .note.painted:hover .nimg { translate: 0 -9px; scale: 1.04; filter: drop-shadow(0 22px 18px rgba(43,33,25,.38)); }
  .note.painted.on .nt, .note.painted:hover .nt, .note.on .nring, .note:hover .nring { translate: 0 -9px; }
  .note .nring { position: absolute; transform: translate(-50%, -50%) rotate(var(--r)); border-radius: 3px; pointer-events: none; transition: translate .9s var(--slow); }
  .note.on .nwash, .note:hover .nwash { translate: 0 -4px; box-shadow: 0 18px 22px -14px rgba(43,33,25,.55); }
  .note.on .nt, .note:hover .nt { translate: 0 -4px; }
  .hero a:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
  /* the focus ring is drawn in board space, so it follows the note's plane */
  .hero .note:focus-visible { outline: none; }
  .hero .note:focus-visible .nring { outline: calc(2.5px * var(--u)) solid var(--accent); outline-offset: calc(5px * var(--u)); }

  /* the pinned description slip */
  .slip { min-height: 0 !important; background: none !important; padding: 0 !important; box-shadow: none !important; filter: drop-shadow(0 6px 6px rgba(43,33,25,.18)); font-size: calc(1px * var(--u)); }
  .slip .slip-in { background: #FFFDF6; padding: 12px 14px 14px;
    clip-path: polygon(0 3%, 7% 0, 15% 2%, 24% 0, 33% 3%, 42% 0, 52% 2%, 61% 0, 70% 3%, 79% 1%, 88% 3%, 96% 0, 100% 2%, 100% 97%, 94% 100%, 86% 97%, 77% 100%, 68% 98%, 59% 100%, 50% 97%, 41% 100%, 32% 98%, 22% 100%, 13% 97%, 5% 100%, 0 98%); }
  .slip .slip-in { padding: calc(12px * var(--u)) calc(14px * var(--u)) calc(14px * var(--u)); }
  .slip .slip-in b { font-size: calc(10.5px * var(--u)); }
  .slip .slip-in span { font-size: calc(13.5px * var(--u)); }
  .slip .pin { width: calc(10px * var(--u)); height: calc(10px * var(--u)); }
  .slip .pin { z-index: 2; top: -3px; }
  .slip { transform: rotate(-.8deg); }
  .pslip { position: absolute; z-index: 3; background: #FFFDF6; padding: 14px 16px 12px; box-shadow: 0 12px 20px -14px rgba(43,33,25,.5); transform: rotate(-.6deg); }
  .slip { position: absolute; z-index: 3; }
  .slip .pin, .pslip .pin { position: absolute; left: 50%; top: -5px; width: 10px; height: 10px; margin-left: -5px; border-radius: 50%; box-shadow: 0 2px 3px rgba(43,33,25,.35); }
  .slip-in { animation: rm-slip .9s var(--slow); }
  .slip-in b { display: block; font-size: 10.5px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; margin-bottom: 4px; }
  .slip-in span { display: block; font-size: clamp(13px, 1.1vw, 15px); line-height: 1.4; color: var(--ink); }
  @keyframes rm-slip { from { opacity: 0; } to { opacity: 1; } }

  .nudge { position: absolute; z-index: 6; left: 64px; bottom: 18px; width: 38px; height: 92px; }
  .guide { position: absolute; left: 50%; top: 0; height: 50px; border-left: 1.5px dotted rgba(107,66,38,.55); }
  .drip { position: absolute; left: 50%; top: 2px; width: 9px; height: 9px; margin-left: -4px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); background: var(--accent); opacity: 0; animation: rm-fall 3.6s cubic-bezier(.55,0,.85,.4) infinite 2s; }
  @keyframes rm-fall { 0% { opacity: 0; translate: 0 0; } 12% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; translate: 0 46px; } }
  .hero .down { position: absolute; left: 0; bottom: 0; width: 38px; height: 38px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(43,33,25,.45); display: grid; place-items: center; color: var(--ink); font-size: 16px; text-decoration: none; background: #FFFDF8; }

  .pslip { display: none; }
  @media (max-width: 719px) {
    .hero { height: auto; padding-bottom: 6px; }
    .hero .text { position: relative; left: auto; top: auto; bottom: auto; transform: none; width: auto; padding: 20px 16px 0; }
    .hero .k { letter-spacing: .16em; margin-bottom: 10px; }
    .hero .text h1 { font-size: clamp(30px, 8.6vw, 38px); margin-bottom: 8px; }
    .hero .text h1 em { display: inline; }
    .hero .text .lede { font-size: 15.5px; line-height: 1.45; color: rgba(43,33,25,.88); }
    .hero .room { position: relative; top: auto; margin: 14px 16px 0; border-radius: 4px; aspect-ratio: 1030 / 800; }
    .hero .note .nn { font-size: calc(17px * var(--u)); }
    .hero .note.painted.on .nimg { translate: 0 -10px; scale: 1.12; filter: drop-shadow(0 0 1.5px var(--c)) drop-shadow(0 0 1.5px var(--c)) drop-shadow(0 18px 14px rgba(43,33,25,.45)); }
    .hero .note.painted.on .nt, .hero .note.on .nring { translate: 0 -10px; }
    .hero .pslip { display: block; position: relative; margin: 14px 18px 0; }
    .hero .nudge { position: relative; left: auto; bottom: auto; margin: 8px auto 6px; height: 56px; }
    .hero .guide { height: 18px; }
    .hero .drip { animation-name: rm-fall-p; }
  }
  @keyframes rm-fall-p { 0% { opacity: 0; translate: 0 0; } 12% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; translate: 0 14px; } }
  @media (max-width: 719px) { .hero { height: auto; } }
  /* the painting's floor fades into the paper of the details strip below, instead of ending on a straight cut; only the rug is under it */
  @media (min-width: 720px) { .hero::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 72px; z-index: 3; pointer-events: none; background: linear-gradient(to bottom, rgba(250, 248, 243, 0), var(--paper)); } }
  @media (prefers-reduced-motion: reduce) {
    .plane, .hero .note, .robot, .note .nwash, .note .nt { transition: none !important; }
    .robot.reach, .drip, .slip-in { animation: none !important; }
  }
</style>

<script>
  import { onMount } from 'svelte';
  import {
    ANCHORS, CHOKE, MC, FC, BASELINE_PRICE,
    conv, subscribers, revenue, profit, marginPerSub, elasticity,
    revenueMaxPrice, segmentResults, roasterGoNoGo, FX_BRL_PER_USD,
    roasterBuildEconomics, LOADED_ENGINEER_DAY_RATE, ROASTER_BUILD_DAYS,
    ENGINEER_GROSS_MONTHLY, CLT_LOADING, WORKING_DAYS_PER_MONTH,
  } from '@/lib/coffee-experiment/demand-model';
  import { pooledZTest, ciDiff, requiredSamplePerArm, powerAt, peekingFalsePositiveRate } from '@/lib/coffee-experiment/stats';
  import { COPY } from './copy';
  import CoffeeHero from './CoffeeHero.svelte';

  // Cafezinho, painted: the cup for the opening, four heads and the working poses
  let { art } = $props();
  const TIER_HEADS = ['curious', 'happy', 'thinking']; // Free, Brew, Roaster

  const ACCENT = '#2F8F4E';
  // AA (21 Oct 2026): the palette's greens and browns stay for curves, dots and
  // fills; wherever one is TEXT it uses its deeper ink, and white text sits on
  // a deeper green fill. Same hues, just deeper where text needs it.
  const ACCENT_TEXT = '#1F6B3A'; // 5.7:1 on cream, 6.5:1 on white
  const ACCENT_FILL = '#23733E'; // white on it 5.8:1
  const INK = { '#2F8F4E': ACCENT_TEXT, '#8C6A4E': '#7A5A3E', '#B07D4F': '#86592F', '#5E8268': '#4F7058', '#2C7A45': '#1F6E3A', '#B5502A': '#8A5240' };
  const ink = (c) => INK[String(c).toUpperCase()] ?? c;
  const FILL = { '#2F8F4E': ACCENT_FILL, '#8C6A4E': '#7A5A3E', '#B07D4F': '#86592F' };
  const fillOf = (c) => FILL[String(c).toUpperCase()] ?? c; // white text sits on these // designer's default accent (green); swappable
  const FX = FX_BRL_PER_USD;
  const PMAX = 42;

  // ---- state (Svelte 5 runes) ----
  let currency = $state('BRL');
  let price = $state(22);
  let metric = $state('profit');
  let reduced = $state(false);
  let goNoGoOpen = $state(false);
  // peeking
  let armA = $state({ n: 0, s: 0 });
  let armB = $state({ n: 0, s: 0 });
  let peekStat = $state(null);
  let peekRunning = $state(false);
  let peekEverSig = $state(false);
  let done = $state(false);
  let fpPeek = $state(null);
  let fpFixed = $state(null);
  let trialsRun = $state(0);
  let peekDay = $state(0);
  let hasRun = $state(false);
  const r1v = $derived(!hasRun ? COPY.part2.step3.rule1Empty : peekEverSig ? COPY.part2.step3.rule1Sig : peekRunning ? COPY.part2.step3.rule1Watching : COPY.part2.step3.rule1Clean);
  const r2v = $derived(!hasRun ? COPY.part2.step3.rule2Empty : !done ? COPY.part2.step3.rule2Waiting : peekStat?.sig ? COPY.part2.step3.rule2Sig : COPY.part2.step3.rule2Clean);
  let timer;

  onMount(() => {
    const mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq) {
      reduced = mq.matches;
      const onChange = (e) => (reduced = e.matches);
      mq.addEventListener?.('change', onChange);
      return () => { mq.removeEventListener?.('change', onChange); clearInterval(timer); };
    }
    return () => clearInterval(timer);
  });

  // ---- money formatting (currency-aware) ----
  const money = (v) => { const u = currency === 'USD'; const val = u ? v / FX : v; return (u ? 'US$ ' : 'R$ ') + Math.round(val).toLocaleString('en-US'); };
  const money1 = (v) => { const u = currency === 'USD'; const val = u ? v / FX : v; return (u ? 'US$' : 'R$') + val.toLocaleString('en-US', { maximumFractionDigits: 1 }); };
  const moneyK = (v) => { const u = currency === 'USD'; const val = u ? v / FX : v; const s = u ? 'US$' : 'R$'; if (Math.abs(val) >= 1000) return s + (val / 1000).toFixed(Math.abs(val) >= 10000 ? 0 : 1) + 'k'; return s + Math.round(val); };
  const moneyKBare = (v) => moneyK(v).replace(/^(US\$|R\$)/, ''); // y-axis ticks: unit lives in the axis title

  // ---- metric registry + peaks (computed from the model) ----
  const METRICS = {
    conversion: { label: COPY.explorer.tabConversion, fn: conv, color: '#8C6A4E' },
    revenue: { label: COPY.explorer.tabRevenue, fn: revenue, color: '#6F4E37' },
    profit: { label: COPY.explorer.tabProfit, fn: profit, color: ACCENT },
    pps: { label: COPY.explorer.tabPps, fn: marginPerSub, color: '#B07D4F' },
  };
  const peakOf = (fn) => { let bp = 0, bv = -Infinity; for (let p = 0; p <= PMAX; p += 0.25) { const v = fn(p); if (v > bv) { bv = v; bp = p; } } return bp; };
  const PEAKS = { conversion: 0, revenue: revenueMaxPrice(), profit: BASELINE_PRICE, pps: peakOf(marginPerSub) };

  // ---- chart geometry ----
  const PX0 = 58, PX1 = 694, PY0 = 30, PY1 = 312;
  const xc = (p) => PX0 + (Math.min(p, PMAX) / PMAX) * (PX1 - PX0);
  const maxFor = (m) => { const fn = METRICS[m].fn; let mx = 0; for (let p = 0; p <= PMAX; p += 0.25) mx = Math.max(mx, fn(p)); return mx * 1.1 || 1; };
  const yc = (v, mx) => PY1 - (Math.max(0, v) / mx) * (PY1 - PY0);
  const pathFor = (m) => { const fn = METRICS[m].fn, mx = maxFor(m); let d = ''; for (let p = 0; p <= PMAX + 1e-6; p += 0.5) d += (p === 0 ? 'M' : 'L') + xc(p).toFixed(1) + ' ' + yc(fn(p), mx).toFixed(1) + ' '; return d.trim(); };
  const areaFor = (m) => pathFor(m) + ' L' + xc(PMAX).toFixed(1) + ' ' + PY1 + ' L' + PX0 + ' ' + PY1 + ' Z';

  // ---- elasticity chart geometry ----
  const EY0 = 30, EY1 = 282, ECAP = 4;
  const e1Y = EY1 - (1 / ECAP) * (EY1 - EY0);
  const xUnit = xc(CHOKE / 2); // E = 1 at choke/2
  const elasY = (p) => EY1 - (Math.min(elasticity(p), ECAP) / ECAP) * (EY1 - EY0);
  const elasPath = (() => { let d = ''; for (let p = 0; p <= PMAX + 1e-6; p += 0.5) d += (p === 0 ? 'M' : 'L') + xc(p).toFixed(1) + ' ' + elasY(p).toFixed(1) + ' '; return d.trim(); })();

  // ---- four-metrics ruler ----
  const RX0 = 120, RX1 = 690;
  const rmap = (pr) => RX0 + (pr / PMAX) * (RX1 - RX0);
  const peakRows = [
    { label: COPY.fourMetrics.rowConversion, price: PEAKS.conversion, color: '#8C6A4E' },
    { label: COPY.fourMetrics.rowRevenue, price: PEAKS.revenue, color: '#6F4E37' },
    { label: COPY.fourMetrics.rowProfit, price: PEAKS.profit, color: ACCENT },
    { label: COPY.fourMetrics.rowPps, price: PEAKS.pps, color: '#B07D4F' },
  ];

  // ---- tiers + segments (verified model numbers; text from COPY by index) ----
  const TIERS = [
    { name: COPY.tiers.rows[0].name, price: 0, color: '#8C6A4E', who: COPY.tiers.rows[0].who, hi: false, badge: COPY.tiers.rows[0].badge },
    { name: COPY.tiers.rows[1].name, price: BASELINE_PRICE, color: ACCENT, who: COPY.tiers.rows[1].who, hi: true, badge: COPY.tiers.rows[1].badge },
    { name: COPY.tiers.rows[2].name, price: roasterGoNoGo().roasterPrice, color: '#B07D4F', who: COPY.tiers.rows[2].who, hi: false, badge: COPY.tiers.rows[2].badge },
  ];
  const SEGMENTS = [
    { name: COPY.segments.rows[0].name, desc: COPY.segments.rows[0].desc, e: 2.8, action: COPY.segments.rows[0].action, springy: true, color: '#B07D4F' },
    { name: COPY.segments.rows[1].name, desc: COPY.segments.rows[1].desc, e: 1.13, action: COPY.segments.rows[1].action, springy: false, color: '#8C6A4E' },
    { name: COPY.segments.rows[2].name, desc: COPY.segments.rows[2].desc, e: 0.6, action: COPY.segments.rows[2].action, springy: false, color: '#6F4E37' },
  ];

  // ---- elasticity readout helpers ----
  const eVal = (p) => (elasticity(p) >= ECAP ? '4.0+' : elasticity(p).toFixed(2));
  const eState = (p) => { const e = elasticity(p); return Math.abs(e - 1) < 0.04 ? 'unit elastic' : (e < 1 ? 'inelastic' : 'elastic'); };
  const eColor = (p) => (elasticity(p) < 1 ? '#8C6A4E' : ACCENT);

  // ---- peeking logic (uses the verified z-test + CI) ----
  const TARGET = Math.round(requiredSamplePerArm(0.08, 0.05)); // ~1060 per arm
  // Deterministic (seeded) peeking false-positive rate — same args as runMany(), so the
  // static recap figure always matches what the live sim displays (and is never null). ~22%.
  const FP_PEEK_STATIC = Math.round(peekingFalsePositiveRate(Math.round(TARGET / 14), 14, 0.08, 200) * 100);
  const stat = (a, b) => {
    if (a.n < 5 || b.n < 5) return { p1: 0, p2: 0, diff: 0, lo: -0.05, hi: 0.05, sig: false };
    const { p } = pooledZTest(a.s, a.n, b.s, b.n);
    const [lo, hi] = ciDiff(a.s, a.n, b.s, b.n);
    return { p1: a.s / a.n, p2: b.s / b.n, diff: b.s / b.n - a.s / a.n, lo, hi, sig: p < 0.05 };
  };
  function runLive() {
    clearInterval(timer);
    const rate = 0.08, per = Math.round(TARGET / 14); // ~14 looks ("checking daily over two weeks")
    armA = { n: 0, s: 0 }; armB = { n: 0, s: 0 }; peekStat = null; peekRunning = true; peekEverSig = false; done = false; peekDay = 0; hasRun = true;
    if (reduced) {
      const a = { n: TARGET, s: 0 }, b = { n: TARGET, s: 0 };
      for (let i = 0; i < TARGET; i++) { if (Math.random() < rate) a.s++; if (Math.random() < rate) b.s++; }
      armA = a; armB = b; peekStat = stat(a, b); peekRunning = false; done = true; peekEverSig = peekStat.sig; peekDay = 14; return;
    }
    timer = setInterval(() => {
      const a = { ...armA }, b = { ...armB };
      for (let i = 0; i < per; i++) { a.n++; if (Math.random() < rate) a.s++; b.n++; if (Math.random() < rate) b.s++; }
      const r = stat(a, b); const fin = a.n >= TARGET;
      armA = a; armB = b; peekStat = r; peekRunning = !fin; done = fin; peekDay = Math.min(14, peekDay + 1); if (r.sig) peekEverSig = true;
      if (fin) clearInterval(timer);
    }, 160);
  }
  function runMany() {
    // verified, deterministic simulation from the tested stats core
    const looks = 14, per = Math.round(TARGET / looks);
    fpPeek = Math.round(peekingFalsePositiveRate(per, looks, 0.08, 200) * 100);
    fpFixed = Math.round(peekingFalsePositiveRate(TARGET, 1, 0.08, 200) * 100);
    trialsRun = 200;
  }

  // ---- CI bar geometry (domain ±0.16 -> x[60,600], 0 at 330; wide enough for early intervals) ----
  const cx = (d) => Math.max(60, Math.min(600, 330 + (d / 0.16) * 270));

  // ---- peeking display (derived) ----
  const ciColor = $derived(peekStat && peekStat.sig ? '#C0392B' : '#8C6A4E');
  const ciLo = $derived(peekStat ? peekStat.lo : -0.02);
  const ciHi = $derived(peekStat ? peekStat.hi : 0.02);
  const ciMid = $derived(peekStat ? peekStat.diff : 0);

  // ---- power ----
  const HAVE = 150, NEED = TARGET;
  const powerRatio = Math.round(NEED / HAVE);
  const powerPct = Math.round(powerAt(HAVE, 0.08, 0.05) * 100);
  const roaster = roasterGoNoGo();
  const build = roasterBuildEconomics();
  const pro = segmentResults().find((s) => s.name === 'Café-pros');
  const roasterMargin = marginPerSub(roaster.roasterPrice);       // ≈ R$28.13 / sub-mo
  const roasterMarginPct = Math.round((roasterMargin / roaster.roasterPrice) * 100); // ≈ 92%
  const clearMultiple = Math.round(roaster.roasterPrice / MC);    // price ÷ cost ≈ 12×
  const beDays24 = Math.round(build.breakEvenDays24);             // ≈ 8 engineer-days
  const beDays12 = Math.round(build.breakEvenDays12);             // ≈ 4 engineer-days
  // lean, iterative build slices (engineer-days of effort) + their payback
  const buildSlices = [
    { label: COPY.gonogo.slices[0], days: ROASTER_BUILD_DAYS.mvp },
    { label: COPY.gonogo.slices[1], days: ROASTER_BUILD_DAYS.deepen },
    { label: COPY.gonogo.slices[2], days: ROASTER_BUILD_DAYS.full },
  ];
  const paybackYrsFor = (days) => build.paybackMonthsForDays(days) / 12;

  // ---- copy token map: token -> live, model-computed DISPLAY value ----
  // Lazy fns so currency / price / sim reactivity holds: fill() runs in-template,
  // and money()/money1()/moneyK() read the `currency` $state at call time.
  const TOK = {
    // money / pricing
    currentPrice: () => money1(ANCHORS[0].price),
    founderPrice: () => money1(ANCHORS[1].price),
    mc: () => money1(MC),
    fc: () => money(FC),
    baseline: () => money1(BASELINE_PRICE),
    brewMargin: () => money1(BASELINE_PRICE - MC),
    roasterPrice: () => money1(roaster.roasterPrice),
    margin: () => money1(roasterMargin),
    marginPct: () => roasterMarginPct,
    clearMultiple: () => clearMultiple,
    netNew: () => money(roaster.upside),
    netNewYr: () => money(roaster.upside * 12),
    netNew24: () => money(roaster.upside * 24),
    revMaxPrice: () => money1(CHOKE / 2),
    // build economics
    dayRate: () => money(build.dayRate),
    grossMo: () => money(ENGINEER_GROSS_MONTHLY),
    cltLoading: () => CLT_LOADING,
    workDays: () => WORKING_DAYS_PER_MONTH,
    beDays12: () => beDays12,
    beDays24: () => beDays24,
    mvpDays: () => ROASTER_BUILD_DAYS.mvp,
    mvpCost: () => moneyK(ROASTER_BUILD_DAYS.mvp * build.dayRate),
    mvpPayback: () => paybackYrsFor(ROASTER_BUILD_DAYS.mvp).toFixed(1),
    // segment contribution
    proBaseQty: () => Math.round(pro.baselineQty),
    proOptQty: () => Math.round(pro.qtyAtOptimum),
    // power
    powerRatio: () => powerRatio,
    powerPct: () => powerPct,
    have: () => HAVE.toLocaleString('en-US'),
    need: () => NEED.toLocaleString('en-US'),
    // live explorer readouts (depend on `price`)
    price: () => money1(price),
    elasVal: () => eVal(price),
    elasState: () => eState(price),
    // chart aria/labels (depend on `metric`)
    metricLabel: () => METRICS[metric].label,
    metricPeak: () => money1(PEAKS[metric]),
    // peeking sim (depend on sim state)
    peekDay: () => peekDay,
    trialsRun: () => trialsRun,
    fpPeek: () => fpPeek,
    fpPeekStatic: () => FP_PEEK_STATIC,
  };
  const fill = (s) => String(s).replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (k in TOK) return TOK[k]();
    // editor safety: surface a mistyped {{token}} in copy.ts during local preview
    if (import.meta.env?.DEV) console.warn('[copy.ts] unknown token:', k);
    return `{{${k}}}`;
  });

  // a figure (set in Space Mono) rather than words: digits plus currency, units and signs only
  const NUM_RE = /^[\sR$US\d.,%≈=~+−\-–/:×E()nkpa]+$/;
  const isNum = (v) => { const t = String(v).replace(/<[^>]+>/g, '').trim(); return t.length > 0 && t.length < 24 && /\d/.test(t) && NUM_RE.test(t); };

  // tab / readout / button style helpers
  const tabStyle = (active, color) => active
    ? `border:none;cursor:pointer;font-family:Fraunces,Georgia,serif;font-weight:800;font-size:13.5px;padding:8px 14px;border-radius:9px;background:${fillOf(color)};color:#fff`
    : `border:1px solid #E4D9C8;cursor:pointer;font-family:Fraunces,Georgia,serif;font-weight:700;font-size:13.5px;padding:8px 14px;border-radius:9px;background:#fff;color:#6E5A49`;
  const roStyle = (active, color) => active
    ? `background:${color}14;border:1.5px solid ${color};border-radius:9px;padding:9px 11px`
    : 'background:#FAF5EC;border:1px solid #ECE0CD;border-radius:9px;padding:9px 11px';
  const curBtn = (active) => active
    ? `border:none;cursor:pointer;font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;font-size:11px;padding:5px 11px;border-radius:999px;background:#34221A;color:#fff`
    : `border:none;cursor:pointer;font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;font-size:11px;padding:5px 11px;border-radius:999px;background:transparent;color:#5C4A3C`;

</script>

<!-- PAGE (warm sand) -->
<div class="ce-d" style="background:#F6EEE1;min-height:100vh;color:#2E1C17;font-family:Fraunces,Georgia,serif;font-size:17px;line-height:1.62">
<section style="padding:0 0 100px">
<!-- THE SHEET -->
<div style="width:100%;background:#F6EEE1;overflow:hidden">

  <!-- OPENING (CoffeeHero.svelte) -->
  <CoffeeHero
    kickerHtml={fill(COPY.record.heroKicker)}
    titleHtml={fill(COPY.hero.title).replace(/<br\s*\/?>\s*(.*)$/, '<br><em>$1</em>')}
    ledeHtml={fill(COPY.hero.lede)}
    peakValue={'R$' + BASELINE_PRICE.toLocaleString('en-US', { maximumFractionDigits: 1 })}
    peakLabel={COPY.record.receipts[0].l}
    peakPrice={BASELINE_PRICE}
    scrollTo="ce-start"
    scrollLabel={COPY.hero.ctaFind.replace(/\s*→\s*$/, '')}
    cup={art.cup}
  />

  <!-- CTAs + META CHIPS -->
  <section id="ce-start" style="max-width:1124px;margin:0 auto;padding:32px 22px 4px">
    <div style="display:flex;flex-direction:column;gap:30px">
      <!-- details strip: Category over Value (the site's default for categorical info at the top of a page) -->
      <dl class="ce-facts">
        {#each COPY.record.chips as chip}
          <div class="ce-fact"><dt>{@html fill(chip.k)}</dt><dd>{@html fill(chip.v)}</dd></div>
        {/each}
      </dl>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <a href="#part1" style="text-decoration:none;font-family:Fraunces,Georgia,serif;font-weight:700;font-size:14px;color:#fff;background:{ACCENT_FILL};border:1px solid {ACCENT_FILL};border-radius:9px;padding:11px 18px">{@html fill(COPY.hero.ctaFind)}</a>
        <a href="#part2" style="text-decoration:none;font-family:Fraunces,Georgia,serif;font-weight:700;font-size:14px;color:#6E5A49;background:#fff;border:1px solid #E4D9C8;border-radius:9px;padding:11px 18px">{@html fill(COPY.hero.ctaTrap)}</a>
      </div>
    </div>
  </section>

  <!-- PREFACE -->
  <section style="max-width:720px;margin:0 auto;padding:52px 22px 0">
    <p class="ce-kick" style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:{ACCENT_TEXT};margin:0 0 8px">{@html fill(COPY.preface.eyebrow)}</p>
    <h2 style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(24px,4vw,32px);color:#34221A;margin:0 0 12px;line-height:1.12">{@html fill(COPY.preface.heading)}</h2>
    <p style="color:#5C4A3C;font-size:17px;margin:0 0 16px">{@html fill(COPY.preface.para1)}</p>
    <p style="color:#5C4A3C;font-size:17px;margin:0 0 24px">{@html fill(COPY.preface.para2)}</p>

    <div class="ce-srm" style="margin:0 0 22px">
      <div style="background:#FAF5EC;border:1px solid #E4D9C8;border-radius:14px;padding:20px 18px">
        <div class:num={isNum(`${fill(COPY.preface.q1Label)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:13px;color:{ACCENT_TEXT};margin:0 0 8px;font-variant-numeric:tabular-nums">{@html fill(COPY.preface.q1Label)}</div>
        <p style="color:#34221A;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:18px;line-height:1.25;margin:0">{@html fill(COPY.preface.q1)}</p>
      </div>
      <div style="background:#FAF5EC;border:1px solid #E4D9C8;border-radius:14px;padding:20px 18px">
        <div class:num={isNum(`${fill(COPY.preface.q2Label)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:13px;color:{ACCENT_TEXT};margin:0 0 8px;font-variant-numeric:tabular-nums">{@html fill(COPY.preface.q2Label)}</div>
        <p style="color:#34221A;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:18px;line-height:1.25;margin:0">{@html fill(COPY.preface.q2)}</p>
      </div>
    </div>

    <p style="color:#6E5A49;font-size:14.5px;font-style:italic;margin:0">{@html fill(COPY.preface.signoff)}</p>
  </section>

  <!-- THE ONE IDEA + RECEIPTS RAIL -->
  <section style="max-width:720px;margin:0 auto;padding:56px 22px 10px">
    <div class="ce-idea">
      <div>
        <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.06em;font-size:11px;margin-bottom:8px">&gt; {@html fill(COPY.oneIdea.eyebrow)}</div>
        <h2 style="font-family:Fraunces,Georgia,serif;font-weight:350;letter-spacing:-.02em;font-size:clamp(24px,4vw,30px);line-height:1.1;margin:0 0 12px;color:#34221A">{@html fill(COPY.oneIdea.heading)}</h2>
        <p style="color:#5C4A3C;font-size:16.5px;line-height:1.7;margin:0">{@html fill(COPY.oneIdea.body)}</p>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        <img class="ce-pose" src={art.poses.reading.src} srcset={art.poses.reading.srcset} alt="" width={Math.round(120 * art.poses.reading.ratio)} height="120" loading="lazy" decoding="async" style="align-self:center;margin-bottom:6px" />
        <div style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#6E5A49;margin-bottom:2px">{@html fill(COPY.record.receiptsLabel)}</div>
        {#each COPY.record.receipts as r}
          <div style="padding:11px 13px;border-radius:10px;background:#FAF5EC;border:1px solid #ECE0CD">
            <div class:num={isNum(`${fill(r.v)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:17px;color:{ink(r.color)};font-variant-numeric:tabular-nums">{@html fill(r.v)}</div>
            <div style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-size:9.5px;color:#6E5A49;margin-top:3px;line-height:1.4">{@html fill(r.l)}</div>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <!-- THE MAP (how this case works) -->
  <section style="max-width:720px;margin:0 auto;padding:44px 22px 0">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;font-weight:350;color:{ACCENT_TEXT};letter-spacing:.1em;text-transform:uppercase;font-size:13px">{@html fill(COPY.map.eyebrow)}</div>
    <h2 style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(24px,4vw,32px);line-height:1.12;margin:8px 0 12px;color:#34221A">{@html fill(COPY.map.heading)}</h2>
    <p style="color:#5C4A3C;font-size:17px;margin:0 0 22px">{@html fill(COPY.map.intro)}</p>
    <div class="ce-map">
      {#each COPY.map.steps as m, i}
        <div class="ce-card" style="background:#fff;border:1px solid #E4D9C8;border-radius:16px;padding:18px 18px 20px;display:flex;flex-direction:column;gap:9px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <span class:num={isNum(`${i + 1}`)} style="width:30px;height:30px;border-radius:50%;background:{ACCENT_FILL};color:#fff;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:15px;display:inline-flex;align-items:center;justify-content:center;flex:none;font-variant-numeric:tabular-nums">{i + 1}</span>
            <span style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:#6E5A49;background:#F2E9DA;border-radius:999px;padding:4px 10px">{@html fill(m.tag)}</span>
          </div>
          <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:17px;color:#34221A;line-height:1.2">{@html fill(m.title)}</div>
          <div style="display:flex;flex-direction:column;gap:9px;margin-top:2px">
            {#each m.points as pt}
              <div>
                <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:{ACCENT_TEXT};margin-bottom:2px">{@html fill(pt.label)}</div>
                <div style="color:#5C4A3C;font-size:13.5px;line-height:1.5">{@html fill(pt.text)}</div>
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </section>

  <!-- ABOUT CAFEZINHO (context) -->
  <section style="max-width:720px;margin:0 auto;padding:26px 22px 0">
    <details class="ce-about" style="background:#fff;border:1px solid #E4D9C8;border-radius:14px;padding:2px 20px 0">
      <summary style="cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;padding:16px 0;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:16.5px;color:#34221A">
        <img aria-hidden="true" src={art.heads.happy.src} srcset={art.heads.happy.srcset} alt="" width="34" height={Math.round(34 * art.heads.happy.ratio)} decoding="async" style="display:block;width:34px;height:auto;flex:none" />
        {@html fill(COPY.about.summary)}
        <span class="ce-chev" aria-hidden="true" style="margin-left:auto;color:#6E5A49;font-size:14px">▾</span>
      </summary>
      <div style="padding:0 0 20px;color:#5C4A3C;font-size:15.5px;line-height:1.62">
        <img class="ce-pose" src={art.poses.pouring.src} srcset={art.poses.pouring.srcset} alt="" width={Math.round(120 * art.poses.pouring.ratio)} height="120" loading="lazy" decoding="async" style="float:right;margin:0 0 8px 16px" />
        <p style="margin:0 0 12px">{@html fill(COPY.about.whatIs)}</p>
        <div class="ce-srm" style="margin:0 0 4px">
          <div style="background:#FAF5EC;border:1px solid #ECE0CD;border-radius:10px;padding:12px 14px">
            <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:15px;color:#34221A">{@html fill(COPY.about.freeTitle)}</div>
            <div style="font-size:13px;color:#6E5A49;margin-top:2px">{@html fill(COPY.about.freeDesc)}</div>
          </div>
          <div style="background:{ACCENT_FILL}14;border:1.5px solid {ACCENT};border-radius:10px;padding:12px 14px">
            <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:15px;color:#34221A">{@html fill(COPY.about.paidTitle)}</div>
            <div style="font-size:13px;color:#6E5A49;margin-top:2px">{@html fill(COPY.about.paidDesc)}</div>
          </div>
        </div>
        <div class="ce-aboutgrid">
          {#each COPY.about.stats as st}
            <div style="background:#FAF5EC;border:1px solid #ECE0CD;border-radius:10px;padding:10px 12px">
              <div class:num={isNum(`${fill(st.v)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:17px;color:#34221A;font-variant-numeric:tabular-nums">{@html fill(st.v)}</div>
              <div style="font-size:12.5px;color:#6E5A49;line-height:1.3">{@html fill(st.l)}</div>
            </div>
          {/each}
        </div>
        <p style="margin:0 0 12px">{@html fill(COPY.about.costs)}</p>
        <p style="margin:0 0 6px">{@html fill(COPY.about.question)}</p>
        <p style="margin:8px 0 0;font-size:12.5px;color:#6E5A49">{@html fill(COPY.about.footnote)}</p>
      </div>
    </details>
  </section>

  <!-- PART 1 DIVIDER -->
  <div id="part1" style="max-width:720px;margin:54px auto 0;padding:0 22px">
    <div style="display:flex;align-items:center;gap:16px">
      <div aria-hidden="true" style="width:64px;flex:none"><img src={art.heads.thinking.src} srcset={art.heads.thinking.srcset} alt="" width="64" height={Math.round(64 * art.heads.thinking.ratio)} loading="lazy" decoding="async" style="display:block;width:64px;height:auto" /></div>
      <div>
        <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;font-weight:350;color:{ACCENT_TEXT};font-size:14px;letter-spacing:.08em;text-transform:uppercase">{@html fill(COPY.part1.eyebrow)}</div>
        <div style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#34221A;font-size:clamp(24px,4vw,32px);line-height:1.1">{@html fill(COPY.part1.heading)}</div>
      </div>
      <img class="ce-pose" src={art.poses.priceTag.src} srcset={art.poses.priceTag.srcset} alt="" width={Math.round(120 * art.poses.priceTag.ratio)} height="120" loading="lazy" decoding="async" style="margin-left:auto" />
    </div>
  </div>

  <!-- PART 1 STEPS -->
  <div style="max-width:720px;margin:18px auto 0;padding:0 22px">
    <div style="display:flex;flex-wrap:wrap;gap:8px">
      {#each COPY.part1.steps as step, i}
        <div style="display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #E4D9C8;border-radius:999px;padding:6px 14px 6px 7px;font-size:13px;font-weight:700;color:#5C4A3C">
          <span class="num" style="width:20px;height:20px;border-radius:50%;background:{ACCENT_FILL};color:#fff;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex:none">{i + 1}</span>{step}
        </div>
      {/each}
    </div>
  </div>

  <!-- PRICE EXPLORER -->
  <section style="max-width:720px;margin:0 auto;padding:26px 22px 10px">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">Step 1 · {COPY.part1.steps[0]}</div>
    <p style="color:#5C4A3C;font-size:18px">{@html fill(COPY.explorer.intro)}</p>
    <div class="ce-card" style="background:#FFFFFF;border:1px solid #E4D9C8;border-radius:16px;padding:20px 20px 18px;box-shadow:0 20px 50px -34px rgba(74,44,42,.5);margin-top:18px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">
        <span style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#6E5A49">Interactive · price explorer</span>
        <div style="margin-left:auto;display:flex;align-items:center;gap:10px">
          <span class="ce-fxlabel" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-size:9.5px;letter-spacing:.06em;color:#6E5A49">{@html fill(COPY.header.fxLabel)}</span>
          <div style="display:flex;background:#E1D2B8;border-radius:999px;padding:3px;gap:2px">
            <button onclick={() => (currency = 'BRL')} aria-pressed={currency === 'BRL'} style={curBtn(currency === 'BRL')}>{@html fill(COPY.header.curBRL)}</button>
            <button onclick={() => (currency = 'USD')} aria-pressed={currency === 'USD'} style={curBtn(currency === 'USD')}>{@html fill(COPY.header.curUSD)}</button>
          </div>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
        <button onclick={() => (metric = 'conversion')} aria-pressed={metric === 'conversion'} style={tabStyle(metric === 'conversion', '#8C6A4E')}>{@html fill(COPY.explorer.tabConversion)}</button>
        <button onclick={() => (metric = 'revenue')} aria-pressed={metric === 'revenue'} style={tabStyle(metric === 'revenue', '#6F4E37')}>{@html fill(COPY.explorer.tabRevenue)}</button>
        <button onclick={() => (metric = 'profit')} aria-pressed={metric === 'profit'} style={tabStyle(metric === 'profit', ACCENT)}>{@html fill(COPY.explorer.tabProfit)}</button>
        <button onclick={() => (metric = 'pps')} aria-pressed={metric === 'pps'} style={tabStyle(metric === 'pps', '#B07D4F')}>{@html fill(COPY.explorer.tabPps)}</button>
      </div>

      <svg viewBox="0 0 720 360" width="100%" role="img" aria-label={fill(COPY.explorer.chartAria)} style="display:block;margin-top:6px;font-family:Fraunces,Georgia,serif">
        <text transform="translate(14 171) rotate(-90)" text-anchor="middle" font-size="12" font-weight="700" fill="#6E5A49">
          {metric === 'conversion' ? COPY.explorer.yAxisConversion : METRICS[metric].label + ' (' + (currency === 'USD' ? 'US$' : 'R$') + COPY.explorer.yAxisMoneySuffix}
        </text>
        {#each [0, 1 / 3, 2 / 3, 1] as f}
          {@const yy = PY1 - f * (PY1 - PY0)}
          <line x1="58" y1={yy} x2="694" y2={yy} stroke="#F0E8DA" stroke-width="1"></line>
          {#if f > 0}
            <text x="50" y={yy + 4} class="num" text-anchor="end" font-size="11" font-weight="600" fill="#6E5A49">
              {metric === 'conversion' ? (f * maxFor(metric) * 100).toFixed(0) + '%' : moneyKBare(f * maxFor(metric))}
            </text>
          {/if}
        {/each}
        <line x1="58" y1="30" x2="58" y2="312" stroke="#D8CBB8" stroke-width="1.5"></line>
        <line x1="58" y1="312" x2="694" y2="312" stroke="#D8CBB8" stroke-width="1.5"></line>
        {#each [0, 14, 28, 42] as v}
          {#if v > 0}
            <line x1={xc(v)} y1="312" x2={xc(v)} y2="316" stroke="#D8CBB8" stroke-width="1.5"></line>
            <text x={xc(v)} y="330" class="num" text-anchor="middle" font-size="13" font-weight="600" fill="#6E5A49">{money1(v)}</text>
          {/if}
        {/each}
        <text x="376" y="350" text-anchor="middle" font-size="13" font-weight="700" fill="#6E5A49">{COPY.explorer.axisX}</text>
        <path d={areaFor(metric)} fill={ACCENT} fill-opacity="0.08"></path>
        <path d={pathFor(metric)} fill="none" stroke={METRICS[metric].color} stroke-width="3"></path>
        <line x1={xc(price)} y1="30" x2={xc(price)} y2="312" stroke="#B9A88F" stroke-width="1.3" stroke-dasharray="4 4"></line>
        <circle cx={xc(PEAKS[metric])} cy={yc(METRICS[metric].fn(PEAKS[metric]), maxFor(metric))} r="7" fill="#fff" stroke={METRICS[metric].color} stroke-width="3"></circle>
        <circle cx={xc(price)} cy={yc(METRICS[metric].fn(price), maxFor(metric))} r="6" fill={METRICS[metric].color}></circle>
        <g transform="translate({Math.max(PX0 + 60, Math.min(PX1 - 60, xc(PEAKS[metric])))},{Math.max(34, yc(METRICS[metric].fn(PEAKS[metric]), maxFor(metric)))})">
          <rect x="-58" y="-30" width="116" height="22" rx="5" fill="#34221A"></rect>
          <text x="0" y="-15" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fff">{money1(PEAKS[metric])}{PEAKS[metric] >= PMAX ? '+' : ''}{COPY.explorer.optimumSuffix}</text>
        </g>
      </svg>

      <div style="margin-top:6px;padding:0 4px">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px">
          <span style="font-size:13px;font-weight:700;color:#6E5A49;text-transform:uppercase;letter-spacing:.06em">{@html fill(COPY.explorer.sliderLabel)}</span>
          <span class:num={isNum(`${money1(price)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:26px;color:#34221A;font-variant-numeric:tabular-nums">{money1(price)}</span>
        </div>
        <input class="ce-range" type="range" min="0" max="42" step="0.5" bind:value={price} aria-label={fill(COPY.explorer.sliderLabel)} aria-valuetext={money1(price) + COPY.explorer.sliderValuetextSuffix} style="accent-color:{ACCENT_TEXT}" />
      </div>

      <div class="ce-readouts" aria-live="polite" style="margin-top:16px">
        <div style={roStyle(metric === 'conversion', '#8C6A4E')}>
          <div style="font-size:11.5px;font-weight:700;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em">{@html fill(COPY.explorer.roConversion)}</div>
          <div class:num={isNum(`${(conv(price) * 100).toFixed(1)}%`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:21px;color:#34221A;font-variant-numeric:tabular-nums">{(conv(price) * 100).toFixed(1)}%</div>
        </div>
        <div style={roStyle(metric === 'revenue', '#6F4E37')}>
          <div style="font-size:11.5px;font-weight:700;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em">{@html fill(COPY.explorer.roRevenue)}</div>
          <div class:num={isNum(`${money(revenue(price))}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:21px;color:#34221A;font-variant-numeric:tabular-nums">{money(revenue(price))}</div>
        </div>
        <div style={roStyle(metric === 'profit', ACCENT)}>
          <div style="font-size:11.5px;font-weight:700;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em">{@html fill(COPY.explorer.roProfit)}</div>
          <div class:num={isNum(`${money(profit(price))}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:21px;color:#34221A;font-variant-numeric:tabular-nums">{money(profit(price))}</div>
        </div>
        <div style={roStyle(metric === 'pps', '#B07D4F')}>
          <div style="font-size:11.5px;font-weight:700;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em">{@html fill(COPY.explorer.roPps)}</div>
          <div class:num={isNum(`${money1(marginPerSub(price))}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:21px;color:#34221A;font-variant-numeric:tabular-nums">{money1(marginPerSub(price))}</div>
        </div>
      </div>

      <div aria-live="polite" style="margin-top:14px;display:flex;align-items:center;gap:12px;background:#FAF5EC;border:1px solid #ECE0CD;border-radius:8px;padding:10px 14px;flex-wrap:wrap">
        <div style="font-size:13px;font-weight:700;color:#6E5A49">{@html fill(COPY.explorer.elasticHere)}</div>
        <div class:num={isNum(`${eVal(price)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:18px;color:#34221A;font-variant-numeric:tabular-nums">{eVal(price)}</div>
        <div style="background:{eColor(price)}1f;color:{ink(eColor(price))};font-weight:800;font-size:12.5px;padding:3px 11px;border-radius:999px">{eState(price)}</div>
        <div style="margin-left:auto;font-size:12.5px;color:#6E5A49;text-align:right">{@html fill(COPY.explorer.elasticAside)}</div>
      </div>
    </div>
    <p style="color:#6B5442;font-size:13.5px;margin-top:10px;text-align:center">{@html fill(COPY.explorer.modelNote)}</p>
    <div style="background:#FAF5EC;border-left:4px solid #B07D4F;border-radius:0 10px 10px 0;padding:12px 16px;margin-top:12px;color:#4A3526;font-size:14px">{@html fill(COPY.explorer.churnNote)}</div>
  </section>

  <!-- FOUR METRICS, FOUR ANSWERS -->
  <section style="max-width:720px;margin:0 auto;padding:50px 22px 10px">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">Step 2 · {COPY.part1.steps[1]}</div>
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(22px,3.4vw,28px);color:#34221A;margin:0 0 6px">{@html fill(COPY.fourMetrics.heading)}</h3>
    <p style="color:#5C4A3C;font-size:17px;margin:0 0 18px">{@html fill(COPY.fourMetrics.intro)}</p>
    <div class="ce-card" style="background:#fff;border:1px solid #E4D9C8;border-radius:14px;padding:24px 22px 18px">
      <svg viewBox="0 0 720 250" width="100%" role="img" aria-label={fill(COPY.fourMetrics.chartAria)} style="display:block;font-family:Fraunces,Georgia,serif">
        <line x1="120" y1="206" x2="690" y2="206" stroke="#D8CBB8" stroke-width="1.5"/>
        {#each [0, 14, 28, 42] as v}
          {#if v > 0}
            <line x1={rmap(v)} y1="206" x2={rmap(v)} y2="211" stroke="#D8CBB8" stroke-width="1.5"></line>
            <text x={rmap(v)} y="226" class="num" text-anchor="middle" font-size="12.5" font-weight="600" fill="#6E5A49">{money1(v)}</text>
          {/if}
        {/each}
        <text x="405" y="245" text-anchor="middle" font-size="12.5" font-weight="700" fill="#6E5A49">{COPY.fourMetrics.axisX}</text>
        {#each peakRows as pk, i}
          {@const yy = 56 + i * 38}
          <line x1={rmap(pk.price)} y1={yy} x2={rmap(pk.price)} y2="206" stroke={pk.color} stroke-width="2" stroke-dasharray="3 3" opacity="0.5"></line>
          <circle cx={rmap(pk.price)} cy={yy} r="6.5" fill={pk.color}></circle>
          <text x="116" y={yy + 4} text-anchor="end" font-size="13.5" font-weight="700" fill="#34221A">{pk.label}</text>
          <text x={rmap(pk.price)} y={yy - 12} class="num" text-anchor="middle" font-size="12.5" font-weight="800" fill={ink(pk.color)}>{money1(pk.price)}{pk.price >= PMAX ? '+' : ''}</text>
        {/each}
      </svg>
    </div>
    <div style="background:#FAF5EC;border-left:4px solid {ACCENT};border-radius:0 10px 10px 0;padding:14px 18px;margin-top:16px;color:#4A3526;font-size:16px">{@html fill(COPY.fourMetrics.takeaway)}</div>
  </section>

  <!-- ELASTICITY CURVE -->
  <section style="max-width:720px;margin:0 auto;padding:46px 22px 10px">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">Step 3 · {COPY.part1.steps[2]}</div>
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(22px,3.4vw,28px);color:#34221A;margin:0 0 6px">{@html fill(COPY.elasticity.heading)}</h3>
    <p style="color:#5C4A3C;font-size:17px;margin:0 0 18px">{@html fill(COPY.elasticity.intro)}</p>
    <div class="ce-card" style="background:#fff;border:1px solid #E4D9C8;border-radius:14px;padding:22px 20px 16px">
      <svg viewBox="0 0 720 320" width="100%" role="img" aria-label={fill(COPY.elasticity.chartAria)} style="display:block;font-family:Fraunces,Georgia,serif">
        <rect x="58" y="30" width={xUnit - PX0} height="252" fill="#8C6A4E" opacity="0.06"></rect>
        <rect x={xUnit} y="30" width={PX1 - xUnit} height="252" fill={ACCENT} opacity="0.07"></rect>
        <line x1="58" y1="30" x2="58" y2="282" stroke="#D8CBB8" stroke-width="1.5"/>
        <text transform="translate(16 156) rotate(-90)" text-anchor="middle" font-size="12" font-weight="700" fill="#6E5A49">{COPY.elasticity.yAxis}</text>
        {#each [0, 1, 2, 3, 4] as ev}
          {#if ev > 0}
            <text class="num" x="52" y={EY1 - (ev / ECAP) * (EY1 - EY0) + 4} text-anchor="end" font-size="11" font-weight="600" fill="#6E5A49">{ev === 4 ? '4+' : ev}</text>
          {/if}
        {/each}
        <line x1="58" y1="282" x2="694" y2="282" stroke="#D8CBB8" stroke-width="1.5"/>
        <line x1="58" y1={e1Y} x2="694" y2={e1Y} stroke="#C0392B" stroke-width="1.6" stroke-dasharray="6 4"></line>
        <text x="690" y={e1Y - 6} text-anchor="end" font-size="12.5" font-weight="800" fill="#C0392B">{fill(COPY.elasticity.unitLine)}</text>
        <text x={(PX0 + xUnit) / 2} y="52" text-anchor="middle" font-size="13" font-weight="800" fill="#7A5A3E" opacity="0.8">{COPY.elasticity.bandInelastic}</text>
        <text x={(xUnit + PX1) / 2} y="52" text-anchor="middle" font-size="13" font-weight="800" fill={ink(ACCENT)}>{COPY.elasticity.bandElastic}</text>
        <path d={elasPath} fill="none" stroke="#6F4E37" stroke-width="3"></path>
        <line x1={xc(price)} y1="30" x2={xc(price)} y2="282" stroke="#B9A88F" stroke-width="1.3" stroke-dasharray="4 4"></line>
        <circle cx={xUnit} cy={e1Y} r="5" fill="#fff" stroke="#C0392B" stroke-width="2"></circle>
        <circle cx={xc(price)} cy={elasY(price)} r="6" fill="#6F4E37"></circle>
        {#each [0, 14, 28, 42] as v}
          {#if v > 0}
            <text x={xc(v)} y="300" class="num" text-anchor="middle" font-size="12.5" font-weight="600" fill="#6E5A49">{money1(v)}</text>
          {/if}
        {/each}
      </svg>
      <div style="text-align:center;color:#6E5A49;font-size:13.5px;margin-top:4px">{@html fill(COPY.elasticity.caption)}</div>
    </div>
  </section>

  <!-- SEGMENTS -->
  <section style="max-width:720px;margin:0 auto;padding:46px 22px 10px">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">Step 4 · {COPY.part1.steps[3]}</div>
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(22px,3.4vw,28px);color:#34221A;margin:0 0 6px">{@html fill(COPY.segments.heading)}</h3>
    <p style="color:#5C4A3C;font-size:17px;margin:0 0 20px">{@html fill(COPY.segments.intro)}</p>
    <div style="display:flex;flex-direction:column;gap:12px">
      {#each SEGMENTS as sg}
        <div class="ce-segrow" style="background:#fff;border:1px solid #E4D9C8;border-radius:14px;padding:16px 18px;gap:16px;align-items:center">
          <div style="min-width:0">
            <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:17px;color:#34221A">{@html fill(sg.name)}</div>
            <div style="color:#6E5A49;font-size:13.5px">{@html fill(sg.desc)}</div>
          </div>
          <div style="min-width:0">
            <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#6E5A49;margin-bottom:4px"><span>{@html fill(COPY.segments.barSticky)}</span><span>{@html fill(COPY.segments.barSpringy)}</span></div>
            <div style="height:9px;background:#EFE6D6;border-radius:99px;overflow:hidden"><div style="width:{Math.min(sg.e / 3, 1) * 100}%;height:100%;background:{sg.color};border-radius:99px"></div></div>
            <div class="num" style="font-size:12.5px;color:#6E5A49;margin-top:4px">E ≈ {sg.e}</div>
          </div>
          <div style="text-align:center;line-height:1.22;font-weight:800;font-size:12.5px;padding:8px 8px;border-radius:12px;{sg.springy ? 'background:' + ACCENT + '1f;color:' + ACCENT_TEXT : 'background:#8C6A4E1f;color:#7A5A3E'}">{@html fill(sg.action)}</div>
        </div>
      {/each}
    </div>
    <div style="background:#FAF5EC;border-left:4px solid {ACCENT};border-radius:0 10px 10px 0;padding:14px 18px;margin-top:16px;color:#4A3526;font-size:15px">{@html fill(COPY.segments.fence)}</div>
  </section>

  <!-- TIER LADDER -->
  <section style="max-width:720px;margin:0 auto;padding:50px 22px 10px">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">Step 5 · {COPY.part1.steps[4]}</div>
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(22px,3.4vw,28px);color:#34221A;margin:0 0 6px">{@html fill(COPY.tiers.heading)}</h3>
    <p style="color:#5C4A3C;font-size:17px;margin:0 0 22px">{@html fill(COPY.tiers.intro)}</p>
    <div class="ce-tiers">
      {#each TIERS as t, i}
        <div class="ce-card" class:ce-card-hi={t.hi} style="background:#FFFDFA;border:{t.hi ? '2px solid ' + t.color : '1px solid #EBDFCD'};border-radius:20px;padding:18px 14px 20px">
          <div style="height:60px;display:flex;justify-content:center;align-items:flex-end"><div aria-hidden="true" style="width:58px"><img src={art.heads[TIER_HEADS[i]].src} srcset={art.heads[TIER_HEADS[i]].srcset} alt="" width="58" height={Math.round(58 * art.heads[TIER_HEADS[i]].ratio)} loading="lazy" decoding="async" style="display:block;width:58px;height:auto" /></div></div>
          <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:19px;color:#34221A;text-align:center;margin-top:8px">{@html fill(t.name)}</div>
          {#if t.badge}
            <div style="display:flex;justify-content:center;margin:4px 0 0">
              <span style="display:inline-block;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:11px;line-height:1;padding:4px 10px;border-radius:999px;background:{t.hi ? ACCENT + '1f' : '#EFE6D6'};color:{t.hi ? '#1F6E3A' : '#6E5A49'}">{@html fill(t.badge)}</span>
            </div>
          {/if}
          <div class:num={isNum(`${t.price === 0 ? COPY.tiers.freePriceLabel : money1(t.price)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:26px;color:{ink(t.color)};text-align:center;font-variant-numeric:tabular-nums">{t.price === 0 ? COPY.tiers.freePriceLabel : money1(t.price)}</div>
          <div style="color:#6E5A49;font-size:13.5px;text-align:center;margin-top:6px;line-height:1.45">{@html fill(t.who)}</div>
        </div>
      {/each}
    </div>
    <div class="ce-card" style="background:#fff;border:1px solid #E4D9C8;border-radius:14px;padding:22px 22px 26px;margin-top:18px">
      <!-- always-visible summary -->
      <div style="background:#FAF5EC;border:1px solid #E4D9C8;border-radius:12px;padding:18px 18px 16px">
        <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:18px;color:#34221A;margin:0 0 8px;line-height:1.2">{@html fill(COPY.gonogo.summaryHeading)}</div>
        <p style="color:#5C4A3C;font-size:16px;line-height:1.6;margin:0">{@html fill(COPY.gonogo.summary)}</p>
      </div>
      <p style="color:#5C4A3C;font-size:15.5px;line-height:1.65;margin:14px 0 0">{@html fill(COPY.gonogo.q1Payoff)}</p>

      <button
        onclick={() => (goNoGoOpen = !goNoGoOpen)}
        aria-expanded={goNoGoOpen}
        aria-controls="roaster-gonogo"
        style="margin-top:14px;cursor:pointer;border:1px solid #E4D9C8;background:#FFFDFA;color:#34221A;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:14.5px;padding:10px 16px;border-radius:10px"
      >{@html fill(goNoGoOpen ? COPY.gonogo.closeButton : COPY.gonogo.openButton)}</button>

      {#if goNoGoOpen}
      <div id="roaster-gonogo" style="margin-top:18px">
      <h4 style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(18px,2.6vw,22px);color:#34221A;margin:0 0 12px">{@html fill(COPY.gonogo.fullHeading)}</h4>

      <div style="background:#FAF5EC;border-left:4px solid #C99B6A;border-radius:0 10px 10px 0;padding:14px 18px;margin:0 0 16px;color:#4A3526;font-size:15px;line-height:1.65">
        {@html fill(COPY.gonogo.note)}
      </div>

      <p style="color:#5C4A3C;font-size:16px;margin:0 0 18px;line-height:1.7">{@html fill(COPY.gonogo.software)}</p>

      <!-- cost structure — stepped derivation -->
      <div style="margin:0 0 18px;display:flex;flex-direction:column;gap:12px">

        <!-- STEP 1: per-head margin -->
        <div style="border:1px solid #ECE0CD;border-radius:12px;overflow:hidden">
          <div style="background:#FAF5EC;padding:9px 16px;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#6F5A45;font-weight:800">{@html fill(COPY.gonogo.step1Label)}</div>
          <div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px 14px;padding:14px 16px">
            <div style="display:flex;flex-direction:column">
              <span class:num={isNum(`${money1(roaster.roasterPrice)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#34221A;font-size:19px;font-variant-numeric:tabular-nums">{money1(roaster.roasterPrice)}</span>
              <span style="font-size:11.5px;color:#6F5A45">{@html fill(COPY.gonogo.step1Price)}</span>
            </div>
            <span style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#6E5A49;font-size:19px;line-height:1;padding-bottom:14px">−</span>
            <div style="display:flex;flex-direction:column">
              <span class:num={isNum(`${money1(MC)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#34221A;font-size:19px;font-variant-numeric:tabular-nums">{money1(MC)}</span>
              <span style="font-size:11.5px;color:#6F5A45">{@html fill(COPY.gonogo.step1Cost)}</span>
            </div>
            <span style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#6E5A49;font-size:19px;line-height:1;padding-bottom:14px">=</span>
            <div style="display:flex;flex-direction:column">
              <span class:num={isNum(`${money1(roasterMargin)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#1F6E3A;font-size:19px;font-variant-numeric:tabular-nums">{money1(roasterMargin)}</span>
              <span style="font-size:11.5px;color:#6F5A45">{@html fill(COPY.gonogo.step1Margin)}</span>
            </div>
          </div>
        </div>

        <!-- STEP 2: whole-tier net-new contribution -->
        <div style="border:1px solid #ECE0CD;border-radius:12px;overflow:hidden">
          <div style="background:#FAF5EC;padding:9px 16px;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#6F5A45;font-weight:800">{@html fill(COPY.gonogo.step2Label)}</div>
          <p style="color:#5C4A3C;font-size:14.5px;line-height:1.6;margin:0;padding:12px 16px 4px">{@html fill(COPY.gonogo.step2Lead)}</p>
          <div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px 14px;padding:8px 16px 14px">
            <div style="display:flex;flex-direction:column">
              <span class:num={isNum(`≈${money(pro.contributionAtOptimum)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#34221A;font-size:18px;font-variant-numeric:tabular-nums">≈{money(pro.contributionAtOptimum)}</span>
              <span style="font-size:11.5px;color:#6F5A45">{@html fill(COPY.gonogo.step2OnRoaster)}</span>
            </div>
            <span style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#6E5A49;font-size:18px;line-height:1;padding-bottom:14px">−</span>
            <div style="display:flex;flex-direction:column">
              <span class:num={isNum(`≈${money(pro.contributionAtBaseline)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#34221A;font-size:18px;font-variant-numeric:tabular-nums">≈{money(pro.contributionAtBaseline)}</span>
              <span style="font-size:11.5px;color:#6F5A45">{@html fill(COPY.gonogo.step2OnBrew)}</span>
            </div>
            <span style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#6E5A49;font-size:18px;line-height:1;padding-bottom:14px">=</span>
            <div style="display:flex;flex-direction:column">
              <span class:num={isNum(`${money(roaster.upside)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#1F6E3A;font-size:21px;font-variant-numeric:tabular-nums">{money(roaster.upside)}</span>
              <span style="font-size:11.5px;color:#6F5A45">{@html fill(COPY.gonogo.step2NetNew)}</span>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;border:1px solid #ECE0CD;border-radius:12px;background:rgba(47,143,78,0.06);padding:12px 16px">
          <span style="color:#5C4A3C;font-size:14.5px">{@html fill(COPY.gonogo.step3)}</span>
          <span style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#C0392B;font-size:15px;white-space:nowrap">{@html fill(COPY.gonogo.step3Decision)}</span>
        </div>

      </div>

      <!-- the two tests -->
      <div class="ce-srm">
        <div style="background:rgba(47,143,78,0.08);border:1px solid rgba(47,143,78,0.35);border-radius:12px;padding:16px 18px">
          <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:16px;color:#1F6E3A;margin:0 0 6px">{@html fill(COPY.gonogo.test1Heading)}</div>
          <p style="color:#4A3526;font-size:15px;margin:0;line-height:1.6">{@html fill(COPY.gonogo.test1)}</p>
        </div>
        <div style="background:#FBF6EE;border:1px solid #ECE0CD;border-radius:12px;padding:16px 18px">
          <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:16px;color:#8C5A36;margin:0 0 6px">{@html fill(COPY.gonogo.test2Heading)}</div>
          <p style="color:#4A3526;font-size:15px;margin:0;line-height:1.6">{@html fill(COPY.gonogo.test2)}</p>
        </div>
      </div>

      <!-- how payback works -->
      <div style="border:1px solid #ECE0CD;border-radius:12px;background:#FBF6EE;padding:14px 16px;margin-top:14px">
        <div style="font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#6F5A45;font-weight:800;margin:0 0 8px">{@html fill(COPY.gonogo.paybackTitle)}</div>
        <p style="color:#4A3526;font-size:15px;line-height:1.65;margin:0 0 8px">{@html fill(COPY.gonogo.paybackBody1)}</p>
        <p style="color:#4A3526;font-size:15px;line-height:1.65;margin:0">{@html fill(COPY.gonogo.paybackBody2)}</p>
      </div>

      <!-- the build, in lean iterative slices -->
      <div style="border:1px solid #ECE0CD;border-radius:12px;overflow:hidden;margin-top:14px">
        <div style="background:#FAF5EC;padding:9px 16px;display:flex;justify-content:space-between;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#6E5A49;font-weight:800"><span>{@html fill(COPY.gonogo.slicesTitle)}</span><span>{@html fill(COPY.gonogo.slicesPaybackCol)}</span></div>
        {#each buildSlices as s}
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:10px 16px;border-top:1px solid #F0E7D8">
            <span style="color:#5C4A3C;font-size:14.5px">{s.label} <span style="color:#6F5A45">· ~{s.days}{COPY.gonogo.sliceDaysSuffix}</span></span>
            <span class:num={isNum(`~${paybackYrsFor(s.days).toFixed(1)}${COPY.gonogo.sliceYrSuffix}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#34221A;font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap">~{paybackYrsFor(s.days).toFixed(1)}{COPY.gonogo.sliceYrSuffix}</span>
          </div>
        {/each}
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:10px 16px;border-top:1px solid #F0E7D8;background:rgba(47,143,78,0.06)">
          <span style="color:#34221A;font-size:14.5px;font-weight:700">{@html fill(COPY.gonogo.breakEvenLabel)}</span>
          <span class:num={isNum(`${fill(COPY.gonogo.breakEvenValue)}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#1F6E3A;font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap">{@html fill(COPY.gonogo.breakEvenValue)}</span>
        </div>
      </div>
      <div style="font-size:12.5px;color:#6F5A45;margin:6px 0 0">{@html fill(COPY.gonogo.slicesFootnote)}</div>

      <!-- verdict -->
      <div style="background:#FFF3EE;border:1px solid #F3D3C4;border-radius:12px;padding:18px 20px;margin-top:14px">
        <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:18px;color:#C0392B;margin:0 0 6px">{@html fill(COPY.gonogo.verdictHeading)}</div>
        <p style="color:#4A3526;font-size:15px;line-height:1.65;margin:0">{@html fill(COPY.gonogo.verdictBody)}</p>
        <p style="color:#6F5A45;font-size:13px;line-height:1.55;margin:10px 0 0">{@html fill(COPY.gonogo.verdictCaveat)}</p>
      </div>
      </div>
      {/if}
    </div>
  </section>

  <!-- PART 2 DIVIDER -->
  <div id="part2" style="max-width:720px;margin:62px auto 0;padding:34px 22px 0;border-top:1px solid #E7DAC6">
    <div style="display:flex;align-items:center;gap:16px">
      <div aria-hidden="true" style="width:64px;flex:none"><img src={art.heads.surprised.src} srcset={art.heads.surprised.srcset} alt="" width="64" height={Math.round(64 * art.heads.surprised.ratio)} loading="lazy" decoding="async" style="display:block;width:64px;height:auto" /></div>
      <div>
        <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;font-weight:350;color:{ACCENT_TEXT};font-size:14px;letter-spacing:.08em;text-transform:uppercase">{@html fill(COPY.part2.eyebrow)}</div>
        <div style="font-family:Fraunces,Georgia,serif;font-weight:350;color:#34221A;font-size:clamp(24px,4vw,32px);line-height:1.1">{@html fill(COPY.part2.heading)}</div>
      </div>
      <img class="ce-pose" src={art.poses.twoCups.src} srcset={art.poses.twoCups.srcset} alt="" width={Math.round(120 * art.poses.twoCups.ratio)} height="120" loading="lazy" decoding="async" style="margin-left:auto" />
    </div>
    <p style="color:#5C4A3C;font-size:18px;margin:14px 0 0">{@html fill(COPY.part2.lede)}</p>
  </div>

  <!-- PART 2 STEPS (overview) -->
  <div style="max-width:720px;margin:18px auto 0;padding:0 22px">
    <div style="display:flex;flex-wrap:wrap;gap:8px">
      {#each COPY.part2.steps as step, i}
        <div style="display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #E4D9C8;border-radius:999px;padding:6px 14px 6px 7px;font-size:13px;font-weight:700;color:#5C4A3C">
          <span class="num" style="width:20px;height:20px;border-radius:50%;background:{ACCENT_FILL};color:#fff;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex:none">{i + 1}</span>{step}
        </div>
      {/each}
    </div>
    <p style="color:#5C4A3C;font-size:15.5px;line-height:1.65;margin:16px 0 0">{@html fill(COPY.part2.stepsIntro)}</p>
  </div>

  <!-- STEP 1 · FRAME (no panel) -->
  <section style="max-width:720px;margin:34px auto 0;padding:40px 22px 6px;border-top:1px solid rgba(52,34,26,.22)">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">{@html fill(COPY.part2.step1.pill)}</div>
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;letter-spacing:-.01em;font-size:clamp(21px,3.4vw,27px);color:#34221A;margin:0 0 10px;line-height:1.15">{@html fill(COPY.part2.step1.heading)}</h3>
    <p style="color:#6F5A45;font-size:15.5px;font-style:italic;line-height:1.6;margin:0 0 14px">{@html fill(COPY.part2.step1.why)}</p>
    <p style="color:#5C4A3C;font-size:16.5px;line-height:1.7;margin:0">{@html fill(COPY.part2.step1.body)}</p>
  </section>

  <!-- STEP 2 · POWER -->
  <section style="max-width:720px;margin:34px auto 0;padding:40px 22px 6px;border-top:1px solid rgba(52,34,26,.22)">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">{@html fill(COPY.part2.step2.pill)}</div>
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;letter-spacing:-.01em;font-size:clamp(21px,3.4vw,27px);color:#34221A;margin:0 0 10px;line-height:1.15">{@html fill(COPY.part2.step2.heading)}</h3>
    <p style="color:#6F5A45;font-size:15.5px;font-style:italic;line-height:1.6;margin:0 0 14px">{@html fill(COPY.part2.step2.why)}</p>
    <p style="color:#5C4A3C;font-size:16.5px;line-height:1.7;margin:0 0 18px">{@html fill(COPY.part2.step2.body)}</p>
    <div class="ce-card" style="background:#fff;border:1px solid #E4D9C8;border-radius:14px;padding:22px 20px">
      <div style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:700;color:#6E5A49;margin-bottom:5px"><span>{@html fill(COPY.part2.step2.barTodayLabel)}</span><span class:num={isNum(`${HAVE.toLocaleString('en-US')}`)} style="font-variant-numeric:tabular-nums">{HAVE.toLocaleString('en-US')}</span></div>
        <div style="height:18px;background:#EFE6D6;border-radius:6px;overflow:hidden"><div style="width:{(HAVE / NEED * 100).toFixed(1)}%;height:100%;background:#B07D4F;border-radius:6px"></div></div>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:700;color:#6E5A49;margin-bottom:5px"><span>{@html fill(COPY.part2.step2.barNeedLabel)}</span><span class:num={isNum(`${NEED.toLocaleString('en-US')}`)} style="font-variant-numeric:tabular-nums">{NEED.toLocaleString('en-US')}</span></div>
        <div style="height:18px;background:#EFE6D6;border-radius:6px;overflow:hidden"><div style="width:100%;height:100%;background:{ACCENT_FILL};border-radius:6px"></div></div>
      </div>
    </div>
    <p style="color:#6E5A49;font-size:14.5px;line-height:1.55;margin:14px 0 0">{@html fill(COPY.part2.step2.outro)}</p>
  </section>

  <!-- STEP 3 · A/A TEST -->
  <section style="max-width:720px;margin:34px auto 0;padding:40px 22px 6px;border-top:1px solid rgba(52,34,26,.22)">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">{@html fill(COPY.part2.step3.pill)}</div>
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;letter-spacing:-.01em;font-size:clamp(21px,3.4vw,27px);color:#34221A;margin:0 0 10px;line-height:1.15">{@html fill(COPY.part2.step3.heading)}</h3>
    <p style="color:#6F5A45;font-size:15.5px;font-style:italic;line-height:1.6;margin:0 0 14px">{@html fill(COPY.part2.step3.why)}</p>
    <p style="color:#5C4A3C;font-size:16.5px;line-height:1.7;margin:0 0 12px">{@html fill(COPY.part2.step3.body)}</p>
    <p style="color:#6E5A49;font-size:13.5px;line-height:1.55;margin:0 0 16px">{@html fill(COPY.part2.step3.aaNote)}</p>
    <div class="ce-card" style="background:#fff;border:1px solid #E4D9C8;border-radius:16px;padding:20px 20px 18px;box-shadow:0 20px 50px -34px rgba(74,44,42,.5)">
      <div style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#6E5A49;margin-bottom:14px">Interactive · A/A test</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px">
        <button onclick={runLive} style="background:{ACCENT_FILL};color:#fff;border:none;font-weight:800;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:14.5px;padding:10px 18px;border-radius:10px;cursor:pointer">{@html fill(hasRun ? COPY.part2.step3.rerunButton : COPY.part2.step3.runButton)}</button>
        <span style="font-size:13px;color:#6E5A49;font-weight:600">{@html fill(COPY.part2.step3.runHint)}</span>
      </div>
      <!-- always present, so the card never grows when the run starts: at rest only the empty track shows -->
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px" aria-live="polite">
          <span style="font-size:12.5px;font-weight:800;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap;{peekDay > 0 ? '' : 'visibility:hidden'}">{fill(COPY.part2.step3.dayLabel)}</span>
          <div style="flex:1;height:8px;background:#EFE6D6;border-radius:99px;overflow:hidden"><div style="width:{(peekDay / 14) * 100}%;height:100%;background:{ACCENT_FILL};border-radius:99px;transition:width .15s linear"></div></div>
          <span style="font-size:12.5px;font-weight:700;color:#6E5A49;white-space:nowrap;{peekDay > 0 ? '' : 'visibility:hidden'}">{peekRunning ? COPY.part2.step3.collecting : COPY.part2.step3.reachedN}</span>
        </div>
      <div aria-live="polite" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <div style="background:#FAF5EC;border:1px solid #ECE0CD;border-radius:8px;padding:12px 14px">
          <div style="font-size:12px;font-weight:700;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em">{@html fill(COPY.part2.step3.armALabel)}</div>
          <div class:num={isNum(`${armA.n > 0 ? (armA.s / armA.n * 100).toFixed(2) + '%' : '—'}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:24px;color:#34221A;font-variant-numeric:tabular-nums">{armA.n > 0 ? (armA.s / armA.n * 100).toFixed(2) + '%' : '—'}</div>
          <div class="num" style="font-size:12.5px;color:#6E5A49">n = {armA.n.toLocaleString('en-US')}</div>
        </div>
        <div style="background:#FAF5EC;border:1px solid #ECE0CD;border-radius:8px;padding:12px 14px">
          <div style="font-size:12px;font-weight:700;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em">{@html fill(COPY.part2.step3.armBLabel)}</div>
          <div class:num={isNum(`${armB.n > 0 ? (armB.s / armB.n * 100).toFixed(2) + '%' : '—'}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:24px;color:#34221A;font-variant-numeric:tabular-nums">{armB.n > 0 ? (armB.s / armB.n * 100).toFixed(2) + '%' : '—'}</div>
          <div class="num" style="font-size:12.5px;color:#6E5A49">n = {armB.n.toLocaleString('en-US')}</div>
        </div>
      </div>
      <div style="margin-top:16px">
        <div style="font-size:12px;font-weight:700;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">{@html fill(COPY.part2.step3.ciTitle)}</div>
        <svg viewBox="0 0 660 90" width="100%" role="img" aria-label={fill(COPY.part2.step3.ciAria)} style="display:block;font-family:Fraunces,Georgia,serif">
          <line x1="330" y1="14" x2="330" y2="64" stroke="#34221A" stroke-width="1.5"></line>
          <text x="330" y="80" text-anchor="middle" font-size="12" font-weight="700" fill="#6E5A49">{COPY.part2.step3.ciZero}</text>
          <line x1="60" y1="40" x2="600" y2="40" stroke="#E4D9C8" stroke-width="1.5"></line>
          <rect x={cx(ciLo)} y="32" width={Math.max(2, cx(ciHi) - cx(ciLo))} height="16" rx="4" fill={ciColor} opacity="0.28"></rect>
          <line x1={cx(ciLo)} y1="28" x2={cx(ciLo)} y2="52" stroke={ciColor} stroke-width="2.5"></line>
          <line x1={cx(ciHi)} y1="28" x2={cx(ciHi)} y2="52" stroke={ciColor} stroke-width="2.5"></line>
          <circle cx={cx(ciMid)} cy="40" r="5" fill={ciColor}></circle>
        </svg>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">
          <div style="border-radius:10px;padding:12px 14px;border:1px solid {peekEverSig ? '#F3D3C4' : '#ECE0CD'};background:{peekEverSig ? '#FFF3EE' : '#FAF5EC'}">
            <div style="font-size:12px;font-weight:800;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em">{@html fill(COPY.part2.step3.rule1Title)}</div>
            <div class="ce-reserve" style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:14.5px;margin-top:3px;line-height:1.25;color:{peekEverSig ? '#C0392B' : '#34221A'}">{#each [COPY.part2.step3.rule1Empty, COPY.part2.step3.rule1Sig, COPY.part2.step3.rule1Watching, COPY.part2.step3.rule1Clean] as t}<span class:idle={t !== r1v} aria-hidden={t !== r1v ? 'true' : undefined}>{@html fill(t)}</span>{/each}</div>
            <div style="font-size:12px;color:#6E5A49;margin-top:3px">{@html fill(COPY.part2.step3.rule1Sub)}</div>
          </div>
          <div style="border-radius:10px;padding:12px 14px;border:1px solid {done && !peekStat?.sig ? '#C3E2CB' : '#ECE0CD'};background:{done && !peekStat?.sig ? '#EAF4EC' : '#FAF5EC'}">
            <div style="font-size:12px;font-weight:800;color:#6E5A49;text-transform:uppercase;letter-spacing:.04em">{@html fill(COPY.part2.step3.rule2Title)}</div>
            <div class="ce-reserve" style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:14.5px;margin-top:3px;line-height:1.25;color:{done ? (peekStat?.sig ? '#C0392B' : '#1F6E3A') : '#34221A'}">{#each [COPY.part2.step3.rule2Empty, COPY.part2.step3.rule2Waiting, COPY.part2.step3.rule2Sig, COPY.part2.step3.rule2Clean] as t}<span class:idle={t !== r2v} aria-hidden={t !== r2v ? 'true' : undefined}>{@html fill(t)}</span>{/each}</div>
            <div style="font-size:12px;color:#6E5A49;margin-top:3px">{@html fill(COPY.part2.step3.rule2Sub)}</div>
          </div>
        </div>
      </div>
    </div>
    <p style="color:#5C4A3C;font-size:15px;line-height:1.6;margin:16px 0 0">{@html fill(COPY.part2.step3.bridge)}</p>
  </section>

  <!-- STEP 4 · PEEKING / PRE-REGISTER -->
  <section style="max-width:720px;margin:34px auto 0;padding:40px 22px 6px;border-top:1px solid rgba(52,34,26,.22)">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">{@html fill(COPY.part2.step4.pill)}</div>
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;letter-spacing:-.01em;font-size:clamp(21px,3.4vw,27px);color:#34221A;margin:0 0 10px;line-height:1.15">{@html fill(COPY.part2.step4.heading)}</h3>
    <p style="color:#6F5A45;font-size:15.5px;font-style:italic;line-height:1.6;margin:0 0 14px">{@html fill(COPY.part2.step4.why)}</p>
    <p style="color:#5C4A3C;font-size:16.5px;line-height:1.7;margin:0 0 18px">{@html fill(COPY.part2.step4.body)}</p>
    <div class="ce-card" style="background:#fff;border:1px solid #E4D9C8;border-radius:16px;padding:20px 20px 18px;box-shadow:0 20px 50px -34px rgba(74,44,42,.5)">
      <div style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#6E5A49;margin-bottom:14px">Interactive · 200 A/A trials</div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:18px;color:#34221A">{@html fill(COPY.part2.step4.manyHeading)}</div>
        <button onclick={runMany} style="background:#34221A;color:#fff;border:none;font-weight:800;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:14px;padding:10px 16px;border-radius:10px;cursor:pointer">{@html fill(COPY.part2.step4.manyButton)}</button>
      </div>
      <div aria-live="polite" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px">
        <div style="background:#FFF3EE;border:1px solid #F3D3C4;border-radius:10px;padding:16px">
          <div style="font-size:13px;font-weight:700;color:#8A5240">{@html fill(COPY.part2.step4.peekStatTitle)}</div>
          <div class:num={isNum(`${fpPeek == null ? '—' : fpPeek + '%'}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:40px;color:#C0392B;font-variant-numeric:tabular-nums;line-height:1">{fpPeek == null ? '—' : fpPeek + '%'}</div>
          <div style="font-size:12.5px;color:#8A5240">{@html fill(COPY.part2.step4.peekStatSub)}</div>
        </div>
        <div style="background:#EAF4EC;border:1px solid #C3E2CB;border-radius:10px;padding:16px">
          <div style="font-size:13px;font-weight:700;color:#1F6E3A">{@html fill(COPY.part2.step4.fixedStatTitle)}</div>
          <div class:num={isNum(`${fpFixed == null ? '—' : fpFixed + '%'}`)} style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:40px;color:{ACCENT_TEXT};font-variant-numeric:tabular-nums;line-height:1">{fpFixed == null ? '—' : fpFixed + '%'}</div>
          <div style="font-size:12.5px;color:#4F7058">{@html fill(COPY.part2.step4.fixedStatSub)}</div>
        </div>
      </div>
      <div style="font-size:13px;color:#6B5442;margin-top:10px;text-align:center">{@html fill(trialsRun ? COPY.part2.step4.manyCaptionRun : COPY.part2.step4.manyCaptionEmpty)}</div>
    </div>
  </section>

  <!-- STEP 5 · SRM -->
  <section style="max-width:720px;margin:34px auto 0;padding:40px 22px 6px;border-top:1px solid rgba(52,34,26,.22)">
    <div class="ce-kick" style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-weight:700;color:{ACCENT_TEXT};letter-spacing:.04em;font-size:11px;margin-bottom:7px">{@html fill(COPY.part2.step5.pill)}</div>
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;letter-spacing:-.01em;font-size:clamp(21px,3.4vw,27px);color:#34221A;margin:0 0 10px;line-height:1.15">{@html fill(COPY.part2.step5.heading)}</h3>
    <p style="color:#6F5A45;font-size:15.5px;font-style:italic;line-height:1.6;margin:0 0 14px">{@html fill(COPY.part2.step5.why)}</p>
    <p style="color:#5C4A3C;font-size:16.5px;line-height:1.7;margin:0 0 18px">{@html fill(COPY.part2.step5.body)}</p>
    <div class="ce-srm">
      <div style="background:#fff;border:1px solid #E4D9C8;border-radius:14px;padding:18px 18px 16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span style="font-weight:800;font-family:Fraunces,Georgia,serif;font-weight:350;color:#34221A">{@html fill(COPY.part2.step5.healthyTitle)}</span><span style="font-size:12.5px;font-weight:800;color:#1F6E3A;background:#EAF4EC;border-radius:99px;padding:3px 10px">{@html fill(COPY.part2.step5.healthyBadge)}</span></div>
        <div style="display:flex;height:30px;border-radius:8px;overflow:hidden"><div style="width:50%;background:#6F4E37"></div><div style="width:50%;background:#C8A97E"></div></div>
      </div>
      <div style="background:#fff;border:1px solid #F3D3C4;border-radius:14px;padding:18px 18px 16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span style="font-weight:800;font-family:Fraunces,Georgia,serif;font-weight:350;color:#34221A">{@html fill(COPY.part2.step5.brokenTitle)}</span><span style="font-size:12.5px;font-weight:800;color:#C0392B;background:#FFF3EE;border-radius:99px;padding:3px 10px">{@html fill(COPY.part2.step5.brokenBadge)}</span></div>
        <div style="display:flex;height:30px;border-radius:8px;overflow:hidden"><div style="width:58%;background:#C0392B"></div><div style="width:42%;background:#E8B4A2"></div></div>
      </div>
    </div>
  </section>

  <!-- PART 2 RECAP (what each step contributed) -->
  <section style="max-width:720px;margin:0 auto;padding:46px 22px 10px">
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(22px,3.4vw,28px);color:#34221A;margin:0 0 6px">{@html fill(COPY.part2.recap.heading)}</h3>
    <p style="color:#5C4A3C;font-size:17px;margin:0 0 18px">{@html fill(COPY.part2.recap.intro)}</p>
    <div class="ce-recap-list">
      {#each COPY.part2.recap.items as r, i}
        <div style="border:1px solid #E4D9C8;border-radius:14px;overflow:hidden;background:#fff">
          <div style="background:#FAF5EC;padding:10px 16px;display:flex;align-items:center;gap:10px">
            <span class:num={isNum(`${i + 1}`)} style="width:24px;height:24px;border-radius:50%;background:{ACCENT_FILL};color:#fff;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:12px;display:inline-flex;align-items:center;justify-content:center;flex:none;font-variant-numeric:tabular-nums">{i + 1}</span>
            <span style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:15px;color:#34221A">{@html fill(r.step)}</span>
          </div>
          <div class="ce-recap-row">
            <div style="padding:12px 16px">
              <div style="font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#6E5A49;margin-bottom:4px">{@html fill(COPY.part2.recap.assessedLabel)}</div>
              <div style="font-size:14px;color:#5C4A3C;line-height:1.55">{@html fill(r.assessed)}</div>
            </div>
            <div class="ce-recap-told" style="padding:12px 16px">
              <div class="ce-kick" style="font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:{ACCENT_TEXT};margin-bottom:4px">{@html fill(COPY.part2.recap.toldLabel)}</div>
              <div style="font-size:14px;color:#4A3526;line-height:1.55">{@html fill(r.told)}</div>
            </div>
          </div>
        </div>
      {/each}
    </div>
  </section>

  <!-- PART 2 WRAP -->
  <section style="max-width:720px;margin:0 auto;padding:46px 22px 0">
    <h3 style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(22px,3.4vw,28px);color:#34221A;margin:0 0 6px">{@html fill(COPY.part2.wrap.heading)}</h3>
    <p style="color:#5C4A3C;font-size:17px;margin:0 0 0">{@html fill(COPY.part2.wrap.body)}</p>
  </section>

  <!-- CLOSING -->
  <section style="max-width:720px;margin:0 auto;padding:54px 22px 20px">
    <div class="ce-card" style="background:radial-gradient(120% 120% at 0% 0%, #6F4E37 0%, #4A2C2A 100%);border-radius:22px;padding:34px 30px;color:#FBF3E6">
      <div style="font-family:Fraunces,Georgia,serif;font-weight:350;font-size:clamp(22px,3.6vw,28px);line-height:1.18;color:#FBF3E6;margin-bottom:16px">{@html fill(COPY.recommendations.heading)}</div>
      <ol style="margin:0;padding:0;list-style:none;counter-reset:rec">
        {#each COPY.recommendations.items as rec, i}
        <li style="counter-increment:rec;position:relative;padding-left:42px;margin:{i === COPY.recommendations.items.length - 1 ? '0' : '0 0 16px'};color:#F0E2CE;font-size:16.5px;line-height:1.5">
          <span class:num={isNum(`${i + 1}`)} style="position:absolute;left:0;top:1px;width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,0.12);color:#fff;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:15px;text-align:center;line-height:28px;font-variant-numeric:tabular-nums">{i + 1}</span>
          <strong style="color:#fff">{@html fill(rec.lead)}</strong>{@html fill(rec.body)}
        </li>
        {/each}
      </ol>
    </div>
  </section>

  <!-- NEXT-CASE BAR -->
  <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:8px;padding:20px clamp(22px,4vw,44px);background:#F6EEE1;border-top:1px solid #E4D9C8">
    <span style="font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#6E5A49">{@html fill(COPY.record.nextLabel)}</span>
    <a href="/projects/running-ai-like-a-workforce" style="text-decoration:none;font-family:Fraunces,Georgia,serif;font-weight:350;font-size:14px;color:#FBF3E6;background:#34221A;border-radius:50px;padding:9px 18px">{@html fill(COPY.record.nextTitle)}</a>
    <a href="/" style="margin-left:auto;text-decoration:none;font-family:Fraunces,Georgia,serif;text-transform:uppercase;letter-spacing:.24em;font-size:11px;font-size:11px;color:{ACCENT_TEXT}">{@html fill(COPY.record.backToFlow)}</a>
  </div>

  <!-- FOOTER -->
  <footer style="padding:18px clamp(22px,4vw,44px) 26px;background:#F6EEE1;color:#6E5A49;font-size:13px">
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px">
      <span>{@html fill(COPY.footer.left)}</span>
      <span>{@html fill(COPY.footer.right)}</span>
    </div>
  </footer>

</div><!-- /sheet -->
</section>
</div><!-- /page -->

<style>
  /* the A/A rule results stack in one cell, so the box keeps the room of its longest state */
  .ce-reserve { display: grid; grid-template-columns: minmax(0, 1fr); }
  .ce-reserve > span { grid-area: 1 / 1; }
  .ce-reserve > span.idle { visibility: hidden; }
  .ce-d :global(h2) { font-weight: 300 !important; letter-spacing: -.02em !important; line-height: 1.08 !important; font-size: clamp(30px, 3.4vw, 46px) !important; text-wrap: balance; }
  .ce-d :global(h3) { font-weight: 350 !important; letter-spacing: -.015em !important; font-size: clamp(24px, 2.4vw, 32px) !important; line-height: 1.15 !important; }
  .ce-d :global(svg text) { font-family: Fraunces, Georgia, serif !important; }
  .ce-d :global(.num), .ce-d :global(svg text.num) { font-family: 'Space Mono', ui-monospace, monospace !important; letter-spacing: -.01em !important; }
  /* pill buttons with a hairline and the home page's slow ease */
  .ce-d :global(button), .ce-d :global(a[href^="#"]:not(.down)) { border-radius: 999px !important; font-family: Fraunces, Georgia, serif !important; font-weight: 400 !important; letter-spacing: 0 !important; padding: 11px 22px !important; transition: transform .7s cubic-bezier(.16,1,.3,1), box-shadow .7s cubic-bezier(.16,1,.3,1), background-color .7s cubic-bezier(.16,1,.3,1) !important; }
  .ce-d :global(button:hover), .ce-d :global(a[href^="#"]:not(.down):hover) { transform: translateY(-2px); }
  /* cards: hairline, 14px, long soft shadow */
  .ce-card { border-radius: 14px !important; border-color: rgba(52,34,26,.14) !important; box-shadow: 0 24px 46px -26px rgba(52,34,26,.28) !important; }
  .ce-card.ce-card-hi { border-color: #2F8F4E !important; }
  /* details strip (as on the AI Exec Assistant page), in Cafezinho's palette:
     small-caps label in muted espresso over the value, a hairline above each */
  .ce-facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px 32px; margin: 0; padding: 0; }
  .ce-fact { margin: 0; padding-top: 12px; border-top: 1px solid rgba(52,34,26,.16); }
  .ce-fact dt { font-family: Fraunces, Georgia, serif; font-variant-caps: all-small-caps; font-size: 16px; font-weight: 600; letter-spacing: .1em; color: #6B5442; margin: 0 0 4px; }
  .ce-fact dd { margin: 0; font-family: Fraunces, Georgia, serif; font-size: 17px; line-height: 1.35; color: #34221A; }
  @media (max-width: 640px) { .ce-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 22px; } }
  /* kicker labels: a green dot before the label */
  .ce-kick { display: flex !important; align-items: center; gap: 10px; }
  .ce-kick::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: #2F8F4E; flex: none; }

  /* keyframes must be -global- or Svelte scopes/renames them and the inline `animation:` refs break */
  @keyframes -global-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
  @keyframes -global-steam { 0% { transform: translateY(2px); opacity: 0; } 30% { opacity: .55; } 100% { transform: translateY(-16px); opacity: 0; } }
  @keyframes -global-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
  .ce-pose { display: block; flex: none; height: 120px; width: auto; }
  @media (max-width: 560px) { .ce-pose { height: 92px; } }
  .ce-range { width: 100%; height: 26px; cursor: pointer; }
  .ce-about summary::-webkit-details-marker { display: none; }
  .ce-about .ce-chev { transition: transform .2s; }
  .ce-about[open] .ce-chev { transform: rotate(180deg); }
  .ce-aboutgrid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin: 14px 0; }
  @media (min-width: 560px) { .ce-aboutgrid { grid-template-columns: repeat(3, 1fr); } }
  .ce-nav { display: none; }
  .ce-fxlabel { display: none; }
  @media (min-width: 560px) { .ce-fxlabel { display: inline; } }
  .ce-idea { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start; }
  .ce-readouts { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
  .ce-tiers { display: grid; grid-template-columns: 1fr; gap: 14px; }
  .ce-srm { display: grid; grid-template-columns: 1fr; gap: 14px; }
  .ce-segrow { display: grid; grid-template-columns: 1fr; }
  .ce-map { display: grid; grid-template-columns: 1fr; gap: 14px; }
  .ce-recap-list { display: flex; flex-direction: column; gap: 12px; }
  .ce-recap-row { display: grid; grid-template-columns: 1fr; }
  .ce-recap-told { border-top: 1px solid #F0E7D8; }
  @media (min-width: 560px) {
    .ce-readouts { grid-template-columns: repeat(4, 1fr); }
    .ce-srm { grid-template-columns: 1fr 1fr; }
    .ce-segrow { grid-template-columns: 1.1fr 1.4fr 94px; }
    .ce-recap-row { grid-template-columns: 1fr 1fr; }
    .ce-recap-told { border-top: none; border-left: 1px solid #F0E7D8; }
  }
  @media (min-width: 720px) {
    .ce-nav { display: flex; }
    .ce-idea { grid-template-columns: 1fr 220px; gap: 34px; }
    .ce-tiers { grid-template-columns: repeat(3, 1fr); }
    .ce-map { grid-template-columns: repeat(3, 1fr); }
  }
  @media (prefers-reduced-motion: reduce) {
    :global(*) { animation: none !important; transition: none !important; }
  }
</style>

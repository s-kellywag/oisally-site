// ============================================================
// The Coffee Experiment — editable page copy
// ------------------------------------------------------------
// FOR THE EDITOR:
//   Edit the words freely. Do NOT touch anything in {{double-braces}} —
//   those are live, model-calculated numbers the page fills in for you.
//   Keep the quotes / commas / backticks intact. After editing, rebuild
//   the site to see your changes.
//
//   Tip: strings use backticks (`like this`) so apostrophes and quotes
//   are safe to type. Inline <strong>…</strong> and <em>…</em> are kept
//   on purpose — they bold / italicise the words on the page.
//
// Sections below follow the page from top to bottom.
// ============================================================

export const COPY = {
  // ---- sticky header ----
  header: {
    backAria: `Back to portfolio`,
    backLabel: `← Portfolio`,
    brand: `Cafezinho`,
    navPart1: `Part 1 · Price`,
    navPart2: `Part 2 · Test`,
    fxLabel: `FX illustrative`,
    curBRL: `R$ BRL`,
    curUSD: `US$ USD`,
  },

  record: {
    breadcrumb: `the record / projects / the coffee experiment`,
    heroKicker: `a pricing experiment, in two movements.`,
    // the details strip under the opening: Category over Value. Same words as the
    // old uppercase pills, now in normal case (the strip sets labels in small caps).
    chips: [
      { k: `Project`, v: `Pricing & A/B` },
      { k: `Method`, v: `Microeconomics + stats` },
      { k: `Status`, v: `Live` },
      { k: `When`, v: `2026` },
    ],
    receiptsLabel: `Receipts`,
    receipts: [
      { v: `{{baseline}}`, l: `profit-max price`, color: `#2F8F4E` },
      { v: `4 metrics`, l: `4 different “best” prices`, color: `#34221A` },
      { v: `~{{fpPeekStatic}}%`, l: `false positives if you peek`, color: `#C0392B` },
    ],
    nextLabel: `Next project`,
    nextTitle: `Running AI like a workforce →`,
    backToFlow: `↑ back to the flow`,
  },

  // ---- hero ----
  hero: {
    badge: `A pricing case study · ☕ café au point`,
    title: `The Coffee<br>Experiment`,
    lede: `How should <strong style="color:#fff">Cafezinho</strong>, a cute Brazilian coffee app, price its subscription? We find the profit-maximising price — then learn why measuring it is the hard part.`,
    ctaFind: `Find the price →`,
    ctaTrap: `The testing trap`,
  },

  // ---- preface (why I built this) ----
  preface: {
    eyebrow: `Why I built this`,
    heading: `My pricing class taught me how supply-and-demand curves set prices for physical commodities. I wanted to point those methods at software.`,
    para1: `In the microeconomics class of my Executive MBA, we worked through the classics — demand curves, elasticity, the profit-maximising price. But every example was a physical thing: oil, aluminium, Apple Watches, physical units shipped. I’m a PM. I wanted to do two things the coursework didn’t: take those methods to a <strong style="color:#34221A">software product</strong>, and finally try <strong style="color:#34221A">A/B testing</strong> — a validation method I’d thought about for years and never actually run.`,
    para2: `So I made up an app to do it on. “Cafezinho” is a fictional app, which is exactly the point: with an invented product I can invent the data too, stress-test different scenarios, and still keep it grounded in reality.`,
    q1Label: `Q1`,
    q1: `How do textbook pricing methods actually apply to a software product?`,
    q2Label: `Q2`,
    q2: `How would you design and use an A/B test to validate the price you chose?`,
    signoff: `Fictional app, illustrative numbers, real method. I’m working in the open — every figure here is one I’d defend or revise out loud. — Sally`,
  },

  // ---- the one idea ----
  oneIdea: {
    eyebrow: `The one idea`,
    heading: `One price isn't an answer. It's a point on a curve.`,
    body: `Cafezinho sells a monthly subscription. Charge too little and they leave money in the tip jar; charge too much and customers walk. Somewhere between free and absurd sits a price that does the most work. <strong>Part 1</strong> finds it. <strong>Part 2</strong> asks the harder question: once you have a candidate price, how would you even <em>test</em> whether it's better — and can a business this size support that test yet?`,
  },

  // ---- the map (how this case works) ----
  map: {
    eyebrow: `The through-line`,
    heading: `One founder's question, answered in three moves`,
    intro: `The founder wants to jump the price from {{currentPrice}} to {{founderPrice}}. Before I touch a slider or run a test, I work through three questions in order — price first, then whether a premium tier earns its build, then whether any of it can be proven with an experiment. Here's the path, and where each move lives on the page. Move 1 spans most of Part 1, move 2 is the Roaster question that closes it, and move 3 is all of Part 2.`,
    // one card per move — paired by index; each has a title, one line, and a Part tag
    steps: [
      {
        title: `Find the price that does the most work`,
        points: [
          { label: `Goal`, text: `the paid tier's <em>profit-maximising</em> price — then tuned by segment` },
          { label: `Method`, text: `fit the demand curve, then marginal revenue = marginal cost` },
        ],
        tag: `Part 1`,
      },
      {
        title: `Weigh whether a premium tier is worth building`,
        points: [
          { label: `Key question`, text: `is a premium "Roaster" tier worth building?` },
          { label: `The test`, text: `whether the extra contribution ever repays the one-time build` },
        ],
        tag: `Part 1`,
      },
      {
        title: `Establish whether this case can even be A/B tested`,
        points: [
          { label: `Why`, text: `Part 1's demand curve was estimated; in real life you <em>measure</em> it — usually an A/B test` },
          { label: `Key question`, text: `can Cafezinho's traffic even see the effect?` },
        ],
        tag: `Part 2`,
      },
    ],
  },

  // ---- about Cafezinho (disclosure) ----
  about: {
    summary: `Meet Cafezinho — the setup behind the numbers`,
    whatIs: `<strong>What it is.</strong> A cute Brazilian coffee app (iOS &amp; Android). The free <strong>Beans Log</strong> lets you track the beans you've bought, rate them, and remember what worked. The subscription unlocks the <strong>Recipe Suggester</strong> — a weekly "dial-in" (grind, dose, water, time) tuned to the exact beans and gear you own.`,
    freeTitle: `Free · Beans Log`,
    freeDesc: `Track &amp; rate the beans you buy. Fills the funnel; costs almost nothing to run.`,
    paidTitle: `{{currentPrice}}/mo · Recipe Suggester`,
    paidDesc: `Weekly dial-in recipes + everything in Free. This paid upgrade is what we're pricing.`,
    // headline stats grid — value (.v) + label (.l). Values left as text labels here.
    stats: [
      { v: `~9,000`, l: `free users` },
      { v: `~720`, l: `paying subscribers` },
      { v: `{{currentPrice}}`, l: `current price / mo` },
      { v: `~8%`, l: `paywall conversion` },
      { v: `~6% / mo`, l: `subscribers cancel` },
      { v: `one flat price`, l: `no tiers or discounts yet` },
    ],
    costs: `<strong>Costs.</strong> ≈ {{mc}} per subscriber each month (payment fees + servers + recipe content), plus ≈ {{fc}} / month fixed (hosting, tools, the founder's time). Fixed cost doesn't move the best price — it just decides whether Cafezinho is in the black.`,
    question: `<strong>The question.</strong> The founder thinks {{currentPrice}} is too low and wants to jump to {{founderPrice}}. Is that right — and how would you ever <em>prove</em> it? That's what the rest of this page works out.`,
    footnote: `All figures illustrative; the pricing results below are computed from this setup.`,
  },

  // ---- Part 1 divider + steps ----
  part1: {
    eyebrow: `Part 1`,
    heading: `Find the price`,
    steps: [
      `Model the demand curve`,
      `Find the one best price`,
      `Pressure-test with elasticity`,
      `Tune by segment`,
      `Weigh the Roaster build`,
    ],
  },

  // ---- price explorer ----
  explorer: {
    intro: `We're setting the price of Cafezinho's paid tier — the Recipe Suggester — and optimising for one thing: <strong>monthly profit</strong>. Drag the price. Four business metrics move at once — and they don't agree on where the peak is.`,
    // metric tab labels (also used as chart axis / readout labels)
    tabConversion: `Conversion`,
    tabRevenue: `Total revenue`,
    tabProfit: `Total profit`,
    tabPps: `Profit / sub`,
    chartAria: `{{metricLabel}} versus monthly price; optimum near {{metricPeak}}`,
    yAxisConversion: `Conversion (%)`,
    yAxisMoneySuffix: `/mo)`, // shown as: <metric label> (<R$|US$><yAxisMoneySuffix>
    axisX: `Monthly price`,
    optimumSuffix: ` optimum`,
    sliderLabel: `Monthly price`,
    sliderValuetextSuffix: ` per month`,
    // readout card labels
    roConversion: `Conversion`,
    roRevenue: `Revenue`,
    roProfit: `Profit`,
    roPps: `Profit / sub`,
    elasticHere: `Price elasticity here`,
    elasticAside: `profit-max always sits in the elastic zone`,
    modelNote: `Demand model is illustrative — linear demand, marginal cost {{mc}}/sub.`,
    churnNote: `<strong>Held constant here: churn.</strong> Every figure is <em>per month</em>. The real prize is <strong>lifetime value (LTV)</strong> — a higher price that nudges up cancellations can win this month yet lose over a customer's life as they get tired of paying. We've kept this to a single-month view on purpose. Including churn → LTV is the next layer of modelling, and beyond the scope of this case study.`,
  },

  // ---- four metrics, four answers ----
  fourMetrics: {
    heading: `Four metrics. Four different "best" prices.`,
    intro: `Each metric peaks somewhere else on the same curve. Picking which one to chase is a leadership call — not something the maths decides for you.`,
    chartAria: `Four business metrics peak at different prices: conversion at the lowest price, margin per sub at the highest, revenue and total profit in between.`,
    axisX: `Monthly price →`,
    // ruler row labels (paired with peakRows in the component)
    rowConversion: `Conversion`,
    rowRevenue: `Revenue`,
    rowProfit: `Profit`,
    rowPps: `Profit / sub`,
    takeaway: `Maximise <strong>conversion</strong> and you let consumers keep their surplus. Maximise <strong>profit-per-sub</strong> and you price everyone out. The most interesting for our business case — revenue and total profit — live close together but <em>not</em> at the same place.`,
  },

  // ---- elasticity curve ----
  elasticity: {
    heading: `Elasticity: how hard does demand push back?`,
    intro: `Below the unit-elastic line (E = 1), a price rise grows revenue. Above it, customers flee faster than price climbs. The profit peak always lands in the <strong>elastic</strong> region — to the right of E = 1.`,
    chartAria: `Price elasticity versus price; unit-elastic at {{revMaxPrice}}; at the current price elasticity is {{elasVal}} ({{elasState}})`,
    yAxis: `Elasticity |E|`,
    bandInelastic: `Inelastic`,
    bandElastic: `Elastic`,
    unitLine: `E = 1 · unit elastic · {{revMaxPrice}}`,
    caption: `The brown dot is elasticity at <strong style="color:#34221A">your</strong> price — it lands on the red E = 1 line only at the revenue-max price ({{revMaxPrice}}). Now: <strong style="color:#34221A">{{price}}</strong> → E = <strong style="color:#34221A">{{elasVal}}</strong> ({{elasState}}). And because a positive marginal cost pushes the profit peak past the revenue peak, it sits to the right of E = 1, out in the elastic zone, at {{baseline}} and not the founder's {{founderPrice}}.`,
  },

  // ---- tier ladder ----
  tiers: {
    heading: `Don't pick one price. Build a menu.`,
    intro: `Once you've set the single best price (the baseline), layer a tiered menu on top of it. Different drinkers will pay different amounts; the menu lets willingness-to-pay <strong>self-select</strong>. You design the ladder, customers sort themselves. The top rung — a premium <strong>Roaster</strong> tier — isn't built yet; whether it's worth building is exactly the question the next section takes on.`,
    // per-tier text (name / badge / who) — paired with TIERS by index
    rows: [
      {
        name: `Free`,
        badge: ``,
        who: `Tasters & students. Costs nothing, fills the funnel.`,
      },
      {
        name: `Brew (Paid tier)`,
        badge: `✓ recommended`,
        who: `The everyday drinker — baseline paid tier, set to the profit-max price.`,
      },
      {
        name: `Roaster (Premium paid tier)`,
        badge: `not built yet`,
        who: `Café-pros who barely flinch at price — a premium tier that doesn’t exist yet.`,
      },
    ],
    freePriceLabel: `Free`,
  },

  // ---- roaster go / no-go ----
  gonogo: {
    summaryHeading: `Should Cafezinho build the Roaster tier?`,
    summary: `It looks like the café-pros' higher willingness-to-pay leaves money on the table on a higher tier, but should the founder build this right now? The short answer is: on the economics alone, it’s a long shot. The café-pro niche is small, so the extra contribution a premium tier earns is capped at about {{netNew}}/month — too thin to ever repay even a lean build. (A purely economic read: it assumes a lean, iterative build and leaves go-to-market and marketing out of the lens — either could shift the picture.)`,
    q1Payoff: `<strong>So, back to Q1</strong> — how do textbook pricing methods apply to a software product? Like this: with marginal cost near zero, the classic variable-cost test goes almost silent (every subscriber clears it by a mile), so the interesting decisions relocate — to the fixed and <em>avoidable</em> costs of what you choose to build, and to whether you can even measure that a price is better. The methods still hold; software just moves where the hard call lives.`,
    openButton: `Dive deeper: the full go / no-go ▾`,
    closeButton: `Hide the details ▴`,
    fullHeading: `The full go / no-go.`,
    note: `<strong>A note on method — and a thing I got wrong at first.</strong> Textbook pricing says ignore fixed and sunk costs, and for the price we do: the {{roasterPrice}} optimum comes purely from the {{mc}} <em>marginal</em> cost — no fixed cost moves it. But this tier doesn't exist yet! The question of “should we <em>build</em> this tier?” isn’t a pricing question, it’s an <strong>investment</strong> one. The rule I learned — does marginal revenue beat marginal cost? — governs <em>running</em> a line, and it ignores the line’s fixed cost because, once you’re committed to running, that cost is fixed and unavoidable at the margin. Roaster’s build cost is different: it isn’t committed at all — it’s <strong>avoidable</strong>, money we only spend if we say yes. Avoidable costs belong in the decision.`,
    software: `Software pushes this to an extreme. With marginal cost near zero, <em>every</em> subscriber clears the variable-cost test by a mile — so the whole decision collapses onto one question: <strong>does a thin incremental margin ever repay the upfront engineering?</strong>`,

    // STEP 1 — per-head margin
    step1Label: `What one café-pro is worth / month`,
    step1Price: `price`,
    step1Cost: `cost`,
    step1Margin: `margin · {{marginPct}}% of price`,

    // STEP 2 — whole-tier net-new contribution
    step2Label: `What the whole tier is worth / month`,
    step2Lead: `Going from the {{baseline}} Brew price up to {{roasterPrice}} — the café-pros’ own profit-max price, the same midpoint rule applied to their stickier demand (E ≈ 0.6) — earns more per head but sheds some of them: the ~20% café-pro slice of subscribers falls from ≈{{proBaseQty}} to ≈{{proOptQty}} as the price climbs. So the prize isn’t margin × today’s subscribers — it’s the segment’s total contribution at the new price, minus what they already pay on Brew:`,
    step2OnRoaster: `on Roaster · ≈{{proOptQty}} × {{margin}}`,
    step2OnBrew: `on Brew · ≈{{proBaseQty}} × {{brewMargin}}`,
    step2NetNew: `net new / mo`,

    step3: `Weighed against the avoidable build cost`,
    step3Decision: `the decision ↓`,

    // the two tests
    test1Heading: `Test 1 · variable cost ✓`,
    test1: `{{roasterPrice}} price against a {{mc}} cost → {{margin}} margin ({{marginPct}}%). Every café-pro clears its variable cost by ~{{clearMultiple}}× ({{roasterPrice}} ÷ {{mc}}). In software the marginal cost is so low this test can never say no — it tells us nothing.`,
    test2Heading: `Test 2 · fixed-cost recovery`,
    test2: `The real question is here — whether that {{netNew}}/mo ever repays the one-time build. That’s <strong>payback</strong> (worked out just below), and it’s where Roaster struggles.`,

    // how payback works
    paybackTitle: `How payback works`,
    paybackBody1: `<strong>Payback</strong> is how long the {{netNew}}/mo of net-new contribution takes to repay the one-time build of the Roaster tier. First, we cost the build in engineer-days: a build of <em>N</em> eng-days costs <em>N</em> × {{dayRate}} — the loaded day-rate of a market-average Brazilian engineer ({{grossMo}}/mo gross × {{cltLoading}} CLT loading ÷ {{workDays}} working days). So <strong>payback = N × {{dayRate}} ÷ {{netNew}}</strong> months.`,
    paybackBody2: `Flip it into a budget: a one-year payback means the build can cost at most one year of contribution — {{netNew}} × 12 ≈ <strong>{{netNewYr}}</strong> — which at {{dayRate}}/eng-day buys ≈ <strong>{{beDays12}} engineer-days</strong>. Stretch to two years ({{netNew}} × 24 ≈ {{netNew24}}) and it’s still only ≈ {{beDays24}}.`,

    // the build, in lean iterative slices
    slicesTitle: `The build, in valuable slices`,
    slicesPaybackCol: `payback*`,
    // per-slice text labels (paired with buildSlices by index)
    slices: [
      `MVP — first valuable slice`,
      `A deeper slice`,
      `A full, valuable tier`,
    ],
    sliceDaysSuffix: ` engineer-days`,
    sliceYrSuffix: ` yr`,
    breakEvenLabel: `Break-even for a 2-year payback`,
    breakEvenValue: `~{{beDays24}} engineer-days`,
    slicesFootnote: `* using the payback formula above (engineer-days × {{dayRate}} ÷ {{netNew}}/mo). Even the leanest slice (~{{mvpDays}} engineer-days ≈ {{mvpCost}}) overshoots the ≈{{beDays24}}-day budget a two-year payback allows.`,

    // verdict
    verdictHeading: `✕ On the economics alone, it’s a long shot.`,
    verdictBody: `Even the leanest MVP — ~{{mvpDays}} engineer-days, about {{mvpCost}} — takes ~{{mvpPayback}} years to repay, and a full tier closer to a decade with the current userbase size! The budget that repays inside a normal year or two is only the ≈{{beDays12}}–{{beDays24}} engineer-days worked out above. And the prize can’t grow past the segment — {{netNew}}/month, or {{netNew}} × 12 ≈ <strong>{{netNewYr}}/year</strong> — however fast or cheaply you build. Even AI-assisted development only shrinks the build; it can’t grow the market. The honest version: pair the features pros actually value with a growth plan to widen the userbase — that’s what could make this tier pay. And with more pros in the room, what today’s handful call valuable may well change.`,
    verdictCaveat: `The formal long-run bar is <em>incremental present value of contribution ≥ the avoidable build cost</em>; undiscounted payback is a conservative screen on it.`,
  },

  // ---- segments ----
  segments: {
    heading: `Discount the elastic. Hold the line on the inelastic.`,
    intro: `The single price is set — now the last move on pricing is to tune it per segment. Not every drinker reacts the same way. The rule of thumb: cut price where demand is springy, keep it where demand is sticky — always measured at the baseline you just set. (Notice the café-pros barely flinch — that stickiness is exactly what the Roaster build question turns on.)`,
    // per-segment text (name / desc / action) — paired with SEGMENTS by index
    rows: [
      { name: `Students`, desc: `Tight budgets, lots of options`, action: `Discount hard` },
      { name: `Hobbyists`, desc: `Care about coffee, price-aware`, action: `Hold near optimum` },
      { name: `Café-pros`, desc: `A work tool, not a treat`, action: `Keep price firm` },
    ],
    barSticky: `sticky`,
    barSpringy: `springy`,
    fence: `<strong>How do you give just students a lower price?</strong> You <strong>fence</strong> it — verify who qualifies (a student email or ID check, e.g. via a service like SheerID) so the discount reaches students only. Without a fence, a "student price" quietly becomes everyone's price and the segmentation collapses.`,
  },

  // ---- Part 2 divider + steps ----
  part2: {
    eyebrow: `Part 2`,
    heading: `Estimate that curve`,
    lede: `This demand curve was estimated. In real life you have to <em>measure</em> it — usually with an A/B test. Exploring how I'd run one, I worked through a five-step sequence — and found a common trap sitting inside it.`,

    // ---- the 5 steps, in order (pills at the top of Part 2) ----
    // Framed as a sequence: each step has to pass before the next earns the right to run.
    stepsIntro: `I work these five checks <strong>in order</strong>. Each one is a gate: it either earns the right to move to the next, or it tells me to stop. You don't power a test you haven't framed, you rehearse the plumbing with an A/A before a real A/B rides on it, the same A/A data then shows you exactly what peeking would fabricate, and you don't read a result whose split you never checked. One honest note: Cafezinho stops at the Step 2 gate today — so read Steps 3–5 as the playbook you'd run <em>once</em> traffic clears it, walked through here on A/A data so you can see how each check behaves.`,
    steps: [
      `Frame the hypothesis & metric`,
      `Power it — enough traffic?`,
      `Validate with an A/A test`,
      `Don't peek — pre-register`,
      `Check the split (SRM)`,
    ],

    // ============================================================
    // ONE consistent shape per step:
    //   pill    — the numbered label, echoes the pill list above verbatim
    //   heading — names the CHECK we run, as a question (never the outcome)
    //   why     — one line, up front: what the step protects + what breaks if you skip it
    //   body    — the working, plain language, verdict for Cafezinho
    //   (then the step's one interactive panel, if it has one)
    // ============================================================

    // ---- STEP 1 · Frame (no panel) ----
    step1: {
      pill: `Step 1 · Frame the hypothesis & metric`,
      heading: `What is the one effect this test must see?`,
      why: `Skip this and "did it work?" has four answers, not one — you end up keeping whichever metric flatters the result after the fact.`,
      body: `Before touching any data, I name the single effect the test has to detect and pin it to <strong>one primary metric</strong>. The move from {{currentPrice}} towards {{founderPrice}} implies paywall conversion falls from about 8% to about 5% — a <strong>three-percentage-point drop</strong>. That 3-point drop is the bar every step below is measured against: it's the effect the power check must be able to see, and the size of win peeking would fabricate on data where the true difference is actually zero.`,
    },

    // ---- STEP 2 · Power ----  (panel: today vs needed traffic bars)
    step2: {
      pill: `Step 2 · Power it — enough traffic?`,
      heading: `Can the test even see that 3-point drop?`,
      why: `I check power first for a blunt reason: <strong>a test that can't see the effect is worthless whatever it reports.</strong> Run it underpowered and a "no difference" result hasn't cleared the price — the test was simply blind. Trust that and you either ship a worse price believing it's safe, or you burn the whole experiment — and every later check earns you nothing, because they can't rescue a test that was blind from the start.`,
      body: `<strong>Power</strong> is the chance a test actually spots a real effect when one exists. At {{have}} visitors/arm this test reads at only <strong>~{{powerPct}}% power</strong> — it would <strong>miss that 3-point drop roughly four times in five</strong>. To reach the 80% power we want — at a two-sided α of 5% (95% confidence) — we'd need <strong>~{{need}} visitors/arm</strong> — about <strong>{{powerRatio}}× today's traffic</strong>. So for Cafezinho today: <strong>not testable</strong>.`,
      barTodayLabel: `Traffic today / arm`,
      barNeedLabel: `Traffic needed to run the test / arm — 80% power`,
      outro: `Once Cafezinho reaches ~{{need}}/arm, this exact test becomes trustworthy: 80% power, and a tight confidence interval instead of the noisy one you'd get today. <em>How</em> it grows to that traffic — marketing, growth, funnel work — is a separate plan, out of scope here.`,
    },

    // ---- STEP 3 · A/A test ----  (panel: live A/A sim + dual stopping rules + CI)
    step3: {
      pill: `Step 3 · Validate with an A/A test`,
      heading: `Is the instrumentation honest before a real A/B rides on it?`,
      why: `Skip the dress rehearsal and you can't tell a genuine A/B win from broken plumbing — you'd be trusting a result you never calibrated.`,
      body: `To pressure-test the setup honestly, we run an <strong>A/A test</strong> — two groups that get the <strong>exact same</strong> offer (same price, same everything). The true difference between them is <strong>zero by construction</strong>, so any "significant" result is a <strong>false alarm</strong>. Run it <em>before</em> any A/B and it's a dress rehearsal: with no real effect to chase, it tells you whether the instrumentation is honest. It catches broken plumbing and <strong>sample-ratio problems</strong> (the split-ratio gate below), and it <strong>calibrates your real-world false-positive rate</strong>. A clean A/A should call "no difference" about 95% of the time.`,
      aaNote: `<em>We start with an A/A, not an A/B: in an A/B, group B is a real change. Here both groups are identical — so we know the honest answer is "no difference", and can confirm the instrumentation is sound before a real A/B ever depends on it.</em>`,
      // interactive: press run, watch the days fill, then let both stopping rules judge the same data
      runButton: `▶ Run an A/A test`,
      rerunButton: `↻ Run it again`,
      runHint: `…then watch both stopping rules below judge the same data.`,
      dayLabel: `Day {{peekDay}} / 14`,
      collecting: `collecting…`,
      reachedN: `reached planned N`,
      armALabel: `Arm A · same offer`,
      armBLabel: `Arm B · same offer`,
      ciTitle: `95% CI for the difference (B − A)`,
      ciAria: `95 percent confidence interval for the B minus A difference; if it crosses the zero line, no real effect is detected.`,
      ciZero: `no difference (0)`,
      // stopping-rule card ① — the honest read is card ②; card ① is the trap the next step measures
      rule1Title: `① Peek &amp; stop`,
      rule1Empty: `—`,
      rule1Sig: `⚡ Declared a winner — a false alarm`,
      rule1Watching: `watching… not yet significant`,
      rule1Clean: `no false alarm this run`,
      rule1Sub: `stops the instant it looks significant`,
      // stopping-rule card ②
      rule2Title: `② Run to planned N`,
      rule2Empty: `—`,
      rule2Waiting: `waiting for Day 14…`,
      rule2Sig: `⚡ significant (the rare ~5%)`,
      rule2Clean: `✓ correctly: no effect`,
      rule2Sub: `judged once, at the end`,
      bridge: `Watch card ① — the tester who stops the moment it "looks significant." On a test with <em>no real effect</em>, it can still light up. That's not a fluke; it's the trap the next step measures.`,
    },

    // ---- STEP 4 · Peeking / pre-register ----  (panel: 200-trial false-positive block)
    step4: {
      pill: `Step 4 · Don't peek — pre-register`,
      heading: `Does stopping early manufacture false wins?`,
      why: `Peek at the numbers and stop the moment they look good, and you'll ship phantom wins — burning engineering time and momentum chasing "improvements" the full test would never have found.`,
      body: `That same A/A data exposes the trap. On a true null — no real effect anywhere — <strong>peeking</strong> means stopping the first time a result crosses "significant". Take one look and you carry the 5% error you signed up for; take many looks and each is a fresh roll at a false alarm, so they compound. Run it 200 times and that habit inflates the honest 5% rate to <strong>~{{fpPeekStatic}}%</strong>: more than one "win" in five is a mirage. The fix costs nothing — <strong>pre-register</strong> the sample size N and the primary metric up front, then read the result <strong>once</strong>, at planned N. Do that and the false-alarm rate stays right where it should: ~5%.`,
      manyHeading: `Now run it 200 times — on data with no real effect`,
      manyButton: `⟳ Run 200 A/A trials`,
      peekStatTitle: `Peek & stop on "significant"`,
      peekStatSub: `false positives — should be 5%`,
      fixedStatTitle: `Pre-register, check once at N`,
      fixedStatSub: `false positives — right on target`,
      manyCaptionEmpty: `No real difference exists — every "win" here is a false positive.`,
      // manyCaptionRun uses live tokens (trials + inflated rate) — only rendered after the sim runs
      manyCaptionRun: `Across {{trialsRun}} identical-arm trials. Peeking inflates a 5% error rate to ~{{fpPeek}}%.`,
    },

    // ---- STEP 5 · SRM ----  (panel: healthy vs broken split bars)
    step5: {
      pill: `Step 5 · Check the split (SRM)`,
      heading: `Did the 50/50 assignment actually arrive 50/50?`,
      why: `Skip this and a broken randomiser turns any "effect" you measure into an artefact of who landed where — not the price at all. A note on order: I teach it last because it's easiest to picture once the A/A has shown you a clean split — but on live data it's the first thing to check, before you read a single result.`,
      body: `<strong>Sample-ratio mismatch (SRM)</strong> is when a test you designed to split 50/50 arrives lopsided. It's the last gate before you read anything, because it protects every other result: if the wrong people landed in the wrong arm, the "effect" could just be broken randomisation or logging. A healthy ~50/50 split (left) means the plumbing held — read on. A skew like <strong>58/42</strong> on a 50/50 design (right) means something's broken: stop, fix the randomisation or logging, and re-run before you diagnose a single number.`,
      healthyTitle: `Healthy`,
      healthyBadge: `✓ 50 / 50`,
      brokenTitle: `Broken`,
      brokenBadge: `⚠ 58 / 42`,
    },

    // ---- per-step recap (what each step bought us) ----
    recap: {
      heading: `What each step bought us`,
      intro: `Five checks, in order — each one either earns the right to run the test or tells us to stop. Here's the ledger: what I checked at each step, and what it told me for Cafezinho.`,
      assessedLabel: `Checked`,
      toldLabel: `It told us`,
      // one row per Part 2 step — paired by index, 1:1 with the pills above
      items: [
        {
          step: `Step 1 · Frame the hypothesis & metric`,
          assessed: `Named the one effect the test must see, and pinned it to a single primary metric before looking at any data — so "did it work?" has one honest answer, not four.`,
          told: `The move from {{currentPrice}} towards {{founderPrice}} implies paywall conversion falls ~8% → ~5%: that three-percentage-point drop is the bar everything else is measured against.`,
        },
        {
          step: `Step 2 · Power it — enough traffic?`,
          assessed: `Asked whether Cafezinho even has the traffic to detect that three-point drop at 80% power and 95% confidence — the gate that decides whether a test is worth running at all.`,
          told: `Not close — at {{have}}/arm the test reads at ~{{powerPct}}% power and needs ~{{need}}/arm (~{{powerRatio}}× today's traffic). Today the test is effectively blind, so a "no difference" result would prove nothing.`,
        },
        {
          step: `Step 3 · Validate with an A/A test`,
          assessed: `Ran a dress rehearsal on a true null — two identical arms, where "no difference" is the answer by construction — to prove the instrumentation before a real A/B rides on it.`,
          told: `The 5% false-alarm rate we allow is the flip side of correctly calling "no difference" ~95% of the time at planned N. A clean A/A means a later A/B's "significant" is signal we can trust, not noise.`,
        },
        {
          step: `Step 4 · Don't peek — pre-register`,
          assessed: `Compared stopping the moment a result looks significant against reading once at a pre-declared N — measured live across 200 identical-arm trials.`,
          told: `Peeking inflates the 5% false-alarm rate to ~{{fpPeekStatic}}% (watch it happen in the sim above); read once at planned N and it stays ~5%. The fix is free — pre-register N and the metric, then read once.`,
        },
        {
          step: `Step 5 · Check the split (SRM)`,
          assessed: `Checked the 50/50 assignment actually arrived 50/50 — a test of the randomisation itself, not of the outcome.`,
          told: `A healthy ~50/50 means read on; a 58/42 skew means the randomisation or logging is broken and any "effect" is an artefact of who landed where. Clear this gate before you read any A/B result.`,
        },
      ],
    },

    // ---- wrap ----
    wrap: {
      heading: `So can Cafezinho just A/B its way to the price?`,
      body: `Not at today's size. The power check says the test is effectively blind until traffic grows ~{{powerRatio}}×, and even once it isn't, peeking would still manufacture false wins unless you pre-register and read once. The honest playbook: <strong>start from the modelled price</strong> (Part 1), <strong>roll it out to new sign-ups</strong> rather than secretly charging identical users two prices, <strong>pre-register</strong> what you'll measure, <strong>clear the SRM gate</strong>, and <strong>watch the guardrails</strong> — cancellations, refunds, lifetime value — over time. An experiment <em>supports</em> the decision; it rarely makes it for you.`,
    },
  },

  // ---- recommendations (closing) ----
  recommendations: {
    heading: `Recommendations for Cafezinho`,
    // each item: lead (bold opener) + body — paired by index in an ordered list
    items: [
      {
        lead: `Raise the price now.`,
        body: ` Move the paid tier off {{currentPrice}} and towards the profit-max {{baseline}} — the “Brew” baseline. The current price is simply leaving money on the table.`,
      },
      {
        lead: `Roll it out to new sign-ups carefully.`,
        body: ` Don’t charge existing users two different prices. Pre-register what you’ll watch, then track the guardrails — churn, refunds, lifetime value — for a few months before you call it.`,
      },
      {
        lead: `Hold Brew as the core tier; shelve Roaster.`,
        body: ` The build can’t pay for itself at today’s café-pro numbers — see the go/no-go above. It’s a someday-tier, not the main event.`,
      },
      {
        lead: `Don’t trust an A/B test yet.`,
        body: ` At today’s traffic it’s underpowered — it can’t see the effect. Decide from the model now, and revisit experimentation once growth gets you to roughly {{powerRatio}}× today’s traffic.`,
      },
    ],
  },

  // ---- footer ----
  footer: {
    left: `The Coffee Experiment · a Cafezinho case study · oisally.com`,
    right: `All figures illustrative · purple &amp; teal politely declined ☕`,
  },
};

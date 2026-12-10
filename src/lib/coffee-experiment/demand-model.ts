// ============================================================
// The Coffee Experiment — Cafezinho pricing model (LOCKED)
// Single source of truth for the demand model.
// Every price/number on the page must trace here + the test suite.
// Apple-safety: fictional coffee app — no Apple / Watch / device content.
// ============================================================

/** Illustrative FX for the BRL/USD switcher (set to live rate at publish). */
export const FX_BRL_PER_USD = 5.2;

/** Two measured price -> conversion points define the (linear) demand curve. */
export const ANCHORS = [
  { price: 14.9, conv: 0.08 },
  { price: 24.9, conv: 0.05 },
] as const;

/** Illustrative costs (Sally to finalise). MC is the only one that nudges P*. */
export const MC = 2.5; // variable cost per subscriber / month
export const FC = 4000; // fixed cost / month — does NOT affect the optimal price
export const BASE_M = 9000; // addressable base -> absolute subscriber counts

// conv(P) = A0 - B0*P  (share of the base that subscribes at price P)
export const B0 = (ANCHORS[0].conv - ANCHORS[1].conv) / (ANCHORS[1].price - ANCHORS[0].price);
export const A0 = ANCHORS[0].conv + B0 * ANCHORS[0].price;
export const CHOKE = A0 / B0; // price at which conversion hits zero

export const conv = (p: number): number => Math.max(0, A0 - B0 * p);
export const subscribers = (p: number): number => BASE_M * conv(p);
export const revenue = (p: number): number => p * subscribers(p);
export const variableCost = (p: number): number => MC * subscribers(p);
export const contribution = (p: number): number => (p - MC) * subscribers(p);
export const profit = (p: number): number => contribution(p) - FC;
export const profitPerSub = (p: number): number => {
  const q = subscribers(p);
  return q > 0 ? profit(p) / q : 0;
};
/** Contribution margin per subscriber (p - MC) — monotone in price; the
 *  "profit per sub" metric the explorer plots (matches the design's intent
 *  and avoids the fixed-cost-over-collapsing-Q artifact that profitPerSub has). */
export const marginPerSub = (p: number): number => Math.max(0, p - MC);
/** Point elasticity |E| = (dQ/dP)(P/Q). <1 inelastic, >1 elastic. */
export const elasticity = (p: number): number => {
  const q = conv(p);
  return q > 0 ? (B0 * p) / q : Infinity;
};

// --- Profit-maximizing single price, three equivalent ways (linear demand) ---

/** Generic linear-demand optimum: Q = A - B*P. Independent of scale (A,B). */
export function optimalPriceLinear(A: number, B: number, mc: number): number {
  const qStar = (A - B * mc) / 2; // MR = MC
  return (A - qStar) / B;
}
export const optimalPriceMRMC = (): number => optimalPriceLinear(BASE_M * A0, BASE_M * B0, MC);
export const optimalPriceMidpoint = (): number => (CHOKE + MC) / 2;
export const optimalPriceLerner = (): number => {
  const p = optimalPriceMidpoint();
  const e = elasticity(p);
  return (MC * e) / (e - 1);
};

/** STEP 1 — the "updated price baseline" the segmentation is built on top of. */
export const BASELINE_PRICE = optimalPriceMidpoint();
/** Revenue-maximizing price (ignores cost; E = 1). */
export const revenueMaxPrice = (): number => CHOKE / 2;

/** The four "pick the metric" objectives (each a function of price). */
export const METRICS = {
  conversion: conv,
  totalRevenue: revenue,
  totalProfit: profit,
  profitPerSub,
} as const;
export type MetricKey = keyof typeof METRICS;

/** Which of the candidate prices maximizes a given metric (the disagreement). */
export function bestPriceFor(metric: MetricKey, candidates: number[]): number {
  const f = METRICS[metric];
  return candidates.reduce((best, p) => (f(p) > f(best) ? p : best), candidates[0]);
}

// --- STEP 2 — segments, anchored ON the baseline (the professor's rule) ---

export interface Segment {
  name: string;
  share: number; // share of baseline subscribers
  elasticityAtBaseline: number; // |E| measured at the updated baseline price
}
export const SEGMENTS: Segment[] = [
  { name: 'Students', share: 0.3, elasticityAtBaseline: 2.8 },
  { name: 'Hobbyists', share: 0.5, elasticityAtBaseline: 1.13 },
  { name: 'Café-pros', share: 0.2, elasticityAtBaseline: 0.6 },
];

export interface SegmentResult {
  name: string;
  baselineQty: number;
  choke: number;
  slope: number;
  optimalPrice: number;
  qtyAtOptimum: number;
  contributionAtBaseline: number;
  contributionAtOptimum: number;
}

/** Re-optimize each segment with the SAME method, starting from the baseline. */
export function segmentResults(baseline: number = BASELINE_PRICE): SegmentResult[] {
  const q0total = subscribers(baseline);
  return SEGMENTS.map((s) => {
    const q0 = s.share * q0total;
    const e = s.elasticityAtBaseline;
    const slope = (e * q0) / baseline; // local slope to hit elasticity e at the baseline
    const choke = baseline * (1 + 1 / e); // implied WTP ceiling for the segment
    const optimalPrice = (choke + MC) / 2; // segment's own optimum (mid-point rule)
    const qtyAtOptimum = slope * (choke - optimalPrice);
    return {
      name: s.name,
      baselineQty: q0,
      choke,
      slope,
      optimalPrice,
      qtyAtOptimum,
      contributionAtBaseline: (baseline - MC) * q0,
      contributionAtOptimum: (optimalPrice - MC) * qtyAtOptimum,
    };
  });
}

/** Single-baseline-price vs segmented-on-top-of-baseline. */
export function segmentationLift(baseline: number = BASELINE_PRICE) {
  const r = segmentResults(baseline);
  const singlePriceContribution = r.reduce((s, x) => s + x.contributionAtBaseline, 0);
  const segmentedContribution = r.reduce((s, x) => s + x.contributionAtOptimum, 0);
  return {
    singlePriceContribution,
    segmentedContribution,
    liftPct: segmentedContribution / singlePriceContribution - 1,
  };
}

/** Go/no-go on the speculative Roaster (premium) tier. The extra monthly
 *  contribution it would earn — by capturing café-pros' higher willingness-to-pay
 *  vs leaving them on the Brew baseline — IS the cost ceiling: build it only if
 *  its monthly cost (maintenance + amortised build) stays under this number. */
export function roasterGoNoGo(baseline: number = BASELINE_PRICE) {
  const pro = segmentResults(baseline).find((s) => s.name === 'Café-pros')!;
  const upside = pro.contributionAtOptimum - pro.contributionAtBaseline;
  return { roasterPrice: pro.optimalPrice, upside, costCeiling: upside };
}

// --- Roaster BUILD decision (long-run / INVESTMENT view) ---
// Pricing uses only MC (above): fixed/sunk cost never moves the optimum.
// But "should we BUILD the tier?" is a long-run investment decision — the build
// is an AVOIDABLE fixed cost, weighed against the net-new monthly contribution it
// unlocks. The cost inputs below are a grounded estimate (market-average Brazilian
// engineer, fully loaded under CLT; a lean, iterative build scope) — they do
// NOT derive from the demand curve. The break-even and payback DO derive from it.

/** Fully-loaded cost of the market-average Brazilian engineer, per working day —
 *  gross × CLT loading ÷ working days. Components exported so the page can show the build-up. */
export const ENGINEER_GROSS_MONTHLY = 7500; // market-average BR dev, monthly gross (R$)
export const CLT_LOADING = 1.8;             // employer charges multiplier (INSS, FGTS, 13º, férias…)
export const WORKING_DAYS_PER_MONTH = 21;
export const LOADED_ENGINEER_DAY_RATE =
  (ENGINEER_GROSS_MONTHLY * CLT_LOADING) / WORKING_DAYS_PER_MONTH; // ≈ R$642.86
/** Lean, iterative build estimate for a "valuable and viable" Roaster tier, in
 *  ENGINEER-DAYS of effort — counted individually (no team / calendar assumption at
 *  this advisory stage). Valuable slices roughly at the 2- / 4- / 8-week marks. */
export const ROASTER_BUILD_DAYS = { mvp: 10, deepen: 20, full: 40 } as const;

/** Long-run go/no-go on BUILDING Roaster, on economics alone: does the net-new
 *  monthly contribution ever repay the avoidable build cost? Expressed in
 *  engineer-days. (Iterative dev, go-to-market and marketing are out of this lens.) */
export function roasterBuildEconomics(opts: { dayRate?: number } = {}) {
  const dayRate = opts.dayRate ?? LOADED_ENGINEER_DAY_RATE;
  const netMonthly = roasterGoNoGo().upside; // R$ net-new contribution / month
  /** Months for net contribution to repay a build of N engineer-days. */
  const paybackMonthsForDays = (days: number): number => (days * dayRate) / netMonthly;
  /** Build budget (engineer-days) that net contribution repays in N months. */
  const breakEvenDays = (months: number): number => (netMonthly * months) / dayRate;
  return {
    dayRate,
    netMonthly,
    /** Hard cap on the annual upside, set by the segment — not the build. */
    maxAnnualPrize: netMonthly * 12,
    paybackMonthsForDays,
    paybackMvpMonths: paybackMonthsForDays(ROASTER_BUILD_DAYS.mvp),
    paybackFullMonths: paybackMonthsForDays(ROASTER_BUILD_DAYS.full),
    breakEvenDays12: breakEvenDays(12),
    breakEvenDays24: breakEvenDays(24),
  };
}

// --- Course simulations ---

/** Fraction of a marginal-cost change passed through to price (linear demand => ~0.5). */
export function passThrough(newMC: number): number {
  const p1 = (CHOKE + MC) / 2;
  const p2 = (CHOKE + newMC) / 2;
  return (p2 - p1) / (newMC - MC);
}

export const toUSD = (brl: number): number => brl / FX_BRL_PER_USD;

import { describe, it, expect } from 'vitest';
import {
  conv,
  CHOKE,
  MC,
  BASE_M,
  A0,
  B0,
  elasticity,
  profit,
  BASELINE_PRICE,
  optimalPriceMRMC,
  optimalPriceMidpoint,
  optimalPriceLerner,
  optimalPriceLinear,
  revenueMaxPrice,
  bestPriceFor,
  segmentResults,
  segmentationLift,
  passThrough,
  toUSD,
  marginPerSub,
  roasterGoNoGo,
  roasterBuildEconomics,
  LOADED_ENGINEER_DAY_RATE,
  ROASTER_BUILD_DAYS,
} from '../demand-model';
import {
  pooledZTest,
  ciDiff,
  requiredSamplePerArm,
  powerAt,
  peekingFalsePositiveRate,
} from '../stats';

// candidate prices that appear in the case
const LOW = 14.9;
const HIGH = 24.9;

describe('demand curve', () => {
  it('passes through the two measured anchor points', () => {
    expect(conv(LOW)).toBeCloseTo(0.08, 6);
    expect(conv(HIGH)).toBeCloseTo(0.05, 6);
  });
  it('has the expected slope/intercept/choke', () => {
    expect(B0).toBeCloseTo(0.003, 6);
    expect(A0).toBeCloseTo(0.1247, 6);
    expect(CHOKE).toBeCloseTo(41.5667, 3);
  });
});

describe('profit-maximizing price — three methods agree', () => {
  it('MR=MC, mid-point and Lerner all land on R$22.03', () => {
    expect(optimalPriceMRMC()).toBeCloseTo(22.033, 2);
    expect(optimalPriceMidpoint()).toBeCloseTo(22.033, 2);
    expect(optimalPriceLerner()).toBeCloseTo(22.033, 2);
    expect(optimalPriceMRMC()).toBeCloseTo(optimalPriceMidpoint(), 6);
    expect(optimalPriceLerner()).toBeCloseTo(optimalPriceMidpoint(), 4);
  });
  it('revenue-max price (E=1) is R$20.78, below the profit optimum', () => {
    expect(revenueMaxPrice()).toBeCloseTo(20.783, 2);
    expect(revenueMaxPrice()).toBeLessThan(BASELINE_PRICE);
  });
  it('optimum is scale-independent (demand doubling does not move P*)', () => {
    const A = BASE_M * A0, B = BASE_M * B0;
    expect(optimalPriceLinear(2 * A, 2 * B, MC)).toBeCloseTo(optimalPriceLinear(A, B, MC), 6);
    expect(optimalPriceLinear(A, B, MC)).toBeCloseTo(BASELINE_PRICE, 6);
  });
});

describe('elasticity at the talking points', () => {
  it('inelastic at R$14.90, elastic at R$24.90, ~unit-ish at the optimum', () => {
    expect(elasticity(LOW)).toBeCloseTo(0.559, 2);
    expect(elasticity(HIGH)).toBeCloseTo(1.494, 2);
    expect(elasticity(BASELINE_PRICE)).toBeCloseTo(1.128, 2);
  });
});

describe('pick the metric — four metrics, three different best prices', () => {
  const candidates = [LOW, BASELINE_PRICE, HIGH];
  it('conversion prefers the low price', () => {
    expect(bestPriceFor('conversion', candidates)).toBeCloseTo(LOW, 6);
  });
  it('total revenue and total profit prefer the optimum', () => {
    expect(bestPriceFor('totalRevenue', candidates)).toBeCloseTo(BASELINE_PRICE, 6);
    expect(bestPriceFor('totalProfit', candidates)).toBeCloseTo(BASELINE_PRICE, 6);
  });
  it('profit per subscriber prefers the high price', () => {
    expect(bestPriceFor('profitPerSub', candidates)).toBeCloseTo(HIGH, 6);
  });
  it('profit figures match the published table', () => {
    expect(Math.round(profit(LOW))).toBe(4928);
    expect(Math.round(profit(BASELINE_PRICE))).toBe(6302);
    expect(Math.round(profit(HIGH))).toBe(6080);
  });
});

describe('costs & simulations', () => {
  it('doubling marginal cost passes through ~50% to price', () => {
    expect(passThrough(2 * MC)).toBeCloseTo(0.5, 6);
  });
});

describe('STEP 1 -> STEP 2: segment ON TOP of the updated baseline', () => {
  const r = segmentResults();
  const byName = Object.fromEntries(r.map((s) => [s.name, s]));
  it('segment optimal prices straddle the baseline (inverse-elasticity)', () => {
    expect(byName['Students'].optimalPrice).toBeCloseTo(16.2, 1);
    expect(byName['Hobbyists'].optimalPrice).toBeCloseTo(22.0, 1);
    expect(byName['Café-pros'].optimalPrice).toBeCloseTo(30.63, 1);
    // most elastic gets the discount, least elastic the premium
    expect(byName['Students'].optimalPrice).toBeLessThan(BASELINE_PRICE);
    expect(byName['Café-pros'].optimalPrice).toBeGreaterThan(BASELINE_PRICE);
  });
  it('single-price-at-baseline reconciles with Part 1, and segmenting lifts profit', () => {
    const lift = segmentationLift();
    expect(Math.round(lift.singlePriceContribution)).toBe(10302); // == Part 1 contribution
    expect(lift.segmentedContribution).toBeGreaterThan(lift.singlePriceContribution);
    expect(lift.liftPct).toBeCloseTo(0.087, 2);
  });
  it('Roaster go/no-go: cost ceiling ≈ R$212/mo (the café-pro upside)', () => {
    const g = roasterGoNoGo();
    expect(g.roasterPrice).toBeCloseTo(30.63, 1);
    expect(Math.round(g.upside)).toBeGreaterThan(180);
    expect(Math.round(g.upside)).toBeLessThan(245);
    expect(g.costCeiling).toBe(g.upside);
  });
  it('Roaster BUILD economics: even a lean MVP overshoots the break-even budget', () => {
    const b = roasterBuildEconomics();
    expect(b.dayRate).toBeCloseTo(LOADED_ENGINEER_DAY_RATE, 6);
    expect(b.netMonthly).toBeGreaterThan(205);
    expect(b.netMonthly).toBeLessThan(220);
    // the prize is capped by the small segment (~R$2,546/yr), regardless of build cost
    expect(Math.round(b.maxAnnualPrize)).toBeGreaterThan(2400);
    expect(Math.round(b.maxAnnualPrize)).toBeLessThan(2700);
    // a 1-yr payback funds ~4 engineer-days; a 2-yr ~8 — below even a ~10-day MVP
    expect(b.breakEvenDays12).toBeGreaterThan(3);
    expect(b.breakEvenDays12).toBeLessThan(5);
    expect(b.breakEvenDays24).toBeGreaterThan(7);
    expect(b.breakEvenDays24).toBeLessThan(9);
    expect(b.breakEvenDays24).toBeLessThan(ROASTER_BUILD_DAYS.mvp);
    // lean MVP ~2.5-yr payback; full valuable tier ~10-yr — a long shot on economics
    expect(b.paybackMvpMonths / 12).toBeGreaterThan(2);
    expect(b.paybackMvpMonths / 12).toBeLessThan(3);
    expect(b.paybackFullMonths / 12).toBeGreaterThan(8);
    expect(b.paybackFullMonths / 12).toBeLessThan(12);
    // payback helper is linear in engineer-days
    expect(b.paybackMonthsForDays(ROASTER_BUILD_DAYS.full)).toBeCloseTo(b.paybackFullMonths, 6);
  });
});

describe('experimentation stats (Part 2)', () => {
  it('needs ~1,060 per arm to detect 8%->5% at 80% power', () => {
    expect(requiredSamplePerArm(0.08, 0.05, 0.05, 0.8)).toBeCloseTo(1059, -1);
  });
  it('is ~7x underpowered at ~150 per arm (power ~18%)', () => {
    expect(powerAt(150, 0.08, 0.05)).toBeGreaterThan(0.15);
    expect(powerAt(150, 0.08, 0.05)).toBeLessThan(0.21);
  });
  it('two-proportion z-test + CI behave at the well-powered n', () => {
    const xA = Math.round(0.08 * 1060), xB = Math.round(0.05 * 1060);
    const { p } = pooledZTest(xA, 1060, xB, 1060);
    expect(p).toBeLessThan(0.05);
    const [lo, hi] = ciDiff(xA, 1060, xB, 1060);
    expect(hi).toBeLessThan(0); // excludes zero -> significant drop
    expect(lo).toBeGreaterThan(-0.06);
  });
  it('peeking inflates the false-positive rate with the number of looks', () => {
    // single fixed-horizon look ~ 5%
    expect(peekingFalsePositiveRate(200, 1, 0.08, 2000)).toBeCloseTo(0.05, 1);
    // daily peeking over a two-week test (14 looks) ~ 22% (>1 in 5)
    const fpr14 = peekingFalsePositiveRate(200, 14, 0.08, 2000);
    expect(fpr14).toBeGreaterThan(0.17);
    expect(fpr14).toBeLessThan(0.27);
  });
});

describe('margin per sub (the explorer\'s 4th metric)', () => {
  it('is monotone in price and pushes toward the max price ("price everyone out")', () => {
    expect(marginPerSub(14.9)).toBeCloseTo(12.4, 2);
    expect(marginPerSub(24.9)).toBeCloseTo(22.4, 2);
    expect(marginPerSub(42)).toBeGreaterThan(marginPerSub(24.9));
  });
});

describe('peeking false-positive rate (the marquee A/A stat, as displayed)', () => {
  it('~5% at one fixed-horizon look; ~22% peeking over 14 daily checks', () => {
    const fixed = peekingFalsePositiveRate(1060, 1, 0.08, 400);
    expect(fixed).toBeGreaterThan(0.03);
    expect(fixed).toBeLessThan(0.08);
    const peek14 = peekingFalsePositiveRate(76, 14, 0.08, 400);
    expect(peek14).toBeGreaterThan(0.16);
    expect(peek14).toBeLessThan(0.28);
  });
});

describe('currency', () => {
  it('converts the baseline to ~US$4.24', () => {
    expect(toUSD(BASELINE_PRICE)).toBeCloseTo(4.24, 2);
  });
});

// ============================================================
// The Coffee Experiment — experimentation statistics (Part 2)
// Pure + deterministic (seeded RNG) so the page is reproducible and testable.
// ============================================================

// --- normal helpers ---------------------------------------------------------

/** erfc for x >= 0 (Abramowitz & Stegun 7.1.26, ~1e-7 abs error). */
function erfcPos(x: number): number {
  const t = 1 / (1 + 0.3275911 * x);
  const y =
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
    t;
  return y * Math.exp(-x * x);
}
/** erfc valid for all x. */
function erfc(x: number): number {
  return x >= 0 ? erfcPos(x) : 2 - erfcPos(-x);
}
/** Standard normal CDF. */
export function normCdf(x: number): number {
  return 0.5 * erfc(-x / Math.SQRT2);
}
/** Inverse standard normal CDF (Acklam's rational approximation). */
export function invNorm(p: number): number {
  if (p <= 0 || p >= 1) throw new Error('invNorm domain (0,1)');
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const plow = 0.02425, phigh = 1 - plow;
  let q: number, r: number;
  if (p < plow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > phigh) {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  q = p - 0.5;
  r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// --- two-proportion test + power -------------------------------------------

export interface ZResult { z: number; p: number }
/** Pooled two-proportion z-test; returns the two-sided p-value. */
export function pooledZTest(xA: number, nA: number, xB: number, nB: number): ZResult {
  if (nA === 0 || nB === 0) return { z: 0, p: 1 };
  const pA = xA / nA, pB = xB / nB, pp = (xA + xB) / (nA + nB);
  const se = Math.sqrt(pp * (1 - pp) * (1 / nA + 1 / nB));
  if (se === 0) return { z: 0, p: 1 };
  const z = (pB - pA) / se;
  return { z, p: erfc(Math.abs(z) / Math.SQRT2) };
}

/** 95% CI (unpooled) for the difference pB - pA, in proportion points. */
export function ciDiff(xA: number, nA: number, xB: number, nB: number, z = 1.959964): [number, number] {
  const pA = xA / nA, pB = xB / nB;
  const se = Math.sqrt((pA * (1 - pA)) / nA + (pB * (1 - pB)) / nB);
  const d = pB - pA;
  return [d - z * se, d + z * se];
}

/** Per-arm sample size to detect p1->p2 at two-sided alpha and given power. */
export function requiredSamplePerArm(p1: number, p2: number, alpha = 0.05, power = 0.8): number {
  const za = invNorm(1 - alpha / 2);
  const zb = invNorm(power);
  const pbar = (p1 + p2) / 2;
  const num = za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
  return (num * num) / (p1 - p2) ** 2;
}

/** Power of a two-proportion test at per-arm n (normal approximation). */
export function powerAt(n: number, p1: number, p2: number, alpha = 0.05): number {
  const za = invNorm(1 - alpha / 2);
  const pbar = (p1 + p2) / 2;
  const seNull = Math.sqrt(2 * pbar * (1 - pbar));
  const seAlt = Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
  const zPow = (Math.abs(p1 - p2) * Math.sqrt(n) - za * seNull) / seAlt;
  return normCdf(zPow);
}

// --- seeded RNG + peeking simulation ---------------------------------------

/** Deterministic PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function binomial(n: number, p: number, rng: () => number): number {
  let k = 0;
  for (let i = 0; i < n; i++) if (rng() < p) k++;
  return k;
}

/**
 * Under a TRUE NULL (both arms convert at p0), the false-positive rate of
 * "stop the first time p < 0.05" — as a function of the NUMBER OF LOOKS.
 * perLook should be large enough that each look's z-test is valid, so this
 * isolates peeking inflation (not small-sample invalidity).
 */
export function peekingFalsePositiveRate(
  perLook: number,
  looks: number,
  p0: number,
  trials: number,
  seed = 12345
): number {
  const rng = mulberry32(seed);
  let fp = 0;
  for (let t = 0; t < trials; t++) {
    let ca = 0, cb = 0, na = 0, nb = 0, hit = false;
    for (let k = 0; k < looks; k++) {
      ca += binomial(perLook, p0, rng);
      na += perLook;
      cb += binomial(perLook, p0, rng);
      nb += perLook;
      if (pooledZTest(ca, na, cb, nb).p < 0.05) {
        hit = true;
        break;
      }
    }
    if (hit) fp++;
  }
  return fp / trials;
}

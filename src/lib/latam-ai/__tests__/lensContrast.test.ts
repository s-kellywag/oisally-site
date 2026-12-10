import { describe, it, expect } from 'vitest';
import { LENS_PAIRS, lensSource } from '../lensContrast';

describe('U.S. lens vs Brazil contrast (version B)', () => {
  it('covers each of the six themes once', () => {
    expect(new Set(LENS_PAIRS.map((p) => p.theme)).size).toBe(6);
  });
  it('quotes every fragment verbatim from its own assumption, under the right theme', () => {
    for (const p of LENS_PAIRS) {
      const a = lensSource(p.assumptionId);
      expect(a, p.assumptionId).toBeDefined();
      expect(a!.theme).toBe(p.theme);
      expect(a!.usAssumption).toContain(p.us);
      expect(a!.brazilComplication).toContain(p.brazil);
    }
  });
});

import { cities, CITY_LONLAT, mapAToLonLat } from '../hero';
describe('globe opening geography', () => {
  it('the map-A inverse puts every city anchor within 0.05° of its real coordinates', () => {
    for (const c of cities) {
      const [lon, lat] = mapAToLonLat(c.x, c.y);
      const [rl, rt] = CITY_LONLAT[c.name];
      expect(Math.abs(lon - rl)).toBeLessThan(0.05);
      expect(Math.abs(lat - rt)).toBeLessThan(0.05);
    }
  });
});

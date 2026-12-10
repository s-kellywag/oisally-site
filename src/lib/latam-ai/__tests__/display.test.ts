import { describe, it, expect } from 'vitest';
import {
  getDisplayDots,
  buildPositionedDots,
  assignMapPositions,
  GLOBAL_INSET,
  assignStackPositions,
  stackBands,
  dotKind,
  resolveDotRecord,
  dotMatchesFilters,
  aiCapabilityValues,
  dotStateAt,
  keyEntriesAt,
  clusterOffset,
  KEY_ENTRIES,
  STEPS,
  FINAL_STEP,
  STEP_DOTS_APPEAR,
  STEP_GHOSTS_REVEAL,
  STEP_COLOUR,
  STEP_STACK_VISIBLE,
  LAYER_FLIGHT_STEP,
  LAYER_ORDER,
  VIEWBOX,
  type DisplayDot,
} from '../display';
import { ecosystemNodes } from '../data';

const dots = getDisplayDots();
const positioned = buildPositionedDots();


describe('display mapping (approved figures)', () => {
  it('has exactly 72 unique dots', () => {
    expect(dots).toHaveLength(72);
    expect(new Set(dots.map((d) => d.id)).size).toBe(72);
  });

  it('layer counts match the approved dataset: 18 · 19 · 6 · 21 · 8', () => {
    const count = (l: string) => dots.filter((d) => d.layer === l).length;
    expect(count('content')).toBe(18);
    expect(count('dist')).toBe(19);
    expect(count('pay')).toBe(6);
    expect(count('ops')).toBe(21);
    expect(count('rights')).toBe(8);
  });

  it('has exactly the 5 approved ghosts, all on creator operations', () => {
    const ghosts = dots.filter((d) => d.ghost);
    expect(ghosts.map((g) => g.name).sort()).toEqual(
      ['Beacons', 'Bonsai', 'Creative Juice', 'Karat Financial', 'Stan Store'].sort(),
    );
    expect(ghosts.every((g) => g.layer === 'ops')).toBe(true);
  });

  it('has exactly 6 documented gaps, 3 of them on creator operations', () => {
    const gaps = dots.filter((d) => d.opportunity);
    expect(gaps).toHaveLength(6);
    expect(gaps.filter((g) => g.layer === 'ops')).toHaveLength(3);
  });

  it('58 of 72 dots are Brazilian; São Paulo is the largest single named cluster (11)', () => {
    const brazilGeos = [
      'Brazil — national',
      'São Paulo',
      'Rio',
      'Belo Horizonte',
      'Curitiba',
      'João Pessoa',
      'Northeast Brazil',
    ];
    expect(dots.filter((d) => brazilGeos.includes(d.geo))).toHaveLength(58);
    expect(dots.filter((d) => d.geo === 'São Paulo')).toHaveLength(11);
  });

  it('every member id resolves to a real ecosystem node, all 84 records covered exactly once', () => {
    const nodeIds = new Set(ecosystemNodes.map((n) => n.id));
    const allMembers = dots.flatMap((d) => d.members);
    expect(allMembers).toHaveLength(84);
    expect(new Set(allMembers).size).toBe(84);
    for (const m of allMembers) expect(nodeIds.has(m)).toBe(true);
  });

  it('WhatsApp and WhatsApp Business remain separate dots (Sally decision #1)', () => {
    const names = dots.map((d) => d.name);
    expect(names).toContain('WhatsApp');
    expect(names).toContain('WhatsApp Business');
  });

  it('the infoproduct family sits on Payments (Sally decision #2)', () => {
    const family = dots.filter((d) => d.infoproduct);
    expect(family.map((d) => d.name).sort()).toEqual(['Eduzz', 'Hotmart', 'Kiwify', 'Monetizze']);
    expect(family.every((d) => d.layer === 'pay')).toBe(true);
  });
});

// ── Geometry ──

describe('map positions', () => {
  const positions = assignMapPositions(dots);

  it('every dot gets a finite position inside the viewBox', () => {
    for (const d of dots) {
      const p = positions.get(d.id)!;
      expect(p).toBeDefined();
      expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(VIEWBOX.x);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(VIEWBOX.y);
    }
  });

  it('no two dots share the same position (co-located clusters are spread)', () => {
    const keys = dots.map((d) => {
      const p = positions.get(d.id)!;
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    });
    expect(new Set(keys).size).toBe(dots.length);
  });

  it('is deterministic', () => {
    const again = assignMapPositions(dots);
    for (const d of dots) {
      expect(again.get(d.id)).toEqual(positions.get(d.id));
    }
  });

  it('clusterOffset(0) is exactly in place — dots originate at their own location', () => {
    expect(clusterOffset(0)).toEqual({ x: 0, y: 0 });
  });

  it('Global dots sit in a tidy grid inside their framed inset, not a stray column', () => {
    const g = dots.filter((d) => d.geo === 'Global').map((d) => positions.get(d.id)!);
    expect(g.length).toBeGreaterThan(0);
    for (const p of g) {
      expect(p.x).toBeGreaterThan(GLOBAL_INSET.x);
      expect(p.x).toBeLessThan(GLOBAL_INSET.x + GLOBAL_INSET.width);
      expect(p.y).toBeGreaterThan(GLOBAL_INSET.y);
      expect(p.y).toBeLessThan(GLOBAL_INSET.y + GLOBAL_INSET.height);
    }
    expect(new Set(g.map((p) => p.y)).size).toBeLessThanOrEqual(Math.ceil(g.length / GLOBAL_INSET.cols));
  });

  it('handles an empty dot list without crashing', () => {
    expect(assignMapPositions([]).size).toBe(0);
  });

  it('parks unknown geographies at the viewBox centre instead of crashing', () => {
    const weird: DisplayDot = { ...dots[0], id: 'x-test', geo: 'Atlantis' };
    const p = assignMapPositions([weird]).get('x-test')!;
    expect(p).toEqual({ x: VIEWBOX.x / 2, y: VIEWBOX.y / 2 });
  });
});

describe('stack positions', () => {
  const positions = assignStackPositions(dots);
  const bands = stackBands(dots);

  it('every dot lands inside its own layer band', () => {
    for (const d of dots) {
      const p = positions.get(d.id)!;
      const band = bands.find((b) => b.layer === d.layer)!;
      expect(p.y).toBeGreaterThanOrEqual(band.y);
      expect(p.y).toBeLessThanOrEqual(band.y + band.height);
      expect(p.x).toBeGreaterThanOrEqual(band.x);
      expect(p.x).toBeLessThanOrEqual(band.x + band.width);
    }
  });

  it('no two dots share a stack slot', () => {
    const keys = dots.map((d) => {
      const p = positions.get(d.id)!;
      return `${p.x},${p.y}`;
    });
    expect(new Set(keys).size).toBe(dots.length);
  });

  it('band counts sum to 72 and match layer order', () => {
    expect(bands.map((b) => b.layer)).toEqual(LAYER_ORDER);
    expect(bands.reduce((s, b) => s + b.count, 0)).toBe(72);
  });

  it('handles an empty dot list without crashing', () => {
    expect(assignStackPositions([]).size).toBe(0);
    expect(stackBands([]).every((b) => b.count === 0)).toBe(true);
  });
});

// ── Kinds & records ──

describe('dot kinds and records', () => {
  it('every dot resolves to one of the four key kinds', () => {
    const kinds = new Set(dots.map((d) => dotKind(d)));
    for (const k of kinds) {
      expect(['platform', 'tool', 'institution', 'sector']).toContain(k);
    }
  });

  it('every dot record has member evidence and at least one field of substance', () => {
    for (const p of positioned) {
      const r = resolveDotRecord(p);
      expect(r.memberNodes.length).toBeGreaterThan(0);
      expect(r.memberNodes.length).toBe(p.members.length);
      expect(r.memberNodes[0].brazilSpecificRelevance).toBeTruthy();
    }
  });

  it('merged dots carry every member record behind one dot', () => {
    const hotmart = positioned.find((d) => d.id === 'hotmart')!;
    const r = resolveDotRecord(hotmart);
    expect(r.memberNodes).toHaveLength(3);
  });

  it('merged sources are deduped', () => {
    for (const p of positioned) {
      const r = resolveDotRecord(p);
      const ids = r.mergedSources.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

// ── Explorer filters ──

describe('explorer filters', () => {
  it('empty filters match everything', () => {
    expect(positioned.filter((d) => dotMatchesFilters(d, {}))).toHaveLength(72);
  });

  it('layer filter matches the approved counts', () => {
    expect(positioned.filter((d) => dotMatchesFilters(d, { layer: 'ops' }))).toHaveLength(21);
  });

  it('ghost and gap pseudo-kinds work', () => {
    expect(positioned.filter((d) => dotMatchesFilters(d, { kind: 'ghost' }))).toHaveLength(5);
    expect(positioned.filter((d) => dotMatchesFilters(d, { kind: 'gap' }))).toHaveLength(6);
  });

  it('AI-capability filter cuts across layers (Sally decision #3)', () => {
    const values = aiCapabilityValues(positioned);
    expect(values.length).toBeGreaterThan(0);
    for (const v of values) {
      const matched = positioned.filter((d) => dotMatchesFilters(d, { ai: v }));
      expect(matched.length).toBeGreaterThan(0);
      expect(matched.every((d) => d.aiCapabilities.includes(v))).toBe(true);
    }
    // GenAI is not a shelf: at least one capability spans multiple layers
    const spanning = values.some(
      (v) =>
        new Set(positioned.filter((d) => d.aiCapabilities.includes(v)).map((d) => d.layer)).size > 1,
    );
    expect(spanning).toBe(true);
  });

  it('filters combine with AND logic', () => {
    const opsGhosts = positioned.filter((d) =>
      dotMatchesFilters(d, { layer: 'ops', kind: 'ghost' }),
    );
    expect(opsGhosts).toHaveLength(5);
    const payGhosts = positioned.filter((d) =>
      dotMatchesFilters(d, { layer: 'pay', kind: 'ghost' }),
    );
    expect(payGhosts).toHaveLength(0);
  });
});

// ── Narrative model: steps + key ──

describe('steps and the accumulating key', () => {
  it('has 5 map-prologue steps then 8 stack steps', () => {
    expect(STEPS).toHaveLength(13);
    expect(STEPS.filter((s) => s.phase === 'map')).toHaveLength(5);
    expect(STEPS.filter((s) => s.phase === 'stack')).toHaveLength(8);
    expect(STEPS.findIndex((s) => s.phase === 'stack')).toBe(5);
  });

  it('key entries arrive one at a time, in approved order 1→5, each exactly once', () => {
    const arrivals = STEPS.flatMap((s) => s.keyArrivals);
    expect(arrivals).toEqual([1, 2, 3, 4, 5]);
    expect(KEY_ENTRIES.map((k) => k.id)).toEqual([1, 2, 3, 4, 5]);
  });

  it('the key accumulates and the poster (final step) shows the full key', () => {
    expect(keyEntriesAt(0)).toHaveLength(0);
    for (let i = 1; i < STEPS.length; i++) {
      expect(keyEntriesAt(i).length).toBeGreaterThanOrEqual(keyEntriesAt(i - 1).length);
    }
    expect(keyEntriesAt(FINAL_STEP)).toHaveLength(5);
  });

  it('NO ENCODING BEFORE ITS KEY ENTRY (Sally binding note #3)', () => {
    const arrivalStep = (keyId: number) => STEPS.findIndex((s) => s.keyArrivals.includes(keyId));
    // dots (entry 1)
    expect(STEP_DOTS_APPEAR).toBeGreaterThanOrEqual(arrivalStep(1));
    // ghost styling (entry 2)
    expect(STEP_GHOSTS_REVEAL).toBeGreaterThanOrEqual(arrivalStep(2));
    // gap styling (entry 3) + colour (entry 4) both switch on at STEP_COLOUR
    expect(STEP_COLOUR).toBeGreaterThanOrEqual(arrivalStep(3));
    expect(STEP_COLOUR).toBeGreaterThanOrEqual(arrivalStep(4));
    // rows (entry 5): no layer flies before the stack (and its key row) exist
    expect(STEP_STACK_VISIBLE).toBeGreaterThanOrEqual(arrivalStep(5));
    for (const layer of LAYER_ORDER) {
      expect(LAYER_FLIGHT_STEP[layer]).toBeGreaterThanOrEqual(arrivalStep(5));
    }
  });

  it('per-step dot state honours the encoding contract for every dot at every step', () => {
    for (let step = 0; step < STEPS.length; step++) {
      const visibleKeyIds = new Set(keyEntriesAt(step).map((k) => k.id));
      for (const d of positioned) {
        const st = dotStateAt(step, d);
        if (st.visible) expect(visibleKeyIds.has(1)).toBe(true);
        if (st.ghostStyled) expect(visibleKeyIds.has(2)).toBe(true);
        if (st.gapStyled) expect(visibleKeyIds.has(3)).toBe(true);
        if (st.coloured) expect(visibleKeyIds.has(4)).toBe(true);
        if (st.atStack) expect(visibleKeyIds.has(5)).toBe(true);
      }
    }
  });

  it('dots fly layer by layer in narrative order: content → dist → pay → ops → rights', () => {
    expect(LAYER_FLIGHT_STEP.content).toBeLessThan(LAYER_FLIGHT_STEP.dist);
    expect(LAYER_FLIGHT_STEP.dist).toBeLessThan(LAYER_FLIGHT_STEP.pay);
    expect(LAYER_FLIGHT_STEP.pay).toBeLessThan(LAYER_FLIGHT_STEP.ops);
    expect(LAYER_FLIGHT_STEP.ops).toBeLessThan(LAYER_FLIGHT_STEP.rights);
  });

  it('at the final step every dot is visible, coloured, at the stack, and undimmed', () => {
    for (const d of positioned) {
      const st = dotStateAt(FINAL_STEP, d);
      expect(st.visible && st.coloured && st.atStack).toBe(true);
      expect(st.dimmed).toBe(false);
    }
  });

  it('the ops twist highlights exactly the 5 ghosts + 3 ops gaps', () => {
    const twist = STEPS.findIndex((s) => s.id === 's6');
    const highlighted = positioned.filter((d) => dotStateAt(twist, d).highlighted);
    expect(highlighted.filter((d) => d.ghost)).toHaveLength(5);
    expect(highlighted.filter((d) => d.opportunity)).toHaveLength(3);
    expect(highlighted).toHaveLength(8);
    expect(highlighted.every((d) => d.layer === 'ops')).toBe(true);
  });

  it('clamps out-of-range steps instead of crashing', () => {
    expect(() => dotStateAt(-5, positioned[0])).not.toThrow();
    expect(() => dotStateAt(99, positioned[0])).not.toThrow();
    expect(keyEntriesAt(99)).toHaveLength(5);
  });

  it('step copy carries the approved figures (72 / five / three / nineteen / 21 / six)', () => {
    const byId = Object.fromEntries(STEPS.map((s) => [s.id, s]));
    expect(byId.m2.body).toContain('58 of the 72');
    expect(byId.m2.body).toContain('eleven in São Paulo');
    expect(byId.s3.body).toContain('Nineteen marks');
    expect(byId.s4.title).toContain('six marks');
    expect(byId.s5.body).toContain('21 marks');
    expect(byId.s6.body).toContain('Five are built for U.S. infrastructure');
    expect(byId.s6.body).toContain('three are documented gaps');
    expect(KEY_ENTRIES[0].text).toContain('72 in total');
    expect(KEY_ENTRIES[2].text).toContain('Six of them');
  });
});

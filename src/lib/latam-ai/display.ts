
import type { EcosystemNode, Source } from '../../types/latam-ai';
import { ecosystemNodes, sources } from './data';
import displayMappingData from '../../../reference/latam-ai-display-mapping.json';
import anchorsData from '../../assets/latam-ai/latam-map-anchors.json';

// -- Types ----------------------------------------------------

export type LayerId = 'content' | 'dist' | 'pay' | 'ops' | 'rights';
export type DotKind = 'platform' | 'tool' | 'institution' | 'sector';

export interface DisplayDot {
  id: string;
  name: string;
  members: string[];
  layer: LayerId;
  geo: string;
  ghost: boolean;
  opportunity: boolean;
  infoproduct: boolean;
  annotation?: string;
}

export interface Pt {
  x: number;
  y: number;
}

/** A display dot with everything the island needs precomputed. */
export interface PositionedDot extends DisplayDot {
  kind: DotKind;
  mapPos: Pt;
  stackPos: Pt;
  aiCapabilities: string[];
}

export interface DotRecord {
  dot: PositionedDot;
  memberNodes: EcosystemNode[];
  mergedSources: Source[];
}

// -- Constants ------------------------------------------------

export const VIEWBOX: Pt = { x: 880, y: 1020 };

export const LAYER_ORDER: LayerId[] = ['content', 'dist', 'pay', 'ops', 'rights'];

export const LAYER_LABELS: Record<LayerId, string> = {
  content: 'Content generation',
  dist: 'Distribution & audience',
  pay: 'Payments',
  ops: 'Creator operations',
  rights: 'Rights & licensing',
};

export const KIND_LABELS: Record<DotKind, string> = {
  platform: 'Platform',
  tool: 'Tool / company',
  institution: 'Institution / policy',
  sector: 'Creative sector',
};

// Stack geometry (in viewBox units)
const STACK = {
  top: 128,
  bandHeight: 152,
  bandGap: 20,
  bandX: 48,
  bandWidth: VIEWBOX.x - 96,
  labelOffsetY: 34,
  gridTop: 64,
  gridX0: 96,
  gridDX: 62,
  gridDY: 46,
  gridCols: 12,
};

// -- Loading & validation -------------------------------------

const NODE_TYPE_TO_KIND: Record<string, DotKind> = {
  platform: 'platform',
  'monetization-rail': 'institution',
  tool: 'tool',
  company: 'tool',
  workflow: 'tool',
  opportunity: 'tool',
  institution: 'institution',
  policy: 'institution',
  'creative-sector': 'sector',
};

const nodeMap = new Map<string, EcosystemNode>(ecosystemNodes.map((n) => [n.id, n]));
const sourceMap = new Map<string, Source>(sources.map((s) => [s.id, s]));

export function getDisplayDots(): DisplayDot[] {
  return displayMappingData as DisplayDot[];
}

/** Kind (colour family) from the primary member's nodeType. */
export function dotKind(dot: DisplayDot): DotKind {
  const primary = nodeMap.get(dot.members[0]);
  if (!primary) return 'tool';
  return NODE_TYPE_TO_KIND[primary.nodeType] ?? 'tool';
}

// -- Map geometry ---------------------------------------------

interface PointAnchor {
  0: number;
  1: number;
}
interface ScatterAnchor {
  scatter: number[][];
}
interface EdgeAnchor {
  edge: string;
  x: number;
  y: number;
}
type Anchor = number[] | ScatterAnchor | EdgeAnchor;

const anchors = (anchorsData as { anchors: Record<string, Anchor> }).anchors;

/** Deterministic golden-angle cluster offsets so co-located dots never overlap. */
export function clusterOffset(k: number): Pt {
  if (k === 0) return { x: 0, y: 0 };
  const r = 7 * Math.sqrt(k + 1);
  const theta = k * 2.39996;
  return { x: r * Math.cos(theta), y: r * Math.sin(theta) };
}

/**
 * Assign every dot a map position. Dots originate (and animate) in place
 * at these coordinates — never from a canvas corner.
 * Deterministic: driven by display-mapping order.
 */
export function assignMapPositions(dots: DisplayDot[]): Map<string, Pt> {
  const positions = new Map<string, Pt>();
  const groupIndex = new Map<string, number>();
  let scatterIdx = 0;

  for (const dot of dots) {
    const anchor = anchors[dot.geo];
    if (!anchor) {
      // Unknown geo: park at viewBox centre rather than crash.
      positions.set(dot.id, { x: VIEWBOX.x / 2, y: VIEWBOX.y / 2 });
      continue;
    }
    if (Array.isArray(anchor)) {
      const k = groupIndex.get(dot.geo) ?? 0;
      groupIndex.set(dot.geo, k + 1);
      const off = clusterOffset(k);
      positions.set(dot.id, { x: anchor[0] + off.x, y: anchor[1] + off.y });
    } else if ('scatter' in anchor) {
      const pts = anchor.scatter;
      const p = pts[scatterIdx % pts.length];
      scatterIdx += 1;
      positions.set(dot.id, { x: p[0], y: p[1] });
    } else {
      // Off-map dots (ported from version A, c444307): a tidy grid inside a
      // framed inset under their label, never a stray column.
      const inset = insetFor(dot.geo);
      const key = inset ? inset.id : dot.geo;
      const k = groupIndex.get(key) ?? 0;
      groupIndex.set(key, k + 1);
      if (inset) {
        positions.set(dot.id, {
          x: inset.x + inset.pad + inset.dx / 2 + (k % inset.cols) * inset.dx,
          y: inset.y + inset.pad + inset.dy / 2 + Math.floor(k / inset.cols) * inset.dy,
        });
      } else {
        const off = clusterOffset(k);
        positions.set(dot.id, { x: anchor.x + off.x, y: anchor.y + off.y });
      }
    }
  }
  return positions;
}

/** Framed insets for the dots that live off the map (viewBox units, in open ocean). */
export interface Inset { id: string; geos: string[]; label: string; labelAnchor: 'start' | 'end'; x: number; y: number; cols: number; dx: number; dy: number; pad: number; width: number; height: number }
export const GLOBAL_INSET: Inset = { id: 'global', geos: ['Global'], label: 'Global — no single home', labelAnchor: 'end', x: 712, y: 192, cols: 4, dx: 34, dy: 30, pad: 4, width: 144, height: 68 };
export const INSETS: Inset[] = [
  GLOBAL_INSET,
  // in the Pacific, south-west of Mexico
  { id: 'us', geos: ['San Francisco (off-map)', 'Los Angeles (off-map)'], label: 'San Francisco · Los Angeles', labelAnchor: 'start', x: 40, y: 300, cols: 3, dx: 34, dy: 30, pad: 4, width: 110, height: 68 },
  // in the South Atlantic, east of Patagonia
  { id: 'mel', geos: ['Melbourne (off-map)'], label: 'Melbourne', labelAnchor: 'end', x: 752, y: 902, cols: 1, dx: 34, dy: 30, pad: 4, width: 42, height: 38 },
];
const insetFor = (geo: string) => INSETS.find((i) => i.geos.includes(geo));

// -- Stack geometry -------------------------------------------

export interface StackBand {
  layer: LayerId;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  count: number;
}

export function stackBands(dots: DisplayDot[]): StackBand[] {
  return LAYER_ORDER.map((layer, i) => ({
    layer,
    label: LAYER_LABELS[layer],
    x: STACK.bandX,
    y: STACK.top + i * (STACK.bandHeight + STACK.bandGap),
    width: STACK.bandWidth,
    height: STACK.bandHeight,
    count: dots.filter((d) => d.layer === layer).length,
  }));
}

/**
 * Assign every dot a stack position: a grid slot inside its layer band.
 * Within a layer, solid dots come first, then ghosts, then gaps — so the
 * ops-twist reads left-to-right.
 */
export function assignStackPositions(dots: DisplayDot[]): Map<string, Pt> {
  const positions = new Map<string, Pt>();
  const bands = stackBands(dots);
  for (const band of bands) {
    const layerDots = dots
      .filter((d) => d.layer === band.layer)
      .sort((a, b) => {
        const rank = (d: DisplayDot) => (d.opportunity ? 2 : d.ghost ? 1 : 0);
        return rank(a) - rank(b);
      });
    // rows sit centred in the space under the band's label (label to band foot)
    const rows = Math.ceil(layerDots.length / STACK.gridCols);
    const mid = band.y + (STACK.labelOffsetY + 14 + band.height) / 2;
    const firstRow = mid - ((rows - 1) * STACK.gridDY) / 2;
    layerDots.forEach((d, i) => {
      const col = i % STACK.gridCols;
      const row = Math.floor(i / STACK.gridCols);
      positions.set(d.id, {
        x: STACK.gridX0 + col * STACK.gridDX,
        y: firstRow + row * STACK.gridDY,
      });
    });
  }
  return positions;
}

// -- Full positioning pipeline --------------------------------

export function buildPositionedDots(dots: DisplayDot[] = getDisplayDots()): PositionedDot[] {
  const mapPos = assignMapPositions(dots);
  const stackPos = assignStackPositions(dots);
  return dots.map((d) => ({
    ...d,
    kind: dotKind(d),
    mapPos: mapPos.get(d.id) ?? { x: VIEWBOX.x / 2, y: VIEWBOX.y / 2 },
    stackPos: stackPos.get(d.id) ?? { x: VIEWBOX.x / 2, y: VIEWBOX.y / 2 },
    aiCapabilities: [
      ...new Set(
        d.members.flatMap((m) => nodeMap.get(m)?.aiCapability ?? []),
      ),
    ].sort(),
  }));
}

// -- Records (click-through) ----------------------------------

/** Full record behind a dot: every merged member's evidence + deduped sources. */
export function resolveDotRecord(dot: PositionedDot): DotRecord {
  const memberNodes = dot.members
    .map((id) => nodeMap.get(id))
    .filter((n): n is EcosystemNode => n !== undefined);
  const seen = new Set<string>();
  const mergedSources: Source[] = [];
  for (const n of memberNodes) {
    for (const sid of n.sourceIds ?? []) {
      if (seen.has(sid)) continue;
      seen.add(sid);
      const s = sourceMap.get(sid);
      if (s) mergedSources.push(s);
    }
  }
  return { dot, memberNodes, mergedSources };
}

// -- Explorer filters -----------------------------------------

export interface DotFilters {
  layer?: LayerId | null;
  kind?: DotKind | 'ghost' | 'gap' | null;
  ai?: string | null;
}

export function dotMatchesFilters(dot: PositionedDot, f: DotFilters): boolean {
  if (f.layer && dot.layer !== f.layer) return false;
  if (f.kind) {
    if (f.kind === 'ghost') {
      if (!dot.ghost) return false;
    } else if (f.kind === 'gap') {
      if (!dot.opportunity) return false;
    } else if (dot.kind !== f.kind) {
      return false;
    }
  }
  if (f.ai && !dot.aiCapabilities.includes(f.ai)) return false;
  return true;
}

export function aiCapabilityValues(dots: PositionedDot[]): string[] {
  return [...new Set(dots.flatMap((d) => d.aiCapabilities))].sort();
}


/** "How to read this" key entries — appear one at a time, in this order. */
export const KEY_ENTRIES: { id: number; glyph: 'dot' | 'ghost' | 'gap' | 'colour' | 'row'; text: string }[] = [
  {
    id: 1,
    glyph: 'dot',
    text: 'One dot = one real thing found in the research — 72 in total (duplicate records merged; every merged record’s evidence stays behind its dot).',
  },
  {
    id: 2,
    glyph: 'ghost',
    text: 'Dashed hollow dot = built outside Brazil, no local presence — no Pix, no BRL, no nota fiscal.',
  },
  {
    id: 3,
    glyph: 'gap',
    text: 'Pink dashed dot = a documented gap — nothing exists yet. Six of them.',
  },
  {
    id: 4,
    glyph: 'colour',
    text: 'Colour = what kind of thing it is: platform · tool/company · institution/policy · creative sector.',
  },
  {
    id: 5,
    glyph: 'row',
    text: 'Row = the layer of the creator business a thing lives in.',
  },
];

export interface StepDef {
  id: string;
  phase: 'map' | 'stack';
  title: string;
  body: string;
  /** Key entries that arrive on this step (in order). */
  keyArrivals: number[];
  /** Layer highlighted while this step is active (stack phase). */
  highlightLayer?: LayerId;
  /** Highlight the ghost dots (map phase geographic argument / ops twist). */
  highlightGhosts?: boolean;
  /** Highlight the gap dots (ops twist). */
  highlightGaps?: boolean;
}

export const STEPS: StepDef[] = [
  // ── Map prologue (5) ──
  {
    id: 'm1',
    phase: 'map',
    title: 'The terrain',
    body:
      'Not a metaphor — the actual map. The research recorded where every ecosystem node lives. Brazil is highlighted because that’s where the question lives. Every Latin American dot in this research is Brazilian — that’s the scope of the study, not of the region.',
    keyArrivals: [],
  },
  {
    id: 'm2',
    phase: 'map',
    title: 'Where the ecosystem sits',
    body:
      '58 of the 72 things are Brazilian — eleven in São Paulo alone, with Rio, Belo Horizonte, João Pessoa, and Curitiba on the map. This market is not hypothetical.',
    keyArrivals: [1],
  },
  {
    id: 'm3',
    phase: 'map',
    title: 'The geographic argument',
    body:
      'The tools built to run a creator business — contracts, banking, brand deals — live in San Francisco, and never crossed south. The bridge breaks on Pix, BRL, and the nota fiscal.',
    keyArrivals: [2],
    highlightGhosts: true,
  },
  {
    id: 'm4',
    phase: 'map',
    title: 'Colour arrives',
    body:
      'Now the dots take colour, and the key gains a row: colour = kind of thing. Every encoding on this page is introduced exactly once, exactly when it starts mattering.',
    keyArrivals: [3, 4],
  },
  {
    id: 'm5',
    phase: 'map',
    title: 'The map recedes',
    body:
      'Geography made its one argument. The map fades to a watermark and the same dots fly into the creator-business stack — the structural map that carries the rest of the story.',
    keyArrivals: [],
  },
  // ── Populated stack (8) ──
  {
    id: 's1',
    phase: 'stack',
    title: 'The premise',
    body:
      'Five layers make a creator business run. This diagram stays on screen for the whole story — every piece of evidence lands somewhere on it.',
    keyArrivals: [5],
  },
  {
    id: 's2',
    phase: 'stack',
    title: 'The surface fills first',
    body:
      'Content generation is served — CapCut, Canva, ChatGPT, in Portuguese, on mobile. This is where U.S. product intuition stops looking.',
    keyArrivals: [],
    highlightLayer: 'content',
  },
  {
    id: 's3',
    phase: 'stack',
    title: 'Distribution crowds in',
    body:
      'Nineteen marks — but not the U.S. version of the layer. WhatsApp is infrastructure here: broadcast lists, paid groups, 147M users, outside every algorithm.',
    keyArrivals: [],
    highlightLayer: 'dist',
  },
  {
    id: 's4',
    phase: 'stack',
    title: 'Payments: six marks, R$24.9T',
    body:
      'Pix, Open Finance, and the infoproduct platforms (plataformas de infoprodutos) — checkout and delivery for digital products. Selling a course is served; direct Pix and WhatsApp income still has no tooling at all.',
    keyArrivals: [],
    highlightLayer: 'pay',
  },
  {
    id: 's5',
    phase: 'stack',
    title: 'Operations looks… crowded?',
    body:
      '21 marks land on creator operations. At first glance, the layer looks served. Hold that thought.',
    keyArrivals: [],
    highlightLayer: 'ops',
  },
  {
    id: 's6',
    phase: 'stack',
    title: 'The twist',
    body:
      'Look again. Five are built for U.S. infrastructure — no BRL, no Pix, no nota fiscal — and three are documented gaps where nothing exists at all. What remains is fragmented pieces that don’t connect.',
    keyArrivals: [],
    highlightLayer: 'ops',
    highlightGhosts: true,
    highlightGaps: true,
  },
  {
    id: 's7',
    phase: 'stack',
    title: 'Rights close the map',
    body:
      'No fair-use equivalent, inalienable moral rights, ECAD. Architectural constraints, not fine print. The map is complete.',
    keyArrivals: [],
    highlightLayer: 'rights',
  },
  {
    id: 's8',
    phase: 'stack',
    title: 'Now it’s yours',
    body:
      'The full picture unlocks as the Explorer — filter, hover, click any dot for its full record. A new filter cuts across every layer: AI capability — see where GenAI actually lives in this market.',
    keyArrivals: [],
  },
];

export const FINAL_STEP = STEPS.length - 1;

// -- Step-state resolution ------------------------------------

// Step indexes where each encoding switches on (derived from keyArrivals —
// the "no encoding before its key entry" contract is enforced by tests).
const stepIndexOf = (id: string) => STEPS.findIndex((s) => s.id === id);
export const STEP_DOTS_APPEAR = stepIndexOf('m2');
export const STEP_GHOSTS_REVEAL = stepIndexOf('m3');
export const STEP_COLOUR = stepIndexOf('m4');
export const STEP_MAP_RECEDES = stepIndexOf('m5');
export const STEP_STACK_VISIBLE = stepIndexOf('s1');

/** First step at which a layer's dots sit on the stack (they fly layer by layer). */
export const LAYER_FLIGHT_STEP: Record<LayerId, number> = {
  content: stepIndexOf('s2'),
  dist: stepIndexOf('s3'),
  pay: stepIndexOf('s4'),
  ops: stepIndexOf('s5'),
  rights: stepIndexOf('s7'),
};

export interface DotVisual {
  visible: boolean;
  /** Ghost styling (dashed hollow) active. */
  ghostStyled: boolean;
  /** Gap styling (pink dashed) active. */
  gapStyled: boolean;
  /** Kind colour active. */
  coloured: boolean;
  /** Dot sits at its stack position (else map position). */
  atStack: boolean;
  highlighted: boolean;
  dimmed: boolean;
}

export function dotStateAt(step: number, dot: PositionedDot): DotVisual {
  const s = STEPS[Math.max(0, Math.min(step, FINAL_STEP))];
  const visible = step >= STEP_DOTS_APPEAR;
  const ghostStyled = dot.ghost && step >= STEP_GHOSTS_REVEAL;
  const gapStyled = dot.opportunity && step >= STEP_COLOUR;
  const coloured = step >= STEP_COLOUR;
  const atStack = step >= LAYER_FLIGHT_STEP[dot.layer];

  // Ghost/gap highlights are scoped to the step's layer when one is set
  // (the s6 twist highlights the 5 ghosts + the 3 ops gaps only).
  const inScope = !s.highlightLayer || dot.layer === s.highlightLayer;
  let highlighted = false;
  if (s.highlightGhosts && dot.ghost && inScope) highlighted = true;
  if (s.highlightGaps && dot.opportunity && inScope) highlighted = true;
  if (s.highlightLayer && !s.highlightGhosts && !s.highlightGaps && dot.layer === s.highlightLayer)
    highlighted = true;

  let dimmed = false;
  if (s.highlightLayer && dot.layer !== s.highlightLayer) dimmed = true;
  if ((s.highlightGhosts || s.highlightGaps) && s.phase === 'stack' && dot.layer === s.highlightLayer && !highlighted)
    dimmed = true;
  if (s.highlightGhosts && s.phase === 'map' && !dot.ghost) dimmed = true;
  if (step === FINAL_STEP) dimmed = false;

  return { visible, ghostStyled, gapStyled, coloured, atStack, highlighted, dimmed };
}

/** Key entries visible at a step (accumulating). */
export function keyEntriesAt(step: number): typeof KEY_ENTRIES {
  const arrived = new Set<number>();
  for (let i = 0; i <= Math.min(step, FINAL_STEP); i++) {
    for (const k of STEPS[i].keyArrivals) arrived.add(k);
  }
  return KEY_ENTRIES.filter((k) => arrived.has(k.id));
}

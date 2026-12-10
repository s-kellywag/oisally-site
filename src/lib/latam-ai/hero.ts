import mapMarkup from '../../assets/latam-ai/latam-map.svg?raw';
import anchorData from '../../assets/latam-ai/latam-map-anchors.json';
import { STEPS, buildPositionedDots, KIND_LABELS, type DotKind } from './display';

export const countries = [...mapMarkup.matchAll(/<path data-country="([^"]+)" d="([^"]+)"/g)].map((m) => ({ name: m[1], d: m[2] }));
export const brazil = countries.find((c) => c.name === 'Brazil')!;
export const others = countries.filter((c) => c.name !== 'Brazil');
export const MAP_LABEL = (mapMarkup.match(/aria-label="([^"]+)"/) ?? [])[1] ?? '';

/** The map-A crop around Brazil (viewBox units of latam-map.svg). */
export const BRAZIL_VIEW = { x: 432, y: 276, w: 480, h: 450 };
export const FULL_VIEW = { x: 0, y: 0, w: 880, h: 1020 };

export const CITY_NAMES = ['São Paulo', 'Rio', 'Belo Horizonte', 'Curitiba', 'João Pessoa'] as const;
const CITY_LAYOUT: Record<string, { lx: number; ly: number; side: 'start' | 'end' }> = {
  'João Pessoa': { lx: 822, ly: 426, side: 'end' },
  'Belo Horizonte': { lx: 792, ly: 512, side: 'start' },
  'Rio': { lx: 792, ly: 590, side: 'start' },
  'São Paulo': { lx: 746, ly: 652, side: 'start' },
  Curitiba: { lx: 668, ly: 646, side: 'end' },
};
const anchors = (anchorData as { anchors: Record<string, unknown> }).anchors;
export const cities = CITY_NAMES.map((name) => {
  const [x, y] = anchors[name] as [number, number];
  return { name, x, y, ...CITY_LAYOUT[name] };
});

// caption: the first sentence of the centrepiece's m2 step, verbatim (map A)
const m2 = STEPS.find((st) => st.id === 'm2')?.body ?? '';
export const caption = m2.slice(0, m2.indexOf('on the map.') + 'on the map.'.length);

/** The dots that live in Brazil, at their real map positions, with kind and name. */
const OFF_MAP = /Global|off-map/;
export const brazilDots = buildPositionedDots()
  .filter((d) => !OFF_MAP.test(d.geo))
  .map((d) => ({ id: d.id, name: d.name, kind: d.kind as DotKind, kindLabel: KIND_LABELS[d.kind], geo: d.geo, x: d.mapPos.x, y: d.mapPos.y }));

export const KIND_COLOUR: Record<DotKind, string> = {
  platform: 'var(--cs-purple)',
  tool: 'var(--cs-pink)',
  institution: 'var(--cs-orange)',
  sector: 'var(--cs-yellow)',
};

/** Small deterministic hash, for staggering and scatter without randomness. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

// ── Geography for the globe opening ──────────────────────────
/** The five cities' real coordinates [lon, lat]. */
export const CITY_LONLAT: Record<(typeof CITY_NAMES)[number], [number, number]> = {
  'São Paulo': [-46.633, -23.55],
  'Rio': [-43.173, -22.907],
  'Belo Horizonte': [-43.938, -19.92],
  Curitiba: [-49.273, -25.428],
  'João Pessoa': [-34.861, -7.115],
};

/**
 * latam-map.svg is a Mercator projection. Fitted on the five city anchors
 * (residuals under 0.2 viewBox units): x = 9.6084·lon + 1170.07,
 * y = 353.22 − 550.84·ln(tan(π/4 + φ/2)). Inverted here so the records'
 * map positions can sit on the globe.
 */
export function mapAToLonLat(x: number, y: number): [number, number] {
  const lon = (x - 1170.0719) / 9.6084;
  const lat = ((2 * Math.atan(Math.exp((353.2224 - y) / 550.8419)) - Math.PI / 2) * 180) / Math.PI;
  return [lon, lat];
}

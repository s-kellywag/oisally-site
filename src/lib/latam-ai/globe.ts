// ============================================================
// The globe-to-Brazil camera, shared by the build (which renders the two
// posters: the globe at t=0 and the finished map at t=1) and the browser
// (which renders every frame in between once the scrub starts).
// One orthographic projection throughout, so there is no cut.
// Geometry (globe.json, Natural Earth) is passed in, never imported here,
// so it never lands in the initial client bundle.
// ============================================================
import { geoOrthographic, geoPath, geoGraticule10, geoInterpolate, geoCentroid, geoDistance, type GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';

export const W = 640, H = 600, R0 = 252;

export interface GlobeCity { name: string; ll: [number, number]; dx: number; dy: number; side: 'start' | 'end' }
export interface GlobeRecord { id: string; colour: string; ll: [number, number] }
export interface Frame {
  sphere: string; grat: string; far: string[]; near: string[]; brazil: string;
  k: number; cx: number; cy: number;
  /** the calçadão pattern: anchored on Brazil's projected centre, scaled with the map */
  bx: number; by: number; ps: number; tessO: number;
  gratO: number; shadeO: number; oceanO: number; rimO: number; landO: number;
  cities: { x: number; y: number; on: number; vis: boolean }[];
  dots: { x: number; y: number; vis: boolean }[];
  dotsO: number; capO: number;
}

// map A's label layout, around each city point (viewBox units of the stage)
const LBL: Record<string, { dx: number; dy: number; side: 'start' | 'end' }> = {
  'João Pessoa': { dx: -12, dy: -12, side: 'end' },
  'Belo Horizonte': { dx: 34, dy: -30, side: 'start' },
  'Rio': { dx: 30, dy: 10, side: 'start' },
  'São Paulo': { dx: 20, dy: 46, side: 'start' },
  Curitiba: { dx: -26, dy: 40, side: 'end' },
};
/** The order the cities light in. */
export const CITY_ORDER = ['São Paulo', 'Rio', 'Belo Horizonte', 'Curitiba', 'João Pessoa'] as const;
export function globeCities(lonlat: Record<string, [number, number]>): GlobeCity[] {
  return CITY_ORDER.map((name) => ({ name, ll: lonlat[name], ...LBL[name] }));
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const smooth = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

type F = GeoJSON.Feature<GeoJSON.Geometry, { name: string }>;

export function createGlobe(data: any, cities: GlobeCity[], records: GlobeRecord[]) {
  const topo = data.world110;
  const world110 = (feature(topo, topo.objects.countries) as unknown as GeoJSON.FeatureCollection).features as F[];
  const detail = data.americas50.features as F[];
  const detailIds = new Set(detail.map((f) => String(f.id)));
  const coarseById = new Map(world110.map((f) => [String(f.id), f]));
  const BRAZIL_ID = '076';
  const brazil50 = detail.find((f) => String(f.id) === BRAZIL_ID)!;
  const brazil110 = coarseById.get(BRAZIL_ID)!;
  // the rest of the world (coarse) + the Americas (coarse far away, detailed close up)
  const farWorld = world110.filter((f) => !detailIds.has(String(f.id)));
  const near = detail.filter((f) => String(f.id) !== BRAZIL_ID).map((f) => ({ d50: f, d110: coarseById.get(String(f.id)) ?? f }));
  const graticule = geoGraticule10();
  const sphere = { type: 'Sphere' } as const;

  // the camera: start on the globe (Brazil low and left of centre), end on map A
  const C0: [number, number] = [-36, 3];
  const C1 = geoCentroid(brazil50) as [number, number];
  // clipped wider than the hero: land runs to the page edge, never to a box
  const proj: GeoProjection = geoOrthographic().precision(0.4).clipExtent([[-W * 1.3, -H * 0.7], [W * 1.7, H * 1.7]]);
  proj.rotate([-C1[0], -C1[1]]).fitExtent([[40, 34], [W - 40, H - 34]], brazil50);
  const K1 = proj.scale(), T1 = proj.translate() as [number, number];
  const rot = geoInterpolate(C0, C1);
  const path = geoPath(proj).digits(1);
  const pathLite = geoPath(proj).digits(0); // the build-time posters: whole units, smaller HTML

  /** phone: the map area sits under the text, so the sea, night side and rim clear early */
  /** lite: for the static posters (whole-unit coordinates, coarse neighbours; Brazil stays fine) */
  function frame(t: number, phone = false, lite = false): Frame {
    const tr = ease(clamp(t / 0.72));
    const tz = ease(clamp((t - 0.06) / 0.8));
    const c = rot(tr);
    const k = R0 * Math.pow(K1 / R0, tz);
    const tx = W / 2 + (T1[0] - W / 2) * tz, ty = H / 2 + (T1[1] - H / 2) * tz;
    proj.rotate([-c[0], -c[1]]).scale(k).translate([Math.round(tx), Math.round(ty)]);
    const bp = proj(C1);
    const fine = k > 460; // per-zoom detail: coarse outlines on the globe, fine ones close up
    const pth = lite ? pathLite : path;
    const pt = (ll: [number, number]) => {
      const p = proj(ll);
      const vis = !!p && geoDistance(ll, c) < Math.PI / 2 - 0.05; // on the near side of the globe
      return { x: p ? Math.round(p[0] * 10) / 10 : -99, y: p ? Math.round(p[1] * 10) / 10 : -99, vis };
    };
    return {
      sphere: pth(sphere) ?? '', grat: pth(graticule) ?? '',
      far: farWorld.map((f) => pth(f) ?? ''),
      near: near.map((n) => pth(fine && !lite ? n.d50 : n.d110) ?? ''),
      brazil: pth(fine ? brazil50 : brazil110) ?? '',
      k, cx: Math.round(tx), cy: Math.round(ty),
      bx: bp ? Math.round(bp[0] * 10) / 10 : Math.round(tx), by: bp ? Math.round(bp[1] * 10) / 10 : Math.round(ty),
      ps: Math.round((k / K1) * 1000) / 1000, tessO: smooth(0.55, 0.9, k / K1),
      gratO: 1 - smooth(0.05, phone ? 0.25 : 0.45, tz),
      shadeO: 1 - smooth(phone ? 0.04 : 0.25, phone ? 0.3 : 0.85, tz),
      oceanO: 1 - smooth(phone ? 0.06 : 0.55, phone ? 0.34 : 0.95, tz),
      rimO: 1 - smooth(phone ? 0.02 : 0.1, phone ? 0.2 : 0.5, tz),
      landO: 1 - 0.62 * smooth(0.5, 0.95, tz),
      cities: cities.map((cc, i) => ({ ...pt(cc.ll), on: smooth(0.76 + i * 0.035, 0.8 + i * 0.035, t) })),
      dots: records.map((d) => pt(d.ll)),
      dotsO: smooth(0.86, 0.98, t), capO: smooth(0.9, 1, t),
    };
  }
  return { frame };
}

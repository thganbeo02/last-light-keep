import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/content/maps.ts';
import { buildMap, pathAt, smoothPath } from '../src/engine/map.ts';
import { makeGame } from '../src/engine/state.ts';
import live from './fixtures/maps-3x.json';

const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };

describe('map geometry matches the 3.x game exactly', () => {
  live.maps.forEach((want, i) => {
    it(want.key, () => {
      const g = buildMap(i);
      expect(g.key).toBe(want.key);
      expect(g.plots.map(p => [p.gx, p.gz])).toEqual(want.plots);
      expect(g.paths.map(p => p.len)).toEqual(want.lens);
      expect(g.samples.length).toBe(want.samples);
      expect(g.samples.reduce((a, s, k) => a + s.x * (k % 7 + 1) + s.z * (k % 5 + 2), 0)).toBe(want.sampleSum);
      expect(fnv(Array.from(g.tiles).join(''))).toBe(want.tileHash);
    });
  });
  // maps built after 3.x (Millbrook Fields) are appended, so the 3.x ones keep their indices
  it('covers every 3.x map', () => expect(live.maps.map(m => m.key)).toEqual(MAPS.slice(0, live.maps.length).map(m => m.key)));
});

describe('path math', () => {
  const P = buildMap(0).paths[0];
  it('pathAt clamps to the ends', () => {
    expect(pathAt(P, -5)).toEqual(P.pts[0]);
    expect(pathAt(P, P.len + 5)).toEqual(P.pts[P.pts.length - 1]);
  });
  it('smoothPath gives a unit direction along the road', () => {
    const dir = { x: 0, z: 0 }; smoothPath(P, 3, undefined, dir);
    expect(Math.hypot(dir.x, dir.z)).toBeCloseTo(1);
    expect(dir).toEqual({ x: 1, z: 0 }); // Millbrook's road starts heading east
  });
});

it.each(['mill', 'fields'])('aligns %s roads and pads to the original editor plate', key => {
  const map = MAPS.findIndex(m => m.key === key);
  const g = makeGame({ map, wideRoad: true, seed: 1 });
  const painted = MAPS[map].painted!;
  // The original editor places the board 9 tiles right and 2 down on a 64 × 36 painting.
  const check = ({ x, z }: { x: number; z: number }, point: readonly number[]) => {
    expect(x + 32).toBeCloseTo(point[0] + 9);
    expect(z + 18).toBeCloseTo(point[1] + 2);
  };
  g.map.paths.forEach((path, i) => path.pts.forEach((p, j) => check(p, painted.lanes[i][j])));
  g.spots.forEach((p, i) => check(p, painted.pads[i]));
});

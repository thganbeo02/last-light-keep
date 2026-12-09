// What each wave sends: how many of each enemy, in which groups, down which path, and how tough they are.
// Ported from main.js (hpMul, waveCounts, waveGroups) with randomness from a seeded Rng.
import { GROUPING } from '../content/enemies.ts';
import { MAPS } from '../content/maps.ts';
import { int, type Rng } from './rng.ts';

export type MapDef = (typeof MAPS)[number];
export type EnemyType = keyof typeof GROUPING | 'boss';
export interface Spawn { type: EnemyType; delay: number; path: number; lane?: number }

/** Enemy health multiplier for wave n. The AI player (Watch mode) uses the second, steeper growth. */
export const hpMul = (map: MapDef, n: number, diff: number, watch = false) =>
  map.hpBase * Math.pow(map.growth[watch ? 1 : 0], n - 1) * diff;

/** Enemy counts for wave n: a map's written `script` if it has one, else each unit type's [first wave, base count, extra per wave]; bosses are listed by wave. */
export function waveCounts(map: MapDef, n: number): Record<string, number> {
  const out: Record<string, number> = {}, script = (map as { script?: Record<string, number>[] }).script?.[n - 1];
  for (const [k, [start, base, grow]] of Object.entries(map.units) as [string, number[]][]) out[k] = script ? script[k] || 0 : n >= start ? Math.round(base + grow * (n - start + 1)) : 0;
  out.boss = (map.bosses as Record<number, number>)[n] || 0;
  return out;
}

/** The spawn queue for wave n: enemies split into shuffled groups, each group on one random path, bosses last. */
export function waveGroups(map: MapDef, n: number, rng: Rng, wideRoad = false): { q: Spawn[]; bosses: number } {
  const counts = waveCounts(map, n), groups: [EnemyType, number, number][] = [];
  for (const [k, c] of Object.entries(counts)) {
    if (k === 'boss') continue;
    const [lo, hi, gap] = GROUPING[k as keyof typeof GROUPING];
    for (let left = c; left > 0;) { const m = Math.min(left, int(rng, lo, hi)); groups.push([k as EnemyType, m, gap]); left -= m; }
  }
  for (let i = groups.length - 1; i > 0; i--) { const j = int(rng, 0, i); [groups[i], groups[j]] = [groups[j], groups[i]]; }
  for (let i = 0; i < counts.boss; i++) groups.push(['boss', 1, 4]);
  // The painted Millbrook from its split on: a fixed split, not a coin flip per group. About a third of the wave takes the
  // upper (orchard) road: the orcs together, on the lower road in odd waves and the upper in even ones, then goblin rows
  // up to that third. Ogres and bosses keep to the lower road. The last wave (the last push) sends a third of its orcs
  // up and the rest low instead, and they march first, the goblins bunching behind them.
  const fixed = wideRoad && !!map.painted && n >= map.painted.split, orcRoad = n % 2 === 0 ? 1 : 0, orcs = counts.soldier || 0;
  const share = Math.round(groups.reduce((a, [, c]) => a + c, 0) / 3);
  const push = fixed && n === map.waves, topOrcs = push ? Math.round(orcs / 3) : 0;
  if (push) groups.sort((a, b) => +(b[0] === 'soldier') - +(a[0] === 'soldier'));
  let top = push ? topOrcs : orcRoad ? orcs : 0, upOrcs = 0, goblinsOut = false;
  const q: Spawn[] = [];
  for (const [type, c, gap] of groups) {
    const lanes = wideRoad && map.painted ? (n >= map.painted.split ? map.painted.lanes.length : 1) : map.paths.length;
    let path = fixed ? (type === 'soldier' ? orcRoad : 0) : int(rng, 0, lanes - 1);
    // Millbrook's wave 1 walks single file, 1.6 s apart, so the one archer the tutorial asks for can stop it.
    const trickle = wideRoad && n === 1;
    if (!wideRoad || trickle || (type !== 'runner' && type !== 'soldier')) {
      for (let i = 0; i < c; i++) q.push({ type, delay: i === 0 ? 2 : trickle ? Math.max(gap, 1.6) : gap, path });
      continue;
    }
    for (let i = 0; i < c; i += 3) {
      const size = Math.min(3, c - i);
      if (fixed && type === 'runner') { path = top + size <= share + 1 ? 1 : 0; if (path) top += size; }
      for (let j = 0; j < size; j++) {
        if (push && type === 'soldier') path = upOrcs++ < topOrcs ? 1 : 0;
        // in the last push the goblins set off 5 s after the orcs and catch them mid-road (speed 3 against 1.85)
        const lag = push && type === 'runner' && !goblinsOut && i === 0 && j === 0 ? (goblinsOut = true, 5) : 2;
        q.push({ type, delay: j > 0 ? 0 : i === 0 ? lag : 3 * gap, path, lane: (j - (size - 1) / 2) * 0.94 });
      }
    }
  }
  return { q, bosses: counts.boss };
}

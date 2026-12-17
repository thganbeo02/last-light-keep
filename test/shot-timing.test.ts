// What the Battle Sandbox (mockups/battle-sandbox.html) shows: with a target throughout, a tower fires every
// stats().rate, rounded up to one 1/30 s engine step. Every attack form, on the Millbrook Fields plate.
import { describe, expect, it } from 'vitest';
import { coverage } from '../src/engine/ai.ts';
import { DT, tick } from '../src/engine/game.ts';
import { makeGame } from '../src/engine/state.ts';
import { buildTower, specialise, stats, upgradeTower } from '../src/engine/towers.ts';
import type { TowerType } from '../src/engine/towers.ts';
import { MAPS } from '../src/content/maps.ts';

const FIELDS = MAPS.findIndex(m => m.key === 'fields');
const forms: [TowerType, string][] = (['arrow', 'cannon', 'frost', 'flame'] as TowerType[]).flatMap(t => ['1', '2', '3', 'a', 'b'].map(l => [t, l] as [TowerType, string]));

/** Shot times with a target on every step since the previous shot. */
function gaps(type: TowerType, level: string) {
  const g = makeGame({ map: FIELDS, mode: 'play', wideRoad: true, seed: 1, difficulty: 'casual' });
  g.gold = 1e6;
  // Pick a pad covering a long stretch of road so the cooldown is exercised even by short-range forms.
  const pad = g.spots.map((s, i) => ({ i, score: coverage(g, s, 4) })).sort((a, b) => b.score - a.score)[0].i;
  const t = buildTower(g, type, pad, { instant: true })!;
  for (let k = 1; k < (Number(level) || 3); k++) upgradeTower(g, t);
  if (level === 'a' || level === 'b') { upgradeTower(g, t); upgradeTower(g, t); specialise(g, t, level); }
  tick(g, [{ do: 'devWave', n: 8 }]); g.countdown = 0;
  const out: number[] = []; let last = -1, idle = -1;
  for (let i = 0; i < 30 * 120; i++) {
    g.hp = g.maxHp;
    for (const ev of tick(g)) if (ev.t === 'fire' && ev.tower === t) { if (last >= 0 && idle < last) out.push(g.time - last); last = g.time; }
    if (!t.target) idle = g.time;
  }
  return { out, rate: stats(g, t).rate };
}

describe('shot timing', () => {
  it('every form with back-to-back shots fires every cooldown, rounded up to a step', () => {
    let measured = 0;
    for (const [type, level] of forms) {
      const { out, rate } = gaps(type, level);
      if (!out.length) continue; // a short-range form that never had a target for two shots on this road
      measured++;
      expect(Math.min(...out), `${type} ${level}`).toBeGreaterThanOrEqual(rate - 1e-6);
      expect(Math.min(...out), `${type} ${level}`).toBeLessThanOrEqual(rate + DT + 1e-6);
    }
    expect(measured).toBeGreaterThanOrEqual(12); // the test would be empty if the road or waves changed
  });
});

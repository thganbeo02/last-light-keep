import { describe, expect, it } from 'vitest';
import { HERO_RECOVERY } from '../src/content/heroes.ts';
import { aiThink, heroThink } from '../src/engine/ai.ts';
import { spawnEnemy } from '../src/engine/enemies.ts';
import { DT, tick, type Input } from '../src/engine/game.ts';
import { castSpell } from '../src/engine/spells.ts';
import { makeGame, type Game } from '../src/engine/state.ts';

/** A played battle on River Crossing, built by the Watch AI with the hero placed by heroThink, as npm run sim plays it. */
function play(hero: 'aldric' | 'corwin', seed: number) {
  const g = makeGame({ map: 1, seed, hero, difficulty: 'normal' });
  const seen = { casts: {} as Record<string, number>, falls: 0, kills: 0 };
  let think = 0;
  for (let i = 0; i < 30 * 1500 && g.state === 'play'; i++) {
    const inputs: Input[] = g.wave === 0 && g.time > 3 ? [{ do: 'callWave' }] : [];
    if ((think -= DT) <= 0) { think = 0.7; aiThink(g); heroThink(g); }
    for (const e of tick(g, inputs)) {
      if (e.t === 'heroCast') seen.casts[e.k] = (seen.casts[e.k] ?? 0) + 1;
      if (e.t === 'soldierDown' && e.s.name === g.hero!.unit.name && !e.s.host.bs.unit.startsWith('militia')) seen.falls++;
      if (e.t === 'kill') seen.kills++;
    }
  }
  return { g, seen };
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const dealtBy = (g: Game) => {
  const r = g.report;
  return (r.hero?.dealt ?? 0) + sum(Object.values(r.towers).map(t => t.dmg)) + r.soldiers.dmg + sum(Object.values(r.spells).map(s => s.dmg)) + r.other;
};

describe('battle report', () => {
  for (const hero of ['aldric', 'corwin'] as const) it(`adds up across a whole battle with ${hero}`, () => {
    const { g, seen } = play(hero, 2), r = g.report, h = r.hero!;
    const gold = r.gold;
    expect(gold.start + gold.kills + gold.coal + gold.early + gold.clear + gold.refunds - gold.built - gold.upgraded).toBe(g.gold);
    expect(sum(Object.values(r.castle.byType))).toBe(g.maxHp - g.hp); // no War Council repairs in this battle
    expect(sum(r.waves.map(w => w.castle))).toBe(g.maxHp - g.hp);
    expect(r.castle.low).toBe(g.hp);
    expect(sum(Object.values(r.kinds))).toBeCloseTo(dealtBy(g), 6);
    expect(h.dealt).toBeCloseTo(sum(Object.values(h.parts)), 6);
    expect(h.kills + sum(Object.values(r.towers).map(t => t.kills)) + r.soldiers.kills).toBeLessThanOrEqual(seen.kills);
    expect(h.kills).toBeGreaterThan(0);
    expect(h.casts).toEqual(seen.casts);
    expect(h.falls).toBe(seen.falls);
    expect(h.fallWaves).toHaveLength(h.falls);
    expect(h.down).toBeLessThanOrEqual(h.falls * (HERO_RECOVERY + 2 * DT)); // the fall tick and the respawn tick both count
    if (hero === 'aldric') expect(h.taken).toBeGreaterThan(0); // Corwin fights from behind the line
    expect(r.waves).toHaveLength(g.wave);
    for (const t of g.towers.filter(t => t.type !== 'barracks' && t.type !== 'drum')) expect(r.towers[t.id].shots).toBe(t.shots);
  });

  it('credits each spell with its own casts, damage and kills', () => {
    const g = makeGame({ map: 0, seed: 3, spells: ['militia', 'catapult', 'nova'] });
    g.wave = 1;
    const at = g.map.samples[40], e = spawnEnemy(g, 'runner', at.d, at.path);
    castSpell(g, 'nova', at);
    expect(g.report.spells.nova).toMatchObject({ casts: 1, hit: 1 });
    // Keep the runner at the aim point after Nova expires and before the barrage lands.
    e.def = { ...e.def, speed: 0 };
    castSpell(g, 'catapult', { x: e.x, z: e.z });
    for (let i = 0; i < 120; i++) tick(g);
    const cat = g.report.spells.catapult;
    expect(cat.casts).toBe(1);
    expect(cat.dmg + cat.kills).toBeGreaterThan(0);
    expect(g.report.kinds.phys).toBeCloseTo(cat.dmg, 6);
  });
});

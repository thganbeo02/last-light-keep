import { describe, expect, it } from 'vitest';
import { RANGE_ASPECT as A, RANGE_WIDEN as W } from '../src/engine/math.ts';
import { SK_STAT } from '../src/content/skills.ts';
import { TT, UPC } from '../src/content/towers.ts';
import { spawnEnemy, type Enemy } from '../src/engine/enemies.ts';
import { tick } from '../src/engine/game.ts';
import { updateProjectiles } from '../src/engine/projectiles.ts';
import { makeGame, type Game, type GameOptions } from '../src/engine/state.ts';
import {
  buildTower, cantBuild, cycleAim, findTarget, mortarDead, rankCost, sellRate, sellTower, specialise, specStat, stats, tStat,
  towerActs, updateTower, upgradeTower, type AttackType, type Tower, type TowerType,
} from '../src/engine/towers.ts';

const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const DT = 1 / 30;
const game = (o: Partial<GameOptions> = {}) => { const g = makeGame({ map: 0, ...o }); g.wave = 1; g.gold = 10000; return g; };

describe('tower stat regression snapshots', () => {
  // Based on the 3.x snapshots, updated for the Archer damage and Volley passes.
  const snapshot = (ids: string[]) => {
    const g = makeGame({ map: 0, skills: ids }), out: Record<string, unknown> = {};
    for (const type of ['arrow', 'cannon', 'frost', 'tesla', 'flame'] as AttackType[]) {
      const r: Record<string, unknown> = out[type] = { up: UPC[type], rank: {} };
      for (const L of [1, 2, 3]) r[L] = tStat(g, type, L);
      for (const k of ['a', 'b'] as const) for (const R of [1, 2, 3]) { r[k + R] = specStat(g, type, k, R); if (R > 1) (r.rank as Record<string, number>)[k + R] = rankCost(type, k, R); }
    }
    out.sell = sellRate(g); out.mortarDead = mortarDead(g);
    return JSON.stringify(out);
  };
  it('with no War Council picks', () => expect(fnv(snapshot([]))).toBe(4273286300));
  it('with every stat pick, Treasury and Mortar Crews', () => expect(fnv(snapshot([...Object.keys(SK_STAT), 'kingdom.treasury', 'cannon.mortar']))).toBe(1689266589));
});

describe('building, upgrading and selling', () => {
  it('building pays the cost and blocks the plots around it', () => {
    const g = game(), t = buildTower(g, 'arrow', 0)!;
    expect(g.gold).toBe(10000 - TT.arrow.cost);
    expect(g.spots[0].used).toBe(true);
    const near = g.spots.filter((s, i) => i !== 0 && Math.abs(s.gx - g.spots[0].gx) <= 1 && Math.abs(s.gz - g.spots[0].gz) <= 1);
    near.forEach(s => expect(s.block).toBeGreaterThan(0));
    expect(cantBuild(g, 'cannon', 0)).toBe('plot taken');
    expect(t.mode).toBe('first');
  });
  it('needs the gold and an unlocked tower', () => {
    const g = game({ gate: 0 }); g.gold = 50;
    expect(cantBuild(g, 'arrow', 0)).toBe('not enough gold');
    g.gold = 999; expect(cantBuild(g, 'tesla', 0)).toBe('not unlocked');
    expect(buildTower(g, 'tesla', 0)).toBeNull();
  });
  it('upgrades to level 3, then offers the specialisation choice, then ranks to 3', () => {
    const g = game(), t = buildTower(g, 'cannon', 0)!;
    expect(upgradeTower(g, t)).toBe(true); expect(upgradeTower(g, t)).toBe(true);
    expect(t.lvl).toBe(3); expect(towerActs(g, t).choose).toBe(true);
    expect(upgradeTower(g, t)).toBe(false);
    expect(specialise(g, t, 'a')).toBe(true); expect(t.spec).toBe('a'); expect(t.rank).toBe(1); expect(t.lvl).toBe(4);
    expect(upgradeTower(g, t)).toBe(true); expect(upgradeTower(g, t)).toBe(true); expect(t.rank).toBe(3);
    expect(towerActs(g, t).max).toBe(true);
    expect(t.spend).toBe(TT.cannon.cost + UPC.cannon[0] + UPC.cannon[1] + 300 + rankCost('cannon', 'a', 2) + rankCost('cannon', 'a', 3));
  });
  it('an early gate caps levels and hides specialisations', () => {
    const g = game({ gate: 0 }), t = buildTower(g, 'arrow', 0)!;
    upgradeTower(g, t); expect(t.lvl).toBe(2); expect(towerActs(g, t).max).toBe(true); expect(upgradeTower(g, t)).toBe(false);
  });
  it('Longbow, Deep Freeze and Inferno switch to aiming at the strongest', () => {
    for (const [type, k] of [['arrow', 'a'], ['frost', 'a'], ['flame', 'b']] as [TowerType, 'a' | 'b'][]) {
      const g = game(), t = buildTower(g, type, 0)!; upgradeTower(g, t); upgradeTower(g, t); specialise(g, t, k); expect(t.mode).toBe('strong');
    }
  });
  it('selling refunds 70% of everything spent and frees the plots', () => {
    const g = game(), t = buildTower(g, 'arrow', 0)!; upgradeTower(g, t);
    const before = g.gold; sellTower(g, t);
    expect(g.gold - before).toBe(Math.round((TT.arrow.cost + UPC.arrow[0]) * 0.7));
    expect(g.spots.every(s => !s.used && s.block === 0)).toBe(true);
  });
});

describe('targeting', () => {
  const setup = () => { const g = game(), t = buildTower(g, 'arrow', 0, { instant: true })!; return { g, t }; };
  const near = (g: Game, t: Tower, type: Parameters<typeof spawnEnemy>[1], hp: number) => {
    // place the enemy at the sample closest to the tower so it's in range
    const s = g.map.samples.reduce((a, b) => ((b.x - t.x) ** 2 + (b.z - t.z) ** 2 < (a.x - t.x) ** 2 + (a.z - t.z) ** 2 ? b : a));
    const e = spawnEnemy(g, type, s.d, s.path); e.hp = hp; return e;
  };
  it('flattens ranges to 0.65 without changing the ground they cover', () => {
    expect(A).toBe(0.65);
    expect(W * W * A).toBeCloseTo(0.75, 12); // the area of the old 0.75 ellipse with the same range number
  });
  it('matches the horizontal, vertical and diagonal edges of the projected ring', () => {
    // a range of 4 reaches 4 × W to the sides and 4 × W × A up and down
    const { g, t } = setup(), e = spawnEnemy(g, 'runner', 0);
    for (const [ux, uz] of [[1, 0], [0, -1], [-Math.SQRT1_2, Math.SQRT1_2]]) {
      const dx = ux * 4 * W, dz = uz * 4 * W * A;
      e.x = t.x + dx * 0.9999; e.z = t.z + dz * 0.9999;
      expect(findTarget(g, t, 4)).toBe(e);
      e.x = t.x + dx * 1.0001; e.z = t.z + dz * 1.0001;
      expect(findTarget(g, t, 4)).toBeNull();
    }
  });
  it('first = furthest along (bosses count 3 more), last, strongest and closest', () => {
    const { g, t } = setup(), a = near(g, t, 'runner', 10), b = near(g, t, 'runner', 50);
    a.d += 1; b.d -= 1;
    expect(findTarget(g, t, 99)).toBe(a);
    cycleAim(t); expect(t.mode).toBe('last'); expect(findTarget(g, t, 99)).toBe(b);
    cycleAim(t); expect(findTarget(g, t, 99)).toBe(b); // strongest
  });
  it('archers hit flyers; cannons and flames never target them', () => {
    const { g, t } = setup(), bat = near(g, t, 'flyer', 10);
    expect(findTarget(g, t, 99)).toBe(bat);
    const c = buildTower(g, 'cannon', 5, { instant: true })!; expect(findTarget(g, c, 99)).toBeNull();
  });
  it('the Siege Mortar can’t fire inside its dead zone', () => {
    const g = game(), c = buildTower(g, 'cannon', 0, { instant: true })!; upgradeTower(g, c); upgradeTower(g, c); specialise(g, c, 'a');
    const e = spawnEnemy(g, 'soldier', 5); e.x = c.x + 1; e.z = c.z;
    expect(findTarget(g, c, 99)).toBeNull();
    e.x = c.x; e.z = c.z + mortarDead(g) * W * A * 0.99;
    expect(findTarget(g, c, 99)).toBeNull();
    e.z = c.z + mortarDead(g) * W * A * 1.01;
    expect(findTarget(g, c, 99)).toBe(e);
    e.z = c.z;
    e.x = c.x + 4; expect(findTarget(g, c, 99)).toBe(e);
  });
});

describe('firing', () => {
  it.each([[2, 2, 1], [3, 1, 1], [3, 2, 2]])('level %i with %i targets reports %i launched arrows', (level, targets, launches) => {
    const g = game(), t = buildTower(g, 'arrow', 0, { instant: true })!;
    for (let i = 1; i < level; i++) expect(upgradeTower(g, t)).toBe(true);
    for (let i = 0; i < targets; i++) {
      const e = spawnEnemy(g, 'runner', 0);
      e.x = t.x + 1 + i; e.z = t.z;
    }
    t.cool = 0;
    updateTower(g, t, DT);
    const fire = g.events.find(event => event.t === 'fire');
    expect(fire?.arrows).toHaveLength(launches);
    expect(g.projs).toHaveLength(launches);
    fire?.arrows?.forEach((arrow, i) => expect(arrow).toBe(g.projs[i]));
    if (launches === 2) {
      const [first, second] = fire!.arrows!;
      expect(second.e).not.toBe(first.e);
      expect(second.dmg).toBeCloseTo(first.dmg * .35);
    }
  });

  it.each([[0, 1, [1]], [0, 4, [1, 1]], [1, 4, [1, 1, .45]], [2, 4, [1, 1, .65]], [3, 4, [1, 1, .85]], [3, 2, [1, 1]]] as const)(
    'Volley with Wide Formation rank %i and %i targets deals %j of base damage',
    (rank, targets, multipliers) => {
      const g = game(), t = buildTower(g, 'arrow', 0, { instant: true })!;
      upgradeTower(g, t); upgradeTower(g, t); specialise(g, t, 'b');
      upgradeTower(g, t); upgradeTower(g, t); // ordinary stat ranks do not add arrows
      for (let i = 0; i < rank; i++) tick(g, [{ do: 'wideFormation', tower: t.id }]);
      for (let i = 0; i < targets; i++) {
        const e = spawnEnemy(g, 'runner', i);
        e.x = t.x + 1 + i; e.z = t.z;
      }
      t.cool = 0;
      updateTower(g, t, DT);
      const fire = g.events.find(event => event.t === 'fire');
      const arrows = fire?.arrows ?? [], damage = stats(g, t).dmg;
      expect(arrows).toHaveLength(multipliers.length);
      expect(new Set(arrows.map(a => a.e)).size).toBe(arrows.length);
      arrows.forEach((a, i) => expect(a.dmg / damage).toBeCloseTo(multipliers[i]));
      expect(fire?.recruitArrow).toBe(arrows[2]);
    });

  it('charges 250g for Volley and the correct gold for each Wide Formation rank', () => {
    const g = game(), t = buildTower(g, 'arrow', 0, { instant: true })!;
    upgradeTower(g, t); upgradeTower(g, t);
    tick(g, [{ do: 'wideFormation', tower: t.id }]);
    expect(t.wideFormation).toBe(0);
    g.gold = 249;
    expect(specialise(g, t, 'b')).toBe(false);
    g.gold = 250;
    expect(specialise(g, t, 'b')).toBe(true);
    expect(g.gold).toBe(0);
    const before = t.spend, reported = g.report.gold.upgraded;
    for (const [rank, price] of [95, 80, 100].entries()) {
      g.gold = price - 1;
      tick(g, [{ do: 'wideFormation', tower: t.id }]);
      expect(t.wideFormation).toBe(rank);
      g.gold = price;
      tick(g, [{ do: 'wideFormation', tower: t.id }]);
      expect(t.wideFormation).toBe(rank + 1);
      expect(g.gold).toBe(0);
    }
    g.gold = 100;
    tick(g, [{ do: 'wideFormation', tower: t.id }]);
    expect(g.gold).toBe(100);
    expect(t.spend - before).toBe(275);
    expect(g.report.gold.upgraded - reported).toBe(275);
  });

  it.each<{ types: Enemy['type'][]; focus: boolean; hits: number[][] }>([
    { types: ['boss'], focus: false, hits: [[1]] },
    { types: ['gruk'], focus: true, hits: [[1, .5, .5, .5]] },
    { types: ['boss', 'gruk'], focus: true, hits: [[1, .5], [1, .5]] },
    { types: ['boss', 'runner'], focus: true, hits: [[1], [1]] },
    { types: ['boss', 'gruk', 'boss'], focus: true, hits: [[1], [1], [1]] },
  ])('Focused Volley with $types in range and skill owned = $focus', ({ types, focus, hits }) => {
    const g = game({ skills: focus ? ['arrow.vol', 'arrow.focus'] : ['arrow.vol'] });
    const t = buildTower(g, 'arrow', 0, { instant: true })!;
    upgradeTower(g, t); upgradeTower(g, t); specialise(g, t, 'b');
    const enemies = types.map((type, i) => {
      const e = spawnEnemy(g, type, 0);
      e.x = t.x + 1 + i; e.z = t.z;
      return e;
    });
    const outOfRange = spawnEnemy(g, 'runner', 0);
    outOfRange.x = t.x + 100;
    const damage = stats(g, t).dmg;
    t.cool = 0;
    updateTower(g, t, DT);
    const arrows = g.events.find(event => event.t === 'fire')?.arrows ?? [];
    expect(arrows).toHaveLength(hits.flat().length);
    expect(enemies.map(e => arrows.filter(p => p.e === e).map(p => p.dmg / damage))).toEqual(hits);
  });

  /** Fires one tower at one enemy standing still, until it has been hit at least once. */
  const duel = (type: TowerType, prep: (g: Game, t: Tower) => void = () => {}, enemy: Parameters<typeof spawnEnemy>[1] = 'knight') => {
    const g = game(), t = buildTower(g, type, 0, { instant: true })!; prep(g, t);
    const s = g.map.samples.reduce((a, b) => ((b.x - t.x) ** 2 + (b.z - t.z) ** 2 < (a.x - t.x) ** 2 + (a.z - t.z) ** 2 ? b : a));
    const e = spawnEnemy(g, enemy, s.d, s.path); e.hp = e.maxHp = 1e6; t.cool = 0;
    for (let i = 0; i < 90 && e.hp === 1e6; i++) { g.time += DT; updateTower(g, t, DT); updateProjectiles(g, DT); }
    return { g, t, e };
  };
  it('an arrow lands as physical damage against armour', () => {
    const { g, t, e } = duel('arrow');
    expect(1e6 - e.hp).toBeCloseTo(stats(g, t).dmg * (1 - e.def.armor));
  });
  it('a cannonball splashes, full damage at the centre falling to half at the edge', () => {
    const { g, t, e } = duel('cannon');
    const dealt = 1e6 - e.hp, full = stats(g, t).dmg * (1 - e.def.armor);
    expect(dealt).toBeLessThanOrEqual(full + 1e-6); expect(dealt).toBeGreaterThanOrEqual(full * 0.5);
  });
  it('a frost shard deals magic damage and slows to 55% − 7% per level', () => {
    const { e } = duel('frost');
    expect(e.slow).toBeCloseTo(2.5); expect(e.slowF).toBeCloseTo(0.48);
  });
  it('Tesla chains to 2 + level enemies, losing 28% per jump', () => {
    const g = game(), t = buildTower(g, 'tesla', 0, { instant: true })!;
    const s = g.map.samples.reduce((a, b) => ((b.x - t.x) ** 2 + (b.z - t.z) ** 2 < (a.x - t.x) ** 2 + (a.z - t.z) ** 2 ? b : a));
    const es = [0, 0.5, 1, 1.5, 2].map(k => { const e = spawnEnemy(g, 'runner', s.d + k, s.path); e.hp = e.maxHp = 1e6; return e; });
    t.cool = 0; updateTower(g, t, DT);
    const hits = es.filter(e => e.hp < 1e6).map(e => 1e6 - e.hp).sort((a, b) => b - a);
    expect(hits.length).toBe(TT.tesla.chain);
    expect(hits[1] / hits[0]).toBeCloseTo(0.72);
  });
  it('Flame sets everything in its cone burning', () => {
    const { e } = duel('flame', () => {}, 'soldier');
    expect(e.burn).toBeGreaterThan(1.5);
  });
  it('a tower rising from the ground waits until it is 75% built', () => {
    const g = game(), t = buildTower(g, 'arrow', 0)!;
    const e = spawnEnemy(g, 'runner', g.map.samples[0].d); e.x = t.x + 1; e.z = t.z; t.cool = 0;
    for (let i = 0; i < 20; i++) updateTower(g, t, DT);
    expect(t.shots).toBe(0);
    for (let i = 0; i < 10; i++) updateTower(g, t, DT);
    expect(t.shots).toBe(1);
  });
  it('a tower knocked out by a Sapper holds fire', () => {
    const g = game(), t = buildTower(g, 'arrow', 0, { instant: true })!; t.stunT = 1;
    const e: Enemy = spawnEnemy(g, 'runner', 1); e.x = t.x + 1; e.z = t.z; t.cool = 0;
    for (let i = 0; i < 25; i++) updateTower(g, t, DT);
    expect(t.shots).toBe(0);
  });
});

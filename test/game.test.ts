import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/content/maps.ts';
import { formationPoint, formationScale, spawnEnemy, updateEnemy } from '../src/engine/enemies.ts';
import { DT, sendWave, stars, tick, type Input } from '../src/engine/game.ts';
import { smoothPath } from '../src/engine/map.ts';
import { makeGame, type Game, type GameOptions } from '../src/engine/state.ts';

const game = (o: Partial<GameOptions> = {}) => makeGame({ map: 0, ...o });
const run = (g: Game, secs: number, inputs: Input[] = []) => { tick(g, inputs); for (let i = 1; i < Math.round(secs / DT); i++) tick(g); };
/**
 * Plays a whole battle with simple habits: once a second, spend gold on an archer on the next free plot (up to
 * `plots` of them), or else upgrade the lowest-level archer; call wave 1, then let each countdown run out.
 */
function playOut(g: Game, plots: number) {
  tick(g, [{ do: 'callWave' }]);
  for (let i = 0; i < 30 * 60 * 20 && g.state === 'play'; i++) {
    const inputs: Input[] = [];
    if (i % 30 === 0 && plots) {
      const free = g.spots.findIndex((s, k) => k < plots && !s.used && !s.block);
      if (free >= 0) inputs.push({ do: 'build', type: 'arrow', plot: free });
      else { const t = [...g.towers].sort((a, b) => a.lvl - b.lvl)[0]; if (t && t.lvl < 3) inputs.push({ do: 'upgrade', tower: t.id }); }
    }
    tick(g, inputs);
  }
}

describe('starting a battle', () => {
  it('starts with the map’s gold, plus the Kingdom picks', () => {
    expect(game().gold).toBe(MAPS[0].gold);
    expect(game({ skills: ['kingdom.root', 'kingdom.chest', 'kingdom.treasury'] }).gold).toBe(MAPS[0].gold + 80);
  });
  it('the castle has 100 health, 110 with Stone Walls', () => {
    expect(game().maxHp).toBe(100);
    expect(game({ skills: ['kingdom.walls'] }).hp).toBe(110);
  });
  it('difficulty sets enemy health and damage', () => {
    const g = game({ difficulty: 'impossible' }); expect(g.diff).toBe(1.5); expect(g.dmgMul).toBe(1.5);
    expect(game({ difficulty: 'normal' }).diff).toBe(1.25);
  });
  it('Watch mode picks a random toughness between .65 and .96, and the War Council doesn’t apply', () => {
    const g = game({ mode: 'watch', skills: ['kingdom.root'] });
    expect(g.diff).toBeGreaterThanOrEqual(0.85 / 1.3); expect(g.diff).toBeLessThan(1.25 / 1.3);
    expect(g.skills.size).toBe(0);
  });
});

describe('waves', () => {
  it('wave 1 waits for the player', () => {
    const g = game(); run(g, 60);
    expect(g.wave).toBe(0); expect(g.enemies.length).toBe(0);
  });
  it('Millbrook sends waves 2 and 3 on their countdown, and opens early calls from wave 4 with 4 enemies or fewer on the road', () => {
    const g = game(); run(g, 0.1, [{ do: 'callWave' }]);
    for (const n of [2, 3]) {
      for (let i = 0; i < 30 * 60 && g.spawnQ.length; i++) tick(g);
      for (const e of g.enemies) e.alive = false;
      sendWave(g, true); expect(g.wave).toBe(n - 1); // a clear road still can't call it
      run(g, 21); expect(g.wave).toBe(n); // its countdown sends it
    }
    for (let i = 0; i < 30 * 60 && g.spawnQ.length; i++) tick(g);
    const alive = g.enemies.filter(e => e.alive);
    expect(alive.length).toBeGreaterThan(4);
    sendWave(g, true); expect(g.wave).toBe(3);
    alive.slice(4).forEach(e => { e.alive = false; });
    const left = g.countdown, gold = g.gold;
    sendWave(g, true);
    expect(g.wave).toBe(4); expect(g.gold - gold).toBe(Math.round(left * 2));
  });
  it('calling a wave spawns it one enemy at a time, then the next comes 20 s after the last spawn', () => {
    const g = game(); run(g, 0.1, [{ do: 'callWave' }]);
    expect(g.wave).toBe(1); expect(g.spawnQ.length).toBeGreaterThan(0);
    for (let i = 0; i < 30 * 60 && g.spawnQ.length; i++) tick(g);
    expect(g.countdown).toBeCloseTo(20, 0);
    run(g, 20.2); expect(g.wave).toBe(2);
  });
  it('upgrading a tower between waves 1 and 2 sends wave 2 in 3 s, not the full countdown', () => {
    const g = game(); run(g, 0.1, [{ do: 'callWave' }, { do: 'build', type: 'arrow', plot: 0 }]);
    for (let i = 0; i < 30 * 60 && g.spawnQ.length; i++) tick(g);
    g.gold = 500; run(g, 1, [{ do: 'upgrade', tower: g.towers[0].id }]);
    expect(g.towers[0].lvl).toBe(2); expect(g.wave).toBe(1);
    run(g, 3); expect(g.wave).toBe(2);
  });
  it('a Cannon upgrade between waves 1 and 2 doesn’t rush wave 2', () => {
    const g = game(); run(g, 0.1, [{ do: 'callWave' }, { do: 'build', type: 'cannon', plot: 0 }]);
    for (let i = 0; i < 30 * 60 && g.spawnQ.length; i++) tick(g);
    g.gold = 500; run(g, 1, [{ do: 'upgrade', tower: g.towers[0].id }]);
    expect(g.towers[0].lvl).toBe(2); expect(g.countdown).toBeGreaterThan(10);
  });
  it('Millbrook’s wide road spawns three abreast (from wave 2) without changing the wave count', () => {
    const wide = game({ wideRoad: true }), standard = game();
    for (const g of [wide, standard]) { tick(g, [{ do: 'devWave', n: 2 }]); run(g, 20 + 1.1); } // wave 2 (wave 1 walks single file), sent by its 20 s countdown
    expect(wide.enemies).toHaveLength(3);
    expect(standard.enemies).toHaveLength(1);
    expect(wide.enemies.length + wide.spawnQ.length).toBe(standard.enemies.length + standard.spawnQ.length);
    const [left, middle, right] = wide.enemies, dir = { x: 0, z: 0 };
    smoothPath(wide.map.paths[0], middle.d, undefined, dir);
    expect(Math.abs((left.x - right.x) * dir.x + (left.z - right.z) * dir.z)).toBeLessThan(0.05);
    expect(Math.hypot(left.x - middle.x, left.z - middle.z)).toBeGreaterThan(0.8);
    expect(Math.hypot(middle.x - right.x, middle.z - right.z)).toBeGreaterThan(0.8);
    // the painting's own pads, clear of its road
    expect(wide.spots).toHaveLength(MAPS[0].painted!.pads.length);
    for (const spot of wide.spots) {
      expect(Math.min(...wide.map.samples.map(p => Math.hypot(spot.x - p.x, spot.z - p.z)))).toBeGreaterThan(2.8);
    }
    expect(game({ map: 1, wideRoad: true }).wideRoad).toBe(false);
    expect(game({ mode: 'watch' }).wideRoad).toBe(false);
  });
  it('Millbrook Fields plays on its painting: two roads that meet, and pads clear of both', () => {
    const fi = MAPS.findIndex(m => m.key === 'fields'), g = game({ map: fi, wideRoad: true }), P = MAPS[fi].painted!;
    expect(g.wideRoad).toBe(true);
    expect(g.map.paths).toHaveLength(2);
    expect(P.lanes[0].at(-1)).toEqual(P.lanes[1].at(-1)); // one exit
    expect(g.spots).toHaveLength(P.pads.length);
    for (const spot of g.spots) {
      expect(Math.min(...g.map.samples.map(p => Math.hypot(spot.x - p.x, spot.z - p.z)))).toBeGreaterThan(2.2);
    }
  });
  it('all three Millbrook lanes advance through every bend without doubling back', () => {
    const g = game({ wideRoad: true }), path = g.map.paths[0];
    const enemies = [-0.94, 0, 0.94].map(lane => spawnEnemy(g, 'runner', 0, 0, lane));
    const dir = { x: 0, z: 0 };
    while (enemies[0].d < path.len - 0.5) {
      for (const e of enemies) {
        const { x, z, d, walked } = e;
        updateEnemy(g, e, DT);
        smoothPath(path, (d + e.d) / 2, undefined, dir);
        expect((e.x - x) * dir.x + (e.z - z) * dir.z).toBeGreaterThan(0);
        expect(e.walked - walked).toBeCloseTo(Math.hypot(e.x - x, e.z - z));
      }
    }
  });
  it('calling the next wave early pays 2 gold per second left on the countdown', () => {
    const g = game({ map: 1 }); // River Crossing: Millbrook opens early calls only from wave 3
    run(g, 0.1, [{ do: 'callWave' }]);
    for (let i = 0; i < 30 * 60 && g.spawnQ.length; i++) tick(g);
    run(g, 5); const left = g.countdown, gold = g.gold;
    sendWave(g, true);
    expect(g.gold - gold).toBe(Math.round(left * 2)); expect(g.wave).toBe(2);
  });
  it('calling a wave early takes the seconds skipped off every spell cooldown', () => {
    const g = game({ map: 1 }); run(g, 0.1, [{ do: 'callWave' }]);
    for (let i = 0; i < 30 * 60 && g.spawnQ.length; i++) tick(g);
    g.scd = { militia: 30, catapult: 5 }; const left = g.countdown;
    sendWave(g, true);
    expect(g.scd.militia).toBeCloseTo(30 - left, 5); expect(g.scd.catapult).toBe(0);
  });
  it('calling a wave early also takes the seconds skipped off hero skill recharges and recovery', () => {
    const g = game({ hero: 'corwin', map: 1 }); run(g, 0.1, [{ do: 'callWave' }]);
    for (let i = 0; i < 30 * 60 && g.spawnQ.length; i++) tick(g);
    const h = g.hero!, left = g.countdown;
    h.recharge.kindle = g.time + 30; h.respawnAt = g.time + 12;
    sendWave(g, true);
    expect(h.recharge.kindle).toBeCloseTo(g.time + 30 - left, 5); expect(h.respawnAt).toBeCloseTo(g.time + 12 - left, 5);
  });
  it('clearing a wave pays 20 + 5 per wave; Muster, Interest and Repair add to it', () => {
    const g = game({ skills: ['kingdom.muster', 'kingdom.interest', 'kingdom.repair'] });
    for (let p = 0; p < 6; p++) tick(g, [{ do: 'build', type: 'arrow', plot: p }]);
    g.hp = 90; run(g, 0.1, [{ do: 'callWave' }]);
    let ev: ReturnType<typeof tick> = [];
    for (let i = 0; i < 30 * 120 && !ev.some(e => e.t === 'cleared'); i++) { const gold = g.gold; ev = tick(g); if (ev.some(e => e.t === 'cleared')) {
      const c = ev.find(e => e.t === 'cleared') as { bonus: number };
      expect(c.bonus).toBe(Math.round(25 * 1.25) + Math.min(25, Math.round(gold * 0.05))); } }
    expect(g.clearPaid).toBe(true); expect(g.hp).toBe(92);
  });
});

describe('a whole battle', () => {
  it.each([false, true])('Millbrook Lane with six archers is won and scored (wide road: %s)', wideRoad => {
    const g = game({ wideRoad }); playOut(g, 6);
    expect(g.state).toBe('victory'); expect(g.wave).toBe(MAPS[0].waves);
    expect(stars(g)).toBe(g.hp > 80 ? 3 : g.hp > 40 ? 2 : 1);
    expect(g.defeated).toBeGreaterThan(30);
  });
  it('with no towers the castle falls', () => {
    const g = game(); playOut(g, 0);
    expect(g.state).toBe('fallen'); expect(g.hp).toBe(0); expect(stars(g)).toBe(0);
  });
  it('the same seed and inputs replay exactly', () => {
    const a = game({ seed: 7, map: 1 }), b = game({ seed: 7, map: 1 });
    playOut(a, 8); playOut(b, 8);
    expect([a.state, a.hp, a.gold, a.defeated, a.time]).toEqual([b.state, b.hp, b.gold, b.defeated, b.time]);
  });
  it('a different seed plays differently', () => {
    const a = game({ seed: 1, map: 1 }), b = game({ seed: 2, map: 1 });
    playOut(a, 8); playOut(b, 8);
    expect([a.hp, a.gold, a.time]).not.toEqual([b.hp, b.gold, b.time]);
  });
});

describe('testing-mode tools', () => {
  it('jumps so the chosen wave comes next, then plays it', () => {
    const g = game();
    run(g, 1, [{ do: 'callWave' }]); run(g, 3);
    expect(g.enemies.length + g.spawnQ.length).toBeGreaterThan(0);
    run(g, DT, [{ do: 'devWave', n: 6 }]);
    expect(g.wave).toBe(5); expect(g.enemies.length).toBe(0); expect(g.spawnQ.length).toBe(0);
    run(g, DT, [{ do: 'callWave' }]);
    expect(g.wave).toBe(6); expect(g.report.waves.length).toBe(6);
    run(g, DT, [{ do: 'devWave', n: 99 }]); expect(g.wave).toBe(g.def.waves - 1);
  });
  it('adds gold and ends the battle either way', () => {
    const g = game(); const gold = g.gold;
    run(g, DT, [{ do: 'devGold', n: 1000 }]); expect(g.gold).toBe(gold + 1000);
    const w = game(); expect(tick(w, [{ do: 'devEnd', win: true }]).some(e => e.t === 'victory')).toBe(true); expect(w.state).toBe('victory');
    const l = game(); expect(tick(l, [{ do: 'devEnd', win: false }]).some(e => e.t === 'castleFalls')).toBe(true); expect(l.state).toBe('fallen'); expect(stars(l)).toBe(0);
  });
});

describe('Millbrook wave 1', () => {
  it('one archer on the tutor\'s plot (nearest the first bend) stops every goblin, on every difficulty', () => {
    for (const difficulty of ['casual', 'normal', 'impossible'] as const) for (const seed of [1, 2, 3, 4, 5]) {
      const g = game({ mode: 'play', wideRoad: true, difficulty, seed });
      const P = g.map.paths[0], bend = smoothPath(P, P.len * .3);
      const plot = g.spots.map((s, i) => [i, Math.hypot(s.x - bend.x, s.z - bend.z)]).sort((a, b) => a[1] - b[1])[0][0];
      tick(g, [{ do: 'build', type: 'arrow', plot }]); tick(g, [{ do: 'callWave' }]);
      for (let i = 0; i < 30 * 90 && g.wave === 1 && (g.spawnQ.length || g.enemies.length); i++) tick(g);
      expect(g.hp, `${difficulty} seed ${seed}`).toBe(g.maxHp);
    }
  });
});

describe('Millbrook Fields bridge crossings', () => {
  it.each([0, 1])('narrows path %i on each deck, then opens back up without reversing', path => {
    const g = game({ map: MAPS.findIndex(m => m.key === 'fields'), wideRoad: true });
    const P = g.map.paths[path], dir = { x: 0, z: 0 };
    const row = [-.94, 0, .94].map(lane => spawnEnemy(g, 'soldier', 0, path, lane));
    let crossings = 0, narrow = false;
    for (let d = 0; d < P.len - .5; d += .1) {
      const centre = smoothPath(P, d, undefined, dir), scale = formationScale(g.def, centre);
      if (scale < .5 && !narrow) crossings++;
      narrow = scale < .5;
      for (const e of row) {
        const p = formationPoint(g, e, d), next = formationPoint(g, e, d + .05);
        if (scale < 1) expect((next.x-p.x)*dir.x + (next.z-p.z)*dir.z).toBeGreaterThan(0);
        if (scale === 1) {
          expect((p.x-centre.x)*dir.x + (p.z-centre.z)*dir.z).toBeCloseTo(0);
        }
      }
    }
    expect(crossings).toBe(path === 0 ? 1 : 2);
    for (const bridge of g.def.bridges!.slice(path === 0 ? 1 : 0)) {
      const i = P.pts.findIndex(p => Math.hypot(p.x+23-bridge.x, p.z+16-bridge.z)<.5);
      const centre = smoothPath(P, P.cum[i], undefined, dir);
      const points = row.map(e => formationPoint(g, e, P.cum[i]));
      for (const p of points) expect(Math.abs((p.x-centre.x)*dir.z - (p.z-centre.z)*dir.x)).toBeLessThan(.65);
      expect(Math.hypot(points[0].x-points[2].x,points[0].z-points[2].z)).toBeGreaterThan(1.5);
    }
  });
});

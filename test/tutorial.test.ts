import { describe, expect, it } from 'vitest';
import { easeTutorView, enemyPips, enemyTraits, introducesEnemy, nagFor, newEnemies, newTowers, nextStep, STEPS, TUTOR_PAN_SECONDS, tutorPanView, type Snap } from '../src/tutorial.ts';
import { ED } from '../src/content/enemies.ts';
import { UNLOCKS } from '../src/content/campaign.ts';
import { SCENES } from '../src/content/dialogue.ts';

const snap = (o: Partial<Snap> = {}): Snap => ({
  map: 'mill', wave: 0, spawning: false, calm: true, callable: true, towers: 0, types: [], topLevel: 0, gold: 200, upgradeCost: Infinity, enemies: [], freePlots: 3, ...o,
});
const id = (s: Snap, learned: string[] = [], acked: string[] = []) => nextStep(s, new Set(learned), new Set(acked)).step?.id;

describe('the Millbrook tutorial', () => {
  it('eases into each camera cue, holds the final shot, and can return from a skipped pan', () => {
    const player = { x: 2, z: -1, zoom: 1.15 };
    for (const road of [0, 1] as const) {
      expect(tutorPanView(road, 0, player)).toEqual(player);
      const middle = tutorPanView(road, 2, player), end = tutorPanView(road, TUTOR_PAN_SECONDS, player);
      expect(end.x).toBeGreaterThan(middle.x);
      expect(tutorPanView(road, TUTOR_PAN_SECONDS + 3, player)).toEqual(end);
      expect(easeTutorView(middle, player, 0)).toEqual(middle);
      expect(easeTutorView(middle, player, 0.5).x).toBeCloseTo((middle.x + player.x) / 2);
      expect(easeTutorView(middle, player, 1)).toEqual(player);
    }
  });
  it('shows the lane first, then asks for a tower, then the first wave', () => {
    expect(id(snap())).toBe('talk.mill.open');
    expect(id(snap(), ['talk.mill.open'])).toBe('mill.look');
    expect(nextStep(snap(), new Set(), new Set(['mill.look'])).done).toContain('mill.look');
    expect(id(snap(), ['talk.mill.open', 'mill.look'])).toBe('mill.build');
    expect(id(snap({ towers: 1 }), ['talk.mill.open', 'mill.look', 'mill.build'])).toBe('mill.wave');
  });
  it('counts what the player does before being asked', () => {
    expect(nextStep(snap({ towers: 1 }), new Set()).done).toEqual(['talk.mill.open', 'mill.look', 'mill.build']);
    expect(nextStep(snap({ wave: 1, towers: 1, topLevel: 2 }), new Set()).done).toContain('mill.upgrade');
  });
  it('after wave 1, asks for a Cannon on the pointed pad, then the upgrade', () => {
    const learned = ['mill.look', 'mill.build', 'mill.wave', 'talk.mill.orcs'];
    const s = nextStep(snap({ wave: 1, towers: 1, types: ['arrow'], topLevel: 1, gold: 224, upgradeCost: 70 }), new Set(learned)).step;
    expect([s?.id, s?.build, s?.target, s?.pad, s?.hold]).toEqual(['mill.cannon', 'cannon', 'plot', 0, undefined]);
    expect(nextStep(snap({ wave: 1, towers: 1, types: ['arrow'], topLevel: 2, gold: 154 }), new Set(learned)).done).not.toContain('mill.cannon'); // an upgrade alone doesn't count
    expect(id(snap({ wave: 1, towers: 1, types: ['arrow', 'cannon'], topLevel: 1, gold: 224, upgradeCost: 70 }), ['mill.look', 'mill.build', 'mill.wave', 'talk.mill.orcs', 'mill.cannon'])).toBe('mill.upgrade'); // the Cannon is skipped only once learned
    expect(id(snap({ wave: 1, towers: 2, types: ['arrow', 'cannon'], topLevel: 1, gold: 124, upgradeCost: 70 }), learned)).toBe('mill.upgrade');
  });
  it('asks for an upgrade between waves, only when there is gold for one, without holding the battle', () => {
    const learned = ['mill.look', 'mill.build', 'mill.wave', 'talk.mill.orcs'];
    expect(id(snap({ wave: 1, towers: 1, topLevel: 1, gold: 50, upgradeCost: 70 }), learned)).toBeUndefined();
    expect(id(snap({ wave: 1, towers: 1, topLevel: 1, gold: 50, upgradeCost: 70, calm: false }), learned)).toBeUndefined();
    const s = nextStep(snap({ wave: 1, towers: 2, types: ['arrow', 'cannon'], topLevel: 1, gold: 90, upgradeCost: 70 }), new Set(learned)).step;
    expect(s?.id).toBe('mill.upgrade'); expect(s?.hold).toBeUndefined(); // waves already wait, and a hold would freeze a tower mid-rise
  });
  it('warns about the second road before wave 3 even without an upgrade', () => {
    const learned = ['mill.look', 'mill.build', 'mill.wave', 'talk.mill.orcs'];
    expect(id(snap({ wave: 2, towers: 2, topLevel: 1, gold: 10, upgradeCost: 70 }), learned)).toBe('talk.mill.road2');
    expect(id(snap({ wave: 2, towers: 2, topLevel: 1, gold: 10, upgradeCost: 70, calm: false }), learned)).toBeUndefined(); // wave 2 still on the road
    expect(id(snap({ wave: 2, spawning: true, calm: false, towers: 2, topLevel: 1, gold: 10, upgradeCost: 70 }), learned)).toBeUndefined();
  });
  it('warns about orcs once wave 1 is clear, before the upgrade, and the ogre before wave 6', () => {
    const base = ['talk.mill.open', 'mill.look', 'mill.build', 'mill.wave'];
    expect(id(snap({ wave: 1, towers: 2, types: ['arrow', 'cannon'], topLevel: 1, gold: 90, upgradeCost: 70 }), base)).toBe('talk.mill.orcs');
    expect(id(snap({ wave: 1, calm: false, spawning: true, towers: 1 }), base)).toBeUndefined();
    const late = [...base, 'talk.mill.orcs', 'mill.cannon', 'mill.upgrade', 'talk.mill.road2', 'mill.early'];
    expect(id(snap({ wave: 5, calm: false, towers: 3, topLevel: 2 }), late)).toBeUndefined(); // wave 5 still on the road
    expect(id(snap({ wave: 5, towers: 3, topLevel: 2 }), late)).toBe('talk.mill.last');
    expect(id(snap({ wave: 6, calm: false, spawning: true, towers: 3, topLevel: 2 }), late)).toBe('talk.mill.last');
  });
  it('gives every scene step a script, and scenes hold the battle until clicked through', () => {
    for (const st of STEPS.mill.filter(st => st.talk)) { expect(SCENES[st.id]?.length).toBeGreaterThan(0); expect(st.hold && st.ack).toBe(true); }
    for (const lines of Object.values(SCENES)) for (const l of lines) expect(l.text.split(' ').length).toBeLessThanOrEqual(15);
  });
  it('repeats nothing once learned, and other maps have no Millbrook steps', () => {
    const everything = STEPS.mill.map(st => st.id);
    expect(id(snap(), everything)).toBeUndefined();
    expect(id(snap({ map: 'river' }))).toBeUndefined();
  });
});

describe('the wanted poster (LLK-8)', () => {
  it('keeps posters in their debut level even when replay clears every seen flag', () => {
    const types = ['runner', 'soldier', 'flyer', 'brute'];
    const posters = (map: string) => newEnemies(types.filter(t => introducesEnemy(map, t)), new Set());
    expect(posters('mill')).toEqual(['runner', 'soldier']);
    expect(posters('fields')).toEqual([]);
    expect(posters('river')).toEqual(['flyer', 'brute']);
    expect(posters('thorn')).toEqual([]);
  });
  it('groups a wave\'s new enemies in arrival order, skips seen ones and caps the card at three', () => {
    expect(newEnemies(['runner', 'soldier', 'runner', 'flyer', 'brute', 'knight'], new Set(['enemy.flyer']))).toEqual(['runner', 'soldier', 'brute']);
    expect(newEnemies(['runner'], new Set(['enemy.runner']))).toEqual([]);
  });
  it('sums an enemy up in at most two words for the Sighted list', () => {
    expect(enemyTraits(enemyPips(ED.runner))).toBe('Fast, Fragile');
    expect(enemyTraits(enemyPips(ED.soldier))).toBe('Armoured');
    expect(enemyTraits(enemyPips(ED.brute))).toBe('Tough');
  });
  it('rates enemies on 0–4 pips and shows magic resistance only when there is some', () => {
    expect(enemyPips(ED.soldier)).toEqual([['Health', 2], ['Speed', 3], ['Armour', 2]]);
    expect(enemyPips(ED.runner)).toEqual([['Health', 1], ['Speed', 4], ['Armour', 0]]);
    expect(enemyPips(ED.shaman).map(r => r[0])).toContain('Magic resist');
    for (const e of Object.values(ED)) for (const [, n] of enemyPips(e)) expect(n).toBeGreaterThanOrEqual(0), expect(n).toBeLessThanOrEqual(4);
  });
});

describe('Hessa nags', () => {
  const s = { map: 'mill', wave: 3, spawning: false, calm: true, callable: true, towers: 2, types: ['arrow', 'cannon'], topLevel: 2, gold: 80, upgradeCost: 90, enemies: [], freePlots: 3 };
  it('nags twice for a two-tower player with gold to spend, then stops', () => {
    expect(nagFor(s, 0)).toMatch(/gold/);
    expect(nagFor(s, 1)).toBeNull(); // the second waits for wave 5
    expect(nagFor({ ...s, wave: 5 }, 1)).toMatch(/begging/);
    expect(nagFor({ ...s, wave: 5 }, 2)).toBeNull();
  });
  it('stays quiet when broke, full, or a third tower is built', () => {
    expect(nagFor({ ...s, gold: 59 }, 0)).toBeNull();
    expect(nagFor({ ...s, freePlots: 0 }, 0)).toBeNull();
    expect(nagFor({ ...s, types: ['arrow', 'cannon', 'drum'], towers: 3 }, 0)).toBeNull();
    expect(nagFor({ ...s, towers: 3 }, 0)).toBeNull(); // a second Archer counts
  });
});

describe('new-tower notices', () => {
  it('introduces Frost and Barracks in Fields even when testing mode opens every tower', () => {
    for (const gate of [UNLOCKS[1], UNLOCKS[4]]) {
      expect(newTowers(gate.towers, new Set(), 'fields')).toEqual(['frost', 'barracks']);
      expect(newTowers(gate.towers, new Set(['tower.frost', 'tower.barracks']), 'fields')).toEqual([]);
    }
  });
  it('saves Tesla for River Crossing and introduces nothing on the Lane', () => {
    expect(newTowers(UNLOCKS[0].towers, new Set(), 'mill')).toEqual([]);
    expect(newTowers(UNLOCKS[2].towers, new Set(['tower.frost', 'tower.barracks']), 'river')).toEqual(['tesla']);
  });
  it('shows at most three at once', () => {
    expect(newTowers(UNLOCKS[4].towers, new Set(), 'river')).toEqual(['frost', 'barracks', 'tesla']);
  });
});

describe('the Millbrook Fields opening (Aldric joins)', () => {
  const f = (o: Partial<Snap> = {}) => snap({ map: 'fields', ...o });
  it('opens with the scene, then asks the player to move Aldric, then names his abilities', () => {
    expect(id(f())).toBe('talk.fields.open');
    expect(id(f(), ['talk.fields.open'])).toBe('fields.hero');
    const moving = f({ heroWalking: true, heroMoved: true });
    expect(id(moving, ['talk.fields.open'])).toBe('fields.hero');
    expect(id(moving, ['talk.fields.open'], ['fields.hero'])).toBe('fields.heroAbilities');
    expect(id(f(), ['talk.fields.open', 'fields.hero'])).toBe('fields.heroAbilities');
    expect(nextStep(f(), new Set(['talk.fields.open']), new Set(['fields.hero'])).step?.id).toBe('fields.heroAbilities');
    expect(id(f(), ['talk.fields.open', 'fields.hero', 'fields.heroAbilities'])).toBeUndefined();
  });
  it('counts the move as learned when Aldric arrives, or when the wave starts first', () => {
    expect(nextStep(f({ heroMoved: true }), new Set(['talk.fields.open'])).done).toContain('fields.hero');
    expect(nextStep(f({ wave: 1 }), new Set(['talk.fields.open'])).done).toContain('fields.hero');
    expect(nextStep(f(), new Set(['talk.fields.open'])).done).not.toContain('fields.hero');
  });
  it('never repeats a learned step, and the abilities notice waits for a click', () => {
    expect(id(f({ wave: 1 }), ['talk.fields.open', 'fields.hero', 'fields.heroAbilities'])).toBeUndefined();
    expect(nextStep(f(), new Set(['talk.fields.open', 'fields.hero']), new Set(['fields.heroAbilities'])).done).toContain('fields.heroAbilities');
  });
  it('signals the north road and final push on a clear road or an early call, once each', () => {
    const seen = ['talk.fields.open', 'fields.hero', 'fields.heroAbilities'];
    for (const [wave, scene] of [[3, 'talk.fields.north'], [8, 'talk.fields.last']] as const) {
      expect(id(f({ wave: wave - 1, calm: false }), seen)).toBeUndefined();
      expect(id(f({ wave: wave - 1, calm: true }), seen)).toBe(scene);
      expect(id(f({ wave, calm: false }), seen)).toBe(scene);
      expect(id(f({ wave }), seen, [scene])).toBeUndefined();
      seen.push(scene);
      expect(id(f({ wave }), seen)).toBeUndefined();
    }
    expect(id(f(), seen)).toBeUndefined();
  });
  it('has dialogue for its scenes, in short lines', () => {
    for (const k of ['talk.fields.open', 'talk.fields.north', 'talk.fields.last', 'talk.fields.win', 'talk.fields.lose']) {
      expect(SCENES[k]?.length).toBeGreaterThan(0);
      for (const l of SCENES[k]) expect(l.text.split(' ').length).toBeLessThanOrEqual(15);
    }
  });
});

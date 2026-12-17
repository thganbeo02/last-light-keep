// First-time teaching steps (docs/TUTORIAL.md). Pure: main.js builds a Snap from the engine's battle each frame, asks
// nextStep() what to show, then draws the card and pointer and holds the battle when a step says so.

import { W, H } from './engine/map.ts';
import { LEVELS } from './content/campaign.ts';
import { waveCounts } from './engine/waves.ts';
import { MAPS } from './content/maps.ts';
import { lerp, smooth } from './engine/math.ts';

/** What the steps look at, read from the engine battle (G) by main.js. */
export interface Snap {
  map: string;
  wave: number;
  spawning: boolean; // the current wave still has enemies to send
  calm: boolean; // nothing left to send and nothing on the road
  callable: boolean; // the next wave could be called once the tutorial's hold lifts: nothing left to send, and no more than the map's `callAt` on the road
  towers: number;
  types: string[]; // tower types built
  topLevel: number; // the highest Archer level built
  gold: number;
  upgradeCost: number; // the cheapest Archer upgrade available now (Infinity when none)
  enemies: string[]; // enemy types on the road
  freePlots: number; // plots with no tower
  heroWalking?: boolean;
  heroMoved?: boolean; // the player has sent Aldric somewhere this battle
}

/** Where the pointer goes: main.js resolves these to the screen. A `pan` moves the camera along that road first. */
export type Target = 'plot' | 'wave' | 'tower' | 'hero' | { pan: 0 | 1 };

/**
 * Hand-traced chevron routes (world x, z), by map and road. A road without one uses the engine's path.
 */
export const PAN_ROUTES: Record<string, Record<number, [number, number][]>> = {
  // The painted Millbrook's lanes are the routes: the same hand trace, so the arrows and the enemies agree (tile -> world).
  mill: Object.fromEntries((MAPS.find(m => m.key === 'mill')?.painted?.lanes ?? []).map((l, i) => [i, l.map(([x, z]) => [x - W / 2, z - H / 2] as [number, number])])),
};

interface TutorView { x: number; z: number; zoom: number }
const MILL_SHOTS = [
  [{ x: -6, z: 4, zoom: 1.1 }, { x: 6, z: -2.5, zoom: 1.12 }],
  [{ x: -5, z: 3.4, zoom: 1.08 }, { x: -3, z: 0.9, zoom: 1.12 }],
] as const;
export const TUTOR_PAN_SECONDS = 5;

export function easeTutorView(from: TutorView, to: TutorView, progress: number): TutorView {
  const t = smooth(progress, 0, 1);
  return { x: lerp(from.x, to.x, t), z: lerp(from.z, to.z, t), zoom: lerp(from.zoom, to.zoom, t) };
}

export function tutorPanView(road: 0 | 1, elapsed: number, from: TutorView): TutorView {
  const [first, last] = MILL_SHOTS[road];
  const entry = 0.85;
  return elapsed < entry ? easeTutorView(from, first, elapsed / entry)
    : easeTutorView(first, last, (elapsed - entry) / (TUTOR_PAN_SECONDS - entry));
}

export interface Step {
  id: string;
  line: string; // the speaker's words on the card (Hessa unless `who` says otherwise)
  who?: string; // the card's tag: Hessa by default
  notice?: 'abilities'; // a held parchment notice (main.js) instead of a card
  target?: Target;
  hold?: boolean; // pause the battle until the step is done
  talk?: boolean; // a dialogue scene (src/content/dialogue.ts, same id) instead of a card
  ack?: boolean; // done when the player clicks the card's button
  build?: string; // with target 'plot': the one tower type this step lets the player build, on the plot it points at
  pad?: number; // with target 'plot': that plot (its index in the battle's plots) instead of the one nearest the first bend
  auto?: number; // with ack: no button; the card leaves on its own this many seconds after its pan, or on any key or click
  when(s: Snap): boolean;
  done?(s: Snap): boolean;
}

const fields = MAPS.find(m => m.key === 'fields')!;
const beforeWave = (id: string, wave: number): Step => ({
  id, talk: true, line: '', hold: true, ack: true,
  // Catch an early call, but never show a stale warning after a wave jump.
  when: s => (s.wave === wave - 1 && s.calm) || s.wave === wave,
});

export const STEPS: Record<string, Step[]> = {
  mill: [
    { id: 'talk.mill.open', talk: true, line: '', hold: true, ack: true,
      when: s => s.wave === 0, done: s => s.towers > 0 || s.wave > 0 },
    { id: 'mill.look', line: 'They come in from the left. The Keep is up the hill.', target: { pan: 0 }, ack: true, auto: 2,
      when: s => s.wave === 0, done: s => s.towers > 0 || s.wave > 0 },
    { id: 'mill.build', line: 'Build on a marked plot. Archers are cheap and quick.', target: 'plot', build: 'arrow',
      when: s => s.wave === 0, done: s => s.towers > 0 },
    { id: 'mill.wave', line: 'Ready when you are. Call the first wave.', target: 'wave',
      when: s => s.towers > 0, done: s => s.wave > 0 },
    // Orcs arrive in wave 2 and the last push in wave 6, so their warnings play in the quiet before.
    { id: 'talk.mill.orcs', talk: true, line: '', hold: true, ack: true,
      when: s => s.wave >= 1 && s.calm, done: s => s.wave >= 3 },
    // One instruction at a time: the Cannon first (upgrades stay locked), then the upgrade; wave 2 waits for both.
    // Pad 0, by the barrels: with the Archer upgraded too, it stops every wave 2 leak in 20 test runs (the pad above it: 6 of 20 leak).
    // No hold on this step or the next: between waves nothing moves anyway, and a held battle freezes a new tower before it rises.
    { id: 'mill.cannon', line: 'A Cannon hits a whole group. Build one here.', target: 'plot', build: 'cannon', pad: 0,
      when: s => s.wave >= 1 && s.calm && s.gold >= 100, done: s => s.types.includes('cannon') },
    { id: 'mill.upgrade', line: 'Your archers can do better. Upgrade the tower.', target: 'tower',
      when: s => s.wave >= 1 && s.calm && s.types.includes('cannon') && s.gold >= s.upgradeCost, done: s => s.topLevel >= 2 },
    // Once wave 2 is cleared; if its countdown sends wave 3 first, as wave 3 starts (the scene holds the battle).
    { id: 'talk.mill.road2', talk: true, line: '', target: { pan: 1 }, hold: true, ack: true,
      when: s => (s.wave === 2 && s.calm) || s.wave >= 3 },
    // Once wave 3 is out and thinned to 4 on the road (`callAt`): waves 2 and 3 come on their countdown (`callFrom`).
    { id: 'mill.early', line: 'Call the next wave early for bonus gold.', target: 'wave',
      when: s => s.wave >= 3 && s.callable, done: s => s.wave >= 4 },
    { id: 'talk.mill.last', talk: true, line: '', hold: true, ack: true,
      when: s => (s.wave === 5 && s.calm) || s.wave >= 6 }, // once wave 5 is cleared, or as wave 6 starts if it was called early
  ],
  fields: [
    { id: 'talk.fields.open', talk: true, line: '', hold: true, ack: true,
      when: s => s.wave === 0, done: s => s.wave > 0 },
    // Keep the engine running so Aldric can walk while the player waits or skips.
    { id: 'fields.hero', ack: true, who: 'Aldric', line: 'Point me where you need a sword. Click me, then a spot on the road.', target: 'hero',
      when: s => s.wave === 0, done: s => (!!s.heroMoved && !s.heroWalking) || s.wave > 0 },
    { id: 'fields.heroAbilities', notice: 'abilities', line: '', ack: true, when: s => s.wave === 0, done: s => s.wave > 0 },
    beforeWave('talk.fields.north', fields.painted!.split),
    beforeWave('talk.fields.last', fields.waves),
  ],
};

/** Hessa's two nags for a player sitting on gold with only the Archer and Cannon built (docs/ACHIEVEMENTS.md, Stubborn as a Mule). Never held, never saved. */
export const NAGS = [
  { wave: 3, line: "You're sitting on gold. Build something!" },
  { wave: 5, line: 'Another tower. I\'m begging you.' },
];
/** The nag due now, given how many were shown this battle; null when none. Any third tower, or any other type, stops the nags. */
export function nagFor(s: Snap, shown: number) {
  const n = NAGS[shown];
  return n && s.map === 'mill' && s.wave >= n.wave && s.gold >= 60 && s.freePlots > 0 && s.towers <= 2 && s.types.every(t => t === 'arrow' || t === 'cannon') ? n.line : null;
}

/** Steps that wait for the player to click the card instead of acting in the battle. */
export const needsAck = (step: Step) => !!step.ack;

/**
 * What to show now. `learned` holds the ids already done (saved across battles and devices); `acked` the ids whose card
 * the player clicked this battle. Returns the first step whose moment has come, if any, and the ids that just became
 * learned, including steps the player finished their own way before being asked.
 */
export function nextStep(s: Snap, learned: ReadonlySet<string>, acked: ReadonlySet<string> = new Set()) {
  const steps = (STEPS[s.map] || []).filter(st => !learned.has(st.id));
  const done = steps.filter(st => st.done?.(s) || (st.ack && acked.has(st.id))).map(st => st.id);
  const step = steps.find(st => !done.includes(st.id) && st.when(s));
  return { step: step ?? null, done };
}

/** The wanted poster's threat bars (LLK-8): 0–4 pips each, from an enemy's stats. Magic resistance shows only when it has some. */
export function enemyPips(e: { hp: number; speed: number; armor?: number; mr?: number }) {
  const tier = (v: number, cuts: number[]) => cuts.filter(c => v >= c).length;
  const rows: [string, number][] = [
    ['Health', 1 + tier(e.hp, [60, 120, 400])],
    ['Speed', 1 + tier(e.speed, [1, 1.7, 2.4])],
    ['Armour', tier(e.armor || 0, [0.01, 0.25, 0.5, 0.8])],
  ];
  if (e.mr) rows.push(['Magic resist', tier(e.mr, [0.01, 0.25, 0.5, 0.8])]);
  return rows;
}

// Campaign order differs from MAPS order. Replay clears seen flags but keeps each poster in its debut level.
const enemyDebut = new Map<string, string>();
for (const level of LEVELS) {
  const map = MAPS.find(m => m.key === level.map);
  if (!map) continue;
  for (let wave = 1; wave <= map.waves; wave++) {
    for (const [type, count] of Object.entries(waveCounts(map, wave))) {
      if (count > 0 && !enemyDebut.has(type)) enemyDebut.set(type, map.key);
    }
  }
}
export const introducesEnemy = (map: string, type: string) => enemyDebut.get(type) === map;

/** The new enemy types a wave brings, in arrival order, at most `cap` of them: one poster card introduces them together. */
export const newEnemies = (types: readonly string[], learned: ReadonlySet<string>, cap = 3) =>
  [...new Set(types)].filter(t => !learned.has('enemy.' + t)).slice(0, cap);

/** The towers Millbrook's tutorial teaches by building them; every other tower gets a new-tower notice. */
export const TUTOR_TOWERS = ['arrow', 'cannon'];
/** The towers a battle introduces as it starts, in build-ring order: unlocked here, not taught by the tutorial and never
 * introduced before (save.learned keeps tower.<type>), at most `cap`. The tutorial battle introduces none. */
export const newTowers = (towers: readonly string[], learned: ReadonlySet<string>, map: string, cap = 3) =>
  map === 'mill' ? [] : towers.filter(t => (map !== 'fields' || t === 'frost' || t === 'barracks') && !TUTOR_TOWERS.includes(t) && !learned.has('tower.' + t)).slice(0, cap);

/** A two- or three-word summary for the poster's Sighted list, from the same pips as its bars. */
export function enemyTraits(rows: [string, number][]) {
  const p = Object.fromEntries(rows), out: string[] = [];
  if (p.Speed >= 4) out.push('Fast'); else if (p.Speed <= 1) out.push('Slow');
  if (p.Health >= 3) out.push('Tough'); else if (p.Health <= 1) out.push('Fragile');
  if (p.Armour >= 2) out.push('Armoured');
  if (p['Magic resist'] >= 2) out.push('Resists magic');
  return out.slice(0, 2).join(', ') || 'Steady';
}

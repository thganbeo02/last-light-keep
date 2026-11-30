// The battle report: what every tower, soldier, spell and the hero did, where the gold came from and went, and how
// the Keep was hurt. The engine counts as it plays (g.report); the end screen's "View details" and the simulator read it.
import type { HeroAbility } from '../content/heroes.ts';
import type { DamageKind, Enemy } from './enemies.ts';
import type { Soldier } from './soldiers.ts';
import type { SpellKey } from './spells.ts';
import type { Game } from './state.ts';
import type { Tower } from './towers.ts';

export type HeroPart = 'hero' | 'kindle' | 'ward' | 'gate' | 'coal';
/** Who dealt a hit: a tower, a soldier (a Barracks', a militiaman or the hero), the hero or one of their skills, a spell. */
export type By = Tower | Soldier | HeroPart | SpellKey | null | undefined;

export interface TowerLine { id: number; born: number; gone: number | null; type: string; lvl: number; spec: string | null; spend: number; dmg: number; kills: number; shots: number; idle: number; drum: number; rally: number; sold: boolean }
export interface HeroReport {
  key: string; falls: number; fallWaves: number[]; down: number;
  dealt: number; taken: number; prevented: { armor: number; shield: number; gate: number; aura: number };
  kills: number; held: number; holdT: number; healed: number; walked: number; moves: number;
  casts: Partial<Record<HeroAbility, number>>; parts: Record<HeroPart, number>;
  revived: number; extraAttacks: number; pushes: number; coalGold: number;
}
export interface SpellLine { casts: number; dmg: number; kills: number; hit: number; holdT: number }
export interface WaveLine { start: number; end: number | null; early: boolean; castle: number }
export interface Report {
  hero: HeroReport | null;
  towers: Record<number, TowerLine>;
  soldiers: { deaths: number; kills: number; dmg: number; holdT: number; taken: Record<string, number> };
  spells: Record<string, SpellLine>;
  castle: { byType: Record<string, number>; leaked: number; low: number; lowWave: number };
  kinds: Record<DamageKind, number>; overkill: number; other: number;
  gold: { start: number; kills: number; coal: number; early: number; clear: number; built: number; upgraded: number; refunds: number };
  waves: WaveLine[]; skipped: number; extraAttacks: number;
}

export function newReport(g: Game): Report {
  const h = g.hero;
  return {
    hero: h && {
      key: h.key, falls: 0, fallWaves: [], down: 0, dealt: 0, taken: 0, prevented: { armor: 0, shield: 0, gate: 0, aura: 0 },
      kills: 0, held: 0, holdT: 0, healed: 0, walked: 0, moves: 0, casts: {}, parts: { hero: 0, kindle: 0, ward: 0, gate: 0, coal: 0 },
      revived: 0, extraAttacks: 0, pushes: 0, coalGold: 0,
    },
    towers: {}, soldiers: { deaths: 0, kills: 0, dmg: 0, holdT: 0, taken: {} }, spells: {},
    castle: { byType: {}, leaked: 0, low: g.hp, lowWave: 0 },
    kinds: { phys: 0, magic: 0, true: 0 }, overkill: 0, other: 0,
    gold: { start: g.gold, kills: 0, coal: 0, early: 0, clear: 0, built: 0, upgraded: 0, refunds: 0 },
    waves: [], skipped: 0, extraAttacks: 0,
  };
}

export const towerLine = (g: Game, t: Tower): TowerLine => {
  const l = g.report.towers[t.id] ??= { id: t.id, born: g.time, gone: null, type: t.type, lvl: t.lvl, spec: t.spec, spend: t.spend, dmg: 0, kills: 0, shots: 0, idle: 0, drum: 0, rally: 0, sold: false };
  l.lvl = t.lvl; l.spec = t.spec; l.spend = t.spend;
  return l;
};
export const spellLine = (g: Game, k: SpellKey) => g.report.spells[k] ??= { casts: 0, dmg: 0, kills: 0, hit: 0, holdT: 0 };
export const isMilitia = (s: Soldier) => !('type' in s.host);

type Owner = { hero: HeroPart } | { tower: Tower } | { soldiers: true } | { spell: SpellKey } | null;
function owner(g: Game, by: By): Owner {
  if (!by) return null;
  if (typeof by === 'string') return by === 'militia' || by === 'catapult' || by === 'nova' ? { spell: by } : { hero: by };
  if ('host' in by) return by === g.hero?.unit ? { hero: 'hero' } : isMilitia(by) ? { spell: 'militia' } : { soldiers: true };
  return by.type === 'barracks' ? { soldiers: true } : { tower: by };
}

/** A hit that took `dealt` health off an enemy (and `over` more than it had left). */
export function noteHit(g: Game, dealt: number, over: number, kind: DamageKind, by: By) {
  const r = g.report, o = owner(g, by);
  r.kinds[kind] += dealt; r.overkill += over;
  if (!o) r.other += dealt;
  else if ('hero' in o) { r.hero && (r.hero.dealt += dealt, r.hero.parts[o.hero] += dealt); }
  else if ('tower' in o) towerLine(g, o.tower).dmg += dealt;
  else if ('soldiers' in o) r.soldiers.dmg += dealt;
  else spellLine(g, o.spell).dmg += dealt;
}

export function noteKill(g: Game, e: Enemy, by: By, reward: number, embers: number) {
  const r = g.report, o = owner(g, by);
  r.gold.kills += reward - embers; r.gold.coal += embers;
  if (r.hero) r.hero.coalGold += embers;
  if (!o) return;
  if ('hero' in o) { if (r.hero) r.hero.kills++; }
  else if ('tower' in o) towerLine(g, o.tower).kills++;
  else if ('soldiers' in o) r.soldiers.kills++;
  else spellLine(g, o.spell).kills++;
}

/** Damage an enemy did to the Keep. */
export function noteLeak(g: Game, e: Enemy, dmg: number) {
  const c = g.report.castle, w = g.report.waves[g.wave - 1];
  c.leaked++; c.byType[e.type] = (c.byType[e.type] ?? 0) + dmg;
  if (w) w.castle += dmg;
  if (g.hp < c.low) { c.low = g.hp; c.lowWave = g.wave; }
}

/** Damage a soldier or the hero took (after armour and protection), and what armour prevented. */
export function noteSoldierHurt(g: Game, s: Soldier, taken: number, armor: number) {
  const r = g.report;
  if (s === g.hero?.unit) { if (r.hero) { r.hero.taken += taken; r.hero.prevented.armor += armor; } return; }
  r.soldiers.taken[s.type] = (r.soldiers.taken[s.type] ?? 0) + taken;
}

/** Time a soldier spent holding an enemy in melee. */
export function noteHold(g: Game, s: Soldier, dt: number) {
  if (isMilitia(s)) spellLine(g, 'militia').holdT += dt; else g.report.soldiers.holdT += dt;
}

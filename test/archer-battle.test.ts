import { expect, it } from 'vitest';
import { ARCHER_TIERS, archerCrewLayout, archerFrame, archerSlot, archerTier } from '../src/archer-battle.ts';

it('keeps the specialisation artwork selected across rank upgrades', () => {
  expect([1, 2, 3].map(lvl => archerTier(lvl, null))).toEqual([0, 1, 2]);
  expect([3, 4, 5].map(lvl => archerTier(lvl, 'a'))).toEqual([3, 3, 3]);
  expect([3, 4, 5].map(lvl => archerTier(lvl, 'b'))).toEqual([4, 4, 4]);
  expect(ARCHER_TIERS.map(tier => tier.crew.length)).toEqual([1, 1, 2, 1, 2]);
  expect(ARCHER_TIERS.map((_, tier) => archerCrewLayout(tier, true).length)).toEqual([1, 1, 2, 1, 3]);
});

it('rotates the active archer and assigns another slot to a second arrow', () => {
  expect([0, 1, 2].map(shot => archerSlot(shot, 2))).toEqual([0, 1, 0]);
  expect([0, 1].map(arrow => archerSlot(2, 3, arrow))).toEqual([2, 0]);
});

it('draws and aims as the cooldown runs down, keeping the bow ready when idle', () => {
  expect([.6, .33, .2, .05].map(cool => archerFrame(cool, true, Infinity))).toEqual([0, 1, 2, 3]);
  expect(archerFrame(0, false, Infinity)).toBe(0);
});

it('releases and recovers after a real shot, even when its target has already fallen', () => {
  expect(archerFrame(.6, false, 0)).toBe(4);
  expect(archerFrame(.54, true, .06)).toBe(4);
  expect(archerFrame(.45, false, .15)).toBe(5);
  expect(archerFrame(.2, true, .2)).toBe(2);
});

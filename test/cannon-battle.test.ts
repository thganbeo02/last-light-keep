import { describe, expect, it } from 'vitest';
import { cannonHeading, cannonMuzzle, cannonTier, gunnerFrame, turnCannon } from '../src/cannon-battle.ts';

describe('painted cannon', () => {
  it('turns the shortest way in 120 ms steps and holds its heading while idle', () => {
    const aim = { heading: 0, nextStep: null };
    const target = cannonHeading(0, -1);
    turnCannon(aim, target, 0);
    turnCannon(aim, target, .119);
    expect(aim.heading).toBe(0);
    turnCannon(aim, target, .12);
    expect(aim.heading).toBe(7);
    turnCannon(aim, target, .24);
    expect(aim.heading).toBe(6);
    turnCannon(aim, null, 1);
    expect(aim).toEqual({ heading: 6, nextStep: null });
  });

  it('uses the fire event for release and recovery and the cooldown for priming', () => {
    expect(gunnerFrame(.1, false, Infinity)).toBe(0);
    expect(gunnerFrame(.1, true, Infinity)).toBe(1);
    expect([0, .075, .175, .385, .645].map(age => gunnerFrame(2, true, age))).toEqual([2, 3, 4, 5, 0]);
  });

  it('mirrors the muzzle with the artwork for each projectile-firing form', () => {
    for (const tier of [0, 1, 2, cannonTier(3, 'a')]) {
      const [right, y] = cannonMuzzle(tier, 1);
      const [left, mirrorY] = cannonMuzzle(tier, 3);
      expect(right).toBeGreaterThan(0);
      expect(left).toBeCloseTo(-right);
      expect(mirrorY).toBeCloseTo(y);
    }
  });
});

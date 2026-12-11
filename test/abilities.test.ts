import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/content/abilities.ts';
import { SPEC } from '../src/content/towers.ts';

describe('specialisation abilities', () => {
  const specs = Object.entries(ABILITIES).flatMap(([t, o]) => Object.entries(o).map(([k, list]) => ({ t, k, list })));
  it('covers every Archer, Cannon and Frost specialisation with three defaults', () => {
    expect(specs.map(s => SPEC[s.t as keyof typeof SPEC][s.k as 'a' | 'b'].name)).toEqual(
      ['Longbow', 'Volley', 'Siege Mortar', 'Scattergun', 'Deep Freeze', 'Glacier Field']);
    for (const s of specs) expect(s.list.filter(a => !a.reserve)).toHaveLength(3);
  });
  it('gives each ability three costs and stats of one or three values', () => {
    for (const a of specs.flatMap(s => s.list)) {
      expect(a.gold.every(g => g > 0), a.name).toBe(true);
      expect(a.stats.length, a.name).toBeGreaterThan(0);
      for (const [, v] of a.stats) expect([1, 3], a.name).toContain(v.length);
      if (Array.isArray(a.cd)) expect(a.cd, a.name).toHaveLength(3);
    }
  });
  it('has unique names', () => {
    const names = specs.flatMap(s => s.list.map(a => a.name));
    expect(new Set(names).size).toBe(names.length);
  });
});

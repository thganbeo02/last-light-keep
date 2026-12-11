// Level 4 specialisation abilities: the design in docs/MVP.md ("Proposed default abilities"), as data the Almanac
// reads. A tower buys two of a specialisation's three defaults; `reserve` ones are War Council candidates. Playtest
// values, with Wide Formation implemented in battle. Each stat is [label, values, unit].

export type AbilityStat = [label: string, values: number[], unit?: string];
export interface Ability {
  name: string;
  text: string;
  /** Gold for Rank I / II / III. */
  gold: [number, number, number];
  /** Cooldown in seconds: one value, or one per rank. */
  cd?: number | [number, number, number];
  stats: AbilityStat[];
  reserve?: true;
}
export type AbilityTower = 'arrow' | 'cannon' | 'frost';

const A = (name: string, text: string, gold: Ability['gold'], stats: AbilityStat[], cd?: Ability['cd'], reserve?: true): Ability =>
  ({ name, text, gold, stats, ...(cd !== undefined && { cd }), ...(reserve && { reserve }) });

export const WIDE_FORMATION_DAMAGE = [45, 65, 85] as const;
export const WIDE_FORMATION = A('Wide Formation', 'Recruit a third archer who fires at an enemy the other two have not targeted.',
  [95, 80, 100], [['Extra arrows', [1]], ['Extra arrow damage', [...WIDE_FORMATION_DAMAGE], '%']]);

export const ABILITIES: Record<AbilityTower, Record<'a' | 'b', Ability[]>> = {
  arrow: {
    a: [ // Longbow
      A('Bodkin Point', 'Heavy arrows ignore part of the target’s armor.', [90, 75, 95], [['Armor ignored', [25, 40, 55], '%']]),
      A('Far Shot', 'Arrows hit harder against distant enemies.', [85, 75, 90], [['Bonus damage', [20, 30, 40], '%'], ['Enemy at least', [8], ' tiles away']]),
      A('Finish the Hunt', 'Swaps a shot for a heavy one against a weakened target. Stays ready until one qualifies.', [130, 95, 115],
        [['Target below', [25, 30, 35], '% health'], ['Shot damage', [1.8], '×']], 10),
      A('Pinning Shot', 'The next hit slows a ground enemy.', [115, 90, 110], [['Slow', [40], '%'], ['Slow time', [1.5], 's']], [12, 10, 8], true),
    ],
    b: [ // Volley
      WIDE_FORMATION,
      A('Crossfire', 'Volley hits mark enemies. The next hit from a different Archer tower consumes the mark.', [110, 90, 110],
        [['Mark time', [2], 's'], ['Bonus damage', [15, 22, 30], '%']]),
      A('Sky Screen', 'With two flyers in range, two arrows go to distinct flyers.', [90, 75, 90], [['Flyers needed', [2]], ['Bonus damage', [20, 35, 50], '%']]),
      A('Rolling Release', 'A volley that hits three or more enemies speeds up the next reload.', [105, 85, 105], [['Faster reload', [10, 16, 22], '%']], undefined, true),
    ],
  },
  cannon: {
    a: [ // Siege Mortar
      A('Breaker Shells', 'Enemies at the blast center take the hit with extra armor penetration.', [115, 90, 110], [['Armor ignored at center', [50, 60, 70], '%'], ['Center radius', [1], ' tile']]),
      A('Rangefinder', 'Shells fly faster, and the lead is recalculated.', [95, 80, 95], [['Shorter flight time', [15, 25, 35], '%']]),
      A('Split Fuse', 'The next shell leaves a delayed charge farther along the route.', [145, 110, 135],
        [['Charge distance', [1.5], ' tiles'], ['Delay', [0.8], 's'], ['Charge damage', [35, 50, 65], '%'], ['Charge radius', [1.3], ' tiles']], 9),
    ],
    b: [ // Scattergun
      A('Wide Choke', 'A wider cone.', [110, 85, 105], [['Cone angle', [85, 100, 115], '°']]),
      A('Close Quarters', 'Bonus damage to ground enemies right in front of the barrel.', [100, 85, 100], [['Within', [1.75], ' tiles'], ['Bonus damage', [15, 25, 35], '%']]),
      A('Repulse', 'A blast hitting two or more ground enemies knocks the nearest survivors back. Bosses are immune.', [140, 105, 125],
        [['Enemies pushed', [2]], ['Push distance', [0.3, 0.45, 0.6], ' tiles']], 8),
    ],
  },
  frost: {
    a: [ // Deep Freeze
      A('Bore Lance', 'Shards ignore part of the target’s magic resistance.', [90, 75, 95], [['Magic resist ignored', [20, 35, 50], '%']]),
      A('Cold Reservoir', 'While idle it banks charges. The next shard spends them all.', [110, 90, 110],
        [['Max charges', [2, 3, 4]], ['Charge time', [1.5], 's'], ['Bonus per charge', [14], ' magic damage']]),
      A('Crystal Lock', 'The next hit freezes the target. Bosses are slowed instead.', [135, 105, 125], [['Freeze time', [0.5, 0.7, 0.9], 's'], ['Boss slow', [90], '%']], [12, 10, 8]),
      A('Cold Pursuit', 'Keeps firing shards at a target that just left range.', [105, 85, 105], [['Extra shards', [2]], ['Extra range', [0.8, 1.2, 1.6], ' tiles']], undefined, true),
    ],
    b: [ // Glacier Field
      A('Rime Chips', 'The burst also hits other enemies.', [95, 80, 100], [['Extra enemies', [3, 4, 5]], ['Damage', [30, 40, 50], '% of a shard']]),
      A('Glacier Wake', 'The next ground hit leaves a strip of ice back along the route.', [120, 90, 110],
        [['Strip distance', [1.8, 2.5, 3.2], ' tiles'], ['Strip time', [3], 's'], ['Slow', [35], '%']], 7),
      A('Whiteout', 'A burst catching four or more ground enemies weakens them against soldiers.', [140, 110, 130],
        [['Less damage to soldiers', [15, 22, 30], '%'], ['Lasts', [3], 's']], 8),
      A('Hail Relay', 'A burst hitting three or more enemies sends a damage-free second burst at another cluster.', [120, 95, 110],
        [['Radius', [0.8, 1.1, 1.4], ' tiles'], ['Slow', [40], '%'], ['Slow time', [2], 's']], 8, true),
    ],
  },
};

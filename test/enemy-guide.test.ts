import { expect, it } from 'vitest';
import { enemyGuide } from '../src/enemy-guide.ts';
import { MAPS } from '../src/content/maps.ts';

it('reports actual first spawns in campaign order, skipping empty boss lists and rounded zeros', () => {
  expect(enemyGuide('runner').firstSeen).toBe('Millbrook Lane, wave 1');
  expect(enemyGuide('soldier').firstSeen).toBe('Millbrook Lane, wave 2');
  expect(enemyGuide('brute').firstSeen).toBe('River Crossing, wave 5');
  expect(enemyGuide('golem').firstSeen).toBe('Highland Pass, wave 6');
  expect(enemyGuide('boss').firstSeen).toBe('Highland Pass, wave 6');
  const fields = MAPS.find(m => m.key === 'fields')!;
  const wave = fields.script!.findIndex(w => 'shaman' in w) + 1;
  expect(enemyGuide('shaman').firstSeen).toBe(wave ? `Millbrook Fields, wave ${wave}` : 'Mire’s Edge, wave 5');
});

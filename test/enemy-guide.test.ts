import { expect, it } from 'vitest';
import { enemyGuide } from '../src/enemy-guide.ts';

it('reports actual first spawns in campaign order, skipping empty boss lists and rounded zeros', () => {
  expect(enemyGuide('runner').firstSeen).toBe('Millbrook Lane, wave 1');
  expect(enemyGuide('soldier').firstSeen).toBe('Millbrook Lane, wave 2');
  expect(enemyGuide('brute').firstSeen).toBe('River Crossing, wave 5');
  expect(enemyGuide('golem').firstSeen).toBe('Highland Pass, wave 6');
  expect(enemyGuide('boss').firstSeen).toBe('Highland Pass, wave 6');
  expect(enemyGuide('shaman').firstSeen).toBe('Millbrook Fields, wave 4');
});

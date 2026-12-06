import runnerSprintUrl from './art/battle/runner-sprint.png';
import orcMarchUrl from './art/battle/orc-march.png';

// Divide the base size by this to get the sprite reference height in tiles.
export const ENEMY_HEIGHT_DIVISOR = 6;

export const ENEMY_WALKS = {
  runner: { url: runnerSprintUrl, width: 125, height: 157, columns: 5, frames: 10, baseline: 148, contactHeight: 140, frameTime: .07 },
  soldier: { url: orcMarchUrl, width: 122, height: 161, columns: 4, frames: 8, baseline: 159, contactHeight: 155, frameTime: .12 },
};

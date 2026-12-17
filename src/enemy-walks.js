import runnerSprintUrl from './art/battle/runner-sprint.webp';
import orcMarchUrl from './art/battle/orc-march.webp';
import ogreWalkUrl from './art/battle/ogre-walk.webp';
import shamanWalkUrl from './art/battle/shaman-walk.webp';

// Divide the base size by this to get the sprite reference height in tiles.
export const ENEMY_HEIGHT_DIVISOR = 6;

export const ENEMY_WALKS = {
  shaman: { url: shamanWalkUrl, width: 180, height: 170, columns: 4, frames: 11, baseline: 164, contactHeight: 147, frameTime: .13 },
  runner: { url: runnerSprintUrl, width: 125, height: 157, columns: 5, frames: 10, baseline: 148, contactHeight: 140, frameTime: .07 },
  brute: { url: ogreWalkUrl, width: 196, height: 200, columns: 4, frames: 12, baseline: 198, contactHeight: 197, frameTime: .18 },
  soldier: { url: orcMarchUrl, width: 122, height: 161, columns: 4, frames: 8, baseline: 159, contactHeight: 155, frameTime: .12 },
};

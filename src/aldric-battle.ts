import { HERO_SWING } from './content/heroes.ts';

export const ALDRIC_ART = { width: 180, height: 185, baseline: 175, contactHeight: 147.5 };
export const ALDRIC_IDLE = { frames: 8, frameTime: .18, braceFrame: 2 };
export const ALDRIC_RUN = { row: 1, frames: 8, tilesPerFrame: .34 };
export const ALDRIC_ATTACK = { starts: [0, .04, .10, .15, .19, .22, .27, .30] };
export const ALDRIC_HIT = { starts: [0, .09, .20], duration: .34 };

/** The first slash appears at the engine's .15 s melee contact. */
export function aldricPose(time: number, attack: number | undefined, moving: boolean, walked: number, hitAge: number, braced: boolean) {
  if (hitAge < ALDRIC_HIT.duration) {
    const frame = hitAge < ALDRIC_HIT.starts[1] ? 0 : hitAge < ALDRIC_HIT.starts[2] ? 1 : 2;
    const recoil = 3.5 * Math.min(1, hitAge / .075) * Math.min(1, (ALDRIC_HIT.duration - hitAge) / .19);
    return { row: 3, frame, recoil, flash: .78 * Math.max(0, 1 - hitAge / .076) };
  }
  const pose = { recoil: 0, flash: 0 };
  if (attack !== undefined) {
    let frame = 0;
    while (attack >= ALDRIC_ATTACK.starts[frame + 1]) frame++;
    return { ...pose, row: 2, frame };
  }
  if (moving) return { ...pose, row: ALDRIC_RUN.row, frame: Math.floor(walked / ALDRIC_RUN.tilesPerFrame) % ALDRIC_RUN.frames };
  return { ...pose, row: 0, frame: braced ? ALDRIC_IDLE.braceFrame : Math.floor(time / ALDRIC_IDLE.frameTime) % ALDRIC_IDLE.frames };
}

// V2, the chibi Aldric (mockups/art/aldric-v2, packed as src/art/battle/aldric-v2-*.webp). Three sheets, sizes in the packed
// pixels: `anchorX` is the feet centre in a cell, `contactHeight` the standing figure's height. There is no hit sheet:
// a hit holds the ready cel (attack frame 1) with the code recoil and a white flash.
export const ALDRIC_V2 = {
  idle: { width: 209, height: 209, baseline: 196.5, contactHeight: 184.2, anchorX: 104.25, columns: 6, frames: 12, frameTime: .12 },
  run: { width: 256, height: 235, baseline: 222, contactHeight: 197.5, anchorX: 156, columns: 4, frames: 8 },
  attack: { width: 243, height: 250, baseline: 236.25, contactHeight: 199.1, anchorX: 121.5, columns: 8, frames: 8,
    // Scale the draft timing so frame 5 lands on melee contact.
    starts: [0, .05, .12, .22, .27, .39, .47, .54].map(t => Math.round(t * 1000 * HERO_SWING.contact / .27) / 1000) },
} as const;
export type AldricSheet = keyof typeof ALDRIC_V2;

/** The V2 cel to draw: the same inputs as aldricPose. */
export function aldricPoseV2(time: number, attack: number | undefined, moving: boolean, walked: number, hitAge: number, braced: boolean) {
  const hit = hitAge < ALDRIC_HIT.duration ? aldricPose(0, undefined, false, 0, hitAge, false) : null;
  const pose = { recoil: hit?.recoil ?? 0, flash: hit ? .78 * Math.max(0, 1 - hitAge / .076) : 0 };
  if (hit) return { ...pose, sheet: 'attack' as AldricSheet, frame: 0 };
  if (attack !== undefined) {
    const { starts } = ALDRIC_V2.attack;
    let frame = 0;
    while (frame + 1 < starts.length && attack >= starts[frame + 1]) frame++;
    return { ...pose, sheet: 'attack' as AldricSheet, frame };
  }
  if (moving) return { ...pose, sheet: 'run' as AldricSheet, frame: Math.floor(walked / ALDRIC_RUN.tilesPerFrame) % ALDRIC_V2.run.frames };
  if (braced) return { ...pose, sheet: 'attack' as AldricSheet, frame: 0 };
  return { ...pose, sheet: 'idle' as AldricSheet, frame: Math.floor(time / ALDRIC_V2.idle.frameTime) % ALDRIC_V2.idle.frames };
}

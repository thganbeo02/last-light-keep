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

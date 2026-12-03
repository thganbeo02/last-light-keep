const attackFrames = [.04, .10, .15, .19, .22, .27, .30];

/** The first slash appears at the engine's .15 s melee contact. */
export function aldricPose(time: number, attack: number | undefined, moving: boolean, walked: number, hitAge: number, braced: boolean) {
  if (hitAge < .34) {
    const frame = hitAge < .09 ? 0 : hitAge < .20 ? 1 : 2;
    const recoil = 3.5 * Math.min(1, hitAge / .075) * Math.min(1, (.34 - hitAge) / .19);
    return { row: 3, frame, recoil, flash: .78 * Math.max(0, 1 - hitAge / .076) };
  }
  const pose = { recoil: 0, flash: 0 };
  if (attack !== undefined) {
    let frame = 0;
    while (attack >= attackFrames[frame]) frame++;
    return { ...pose, row: 2, frame };
  }
  if (moving) return { ...pose, row: 1, frame: Math.floor(walked / .34) % 8 };
  return { ...pose, row: 0, frame: braced ? 2 : Math.floor(time / .18) % 8 };
}

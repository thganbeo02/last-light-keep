// Atlas cells use 256 px images. Offsets and placement use the workshop's 512 px board.
export const CANNON_CELL = 256;
export const CANNON_BOARD = 512;
export const CANNON_SCALE = .23;
export const GUNNER_SCALE = .145;
export const GUNNER_FOOT = 442;
const STEP = .12;

export const CANNON_ART = [
  { key: 'cannon-1-battle', crew: 0, foot: 461, muzzle: [[226, 71], [194, 98], [128, 85], [199, 16], [128, 4]] },
  { key: 'cannon-2-battle', crew: 1, foot: 461, muzzle: [[232, 74], [199, 101], [128, 113], [201, 17], [128, 5]] },
  { key: 'twin-battery-battle', crew: 2, foot: 461, muzzle: [[211, 82], [170, 112], [88, 112], [220, 43], [89, 13]] },
  { key: 'siege-mortar-battle', crew: 2, foot: 467, muzzle: [[185, 65], [173, 76], [128, 80], [188, 54], [128, 30]] },
  { key: 'scattershot-battle', crew: 3, foot: 481, muzzle: [[214, 90], [197, 104], [128, 130], [199, 50], [128, 30]] },
] as const;

export const CANNON_VIEWS = [
  [2, 1], [3, 1], [4, 1], [3, -1],
  [2, -1], [5, -1], [6, 1], [5, 1],
] as const;

export interface CannonAim {
  heading: number;
  nextStep: number | null;
}

export function cannonTier(level: number, spec: 'a' | 'b' | null): number {
  return spec === 'a' ? 3 : spec === 'b' ? 4 : level - 1;
}

export function cannonHeading(dx: number, dz: number): number {
  return (Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8;
}

export function turnCannon(aim: CannonAim, target: number | null, time: number): void {
  if (target === null || aim.heading === target) {
    aim.nextStep = null;
    return;
  }
  aim.nextStep ??= time + STEP;
  while (time >= aim.nextStep && aim.heading !== target) {
    const clockwise = (target - aim.heading + 8) % 8;
    aim.heading = (aim.heading + (clockwise <= 4 ? 1 : 7)) % 8;
    aim.nextStep += STEP;
  }
  if (aim.heading === target) aim.nextStep = null;
}

export function gunnerFrame(cool: number, tracking: boolean, shotAge: number): number {
  if (shotAge < .075) return 2;
  if (shotAge < .175) return 3;
  if (shotAge < .385) return 4;
  if (shotAge < .645) return 5;
  return tracking && cool <= .15 ? 1 : 0;
}

export function cannonRecoil(heading: number, frame: number): [number, number] {
  const distance = frame === 2 ? 13 : frame === 3 ? 6 : 0;
  const angle = heading * Math.PI / 4;
  return [-Math.cos(angle) * distance, -Math.sin(angle) * distance * .55];
}

export function cannonMuzzle(tier: number, heading: number): [number, number] {
  const [cell, side] = CANNON_VIEWS[heading];
  const art = CANNON_ART[tier];
  const [x, y] = art.muzzle[cell - 2];
  const [rx, ry] = cannonRecoil(heading, 2);
  return [((x * 2 - CANNON_BOARD / 2) * side + rx) * CANNON_SCALE,
    (y * 2 - art.foot + ry) * CANNON_SCALE];
}

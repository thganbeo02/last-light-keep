// Shells and rails share an artboard with the crew anchors from the workshop.
export const ARCHER_CELL = 384;
export const ARCHER_BOARD = 512;
export const ARCHER_SCALE = .363;
export const ARCHER_WAIST = 330;
export const ARCHER_RELEASE = [366, 268] as const;
export const ARCHER_TIERS = [
  { crew: [[244, 222, .43]], cutoff: 283, color: 0, width: 107, height: 134, foot: 470 },
  { crew: [[207, 196, .36], [299, 198, .36]], cutoff: 265, color: 0, width: 128, height: 142, foot: 471 },
  { crew: [[161, 184, .34], [249, 184, .33], [329, 179, .34]], cutoff: 237, color: 0, width: 166, height: 168, foot: 470 },
  { crew: [[250, 165, .43]], cutoff: 207, color: 1, width: 97, height: 154, foot: 470 },
  { crew: [[192, 165, .33], [320, 165, .33], [151, 196, .35], [361, 196, .35]], cutoff: 276, color: 1, width: 144, height: 151, foot: 470 },
] as const;

export function archerTier(lvl: number, spec: 'a' | 'b' | null): number {
  return spec === 'a' ? 3 : spec === 'b' ? 4 : lvl - 1;
}

export function archerSlot(shot: number, crewSize: number, arrow = 0): number {
  return (shot + arrow) % crewSize;
}

/** The shot event overrides the cooldown so the release frame follows the real projectile. */
export function archerFrame(cool: number, tracking: boolean, shotAge: number): number {
  if (shotAge < .09) return 4;
  if (shotAge < .19) return 5;
  if (!tracking || cool > .4) return 0;
  if (cool > .27) return 1;
  if (cool > .12) return 2;
  return 3;
}

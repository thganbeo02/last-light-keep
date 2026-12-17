// Small math and noise helpers for the engine. Map plots depend on fbm: changing it moves build pads.

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function hash(x: number, z: number) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
export function vnoise(x: number, z: number) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
export const fbm = (x: number, z: number) => vnoise(x, z) * 0.6 + vnoise(x * 2.1 + 7, z * 2.1 + 3) * 0.3 + vnoise(x * 4.3, z * 4.3) * 0.1;

export interface Vec2 { x: number; z: number }

// A ground range is an ellipse squashed like the painted ground: its reach up and down the screen is RANGE_ASPECT of its reach
// to the sides. Only reach is foreshortened, never movement or flight time.
// The range numbers in the data keep the ground the old 0.75 ellipse covered: each is widened by RANGE_WIDEN, so a range of
// 6.6 reaches 7.1 tiles to the sides and 4.6 up and down. Show players reach(r), the true side reach.
export const RANGE_ASPECT = 0.65;
export const RANGE_WIDEN = Math.sqrt(0.75 / RANGE_ASPECT);
export const reach = (r: number) => r * RANGE_WIDEN;
export function rangeDist2(a: Vec2, b: Vec2) {
  const dx = (a.x - b.x) / RANGE_WIDEN, dz = (a.z - b.z) / (RANGE_ASPECT * RANGE_WIDEN);
  return dx * dx + dz * dz;
}

/** Eases angle a toward b by fraction t along the shorter way round. */
export const lerpAngle = (a: number, b: number, t: number) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };

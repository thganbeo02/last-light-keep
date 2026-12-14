import { smoothPath } from './engine/map.ts';
import { WANDER, formationScale } from './engine/enemies.ts';

// Both overlays follow the rounded path enemies walk, including the same lateral spread.
export const laneColors = ['#ff3b2f', '#3fd9ff', '#c77dff'];
export const rowSpread = .94;
export const roadSpread = (wander = WANDER) => rowSpread + 1.6 * wander;
export const roadTrace = path => Array.from({ length: 121 }, (_, i) => smoothPath(path, path.len * i / 120));

// Outline the spread on both sides of the centreline, tapering at the painted decks.
export function bridgeBand(def, path) {
  const left = [], right = [], dir = { x: 0, z: 0 };
  for (let i = 0; i <= 180; i++) {
    const p = smoothPath(path, path.len * i / 180, undefined, dir);
    const width = roadSpread(def.painted.wander) * formationScale(def, p);
    left.push({ x: p.x + dir.z * width, z: p.z - dir.x * width });
    right.push({ x: p.x - dir.z * width, z: p.z + dir.x * width });
  }
  return left.concat(right.reverse());
}

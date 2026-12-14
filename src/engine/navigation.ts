import { W, H } from './map.ts';
import type { Vec2 } from './math.ts';

// Painted masks store half-open runs of blocked cells, row-major, four cells per tile.
export const SCALE = 4, COLS = W * SCALE, ROWS = H * SCALE;
export function decodeMask(runs: number[]) {
  const cells = new Uint8Array(COLS * ROWS);
  for (let i = 0; i < runs.length; i += 2) cells.fill(1, runs[i], runs[i+1]);
  return cells;
}
export function encodeMask(cells: Uint8Array) {
  const runs: number[] = [];
  for (let i = 0; i <= cells.length; i++) if (!!cells[i] !== !!cells[i-1]) runs.push(i);
  return runs;
}
export function navigation(runs: number[], pads: number[][]) {
  const cells = decodeMask(runs);
  for (const [x,z] of pads) {
    for (let j = Math.max(0, Math.floor((z-1)*SCALE)); j < Math.min(ROWS,(z+1)*SCALE); j++)
      for (let i = Math.max(0, Math.floor((x-1)*SCALE)); i < Math.min(COLS,(x+1)*SCALE); i++)
        if (((i+.5)/SCALE-x)**2 + (((j+.5)/SCALE-z)/.75)**2 <= 1) cells[j*COLS+i] = 1;
  }
  return cells;
}
const cell = (p: Vec2) => {
  const x = Math.floor((p.x+W/2)*SCALE), z = Math.floor((p.z+H/2)*SCALE);
  return x>=0 && x<COLS && z>=0 && z<ROWS ? z*COLS+x : -1;
};
const centre = (i: number) => ({ x: (i%COLS+.5)/SCALE-W/2, z: (Math.floor(i/COLS)+.5)/SCALE-H/2 });
export const openGround = (mask: Uint8Array, p: Vec2) => mask[cell(p)] === 0;

// Spawn and formation slots can overlap scenery. Never adjust a player's destination.
export function nearestGround(mask: Uint8Array, p: Vec2) {
  if (openGround(mask,p)) return p;
  let best = Infinity, point = p;
  for (let i=0; i<mask.length; i++) if (!mask[i]) {
    const q = centre(i), d = (p.x-q.x)**2+(p.z-q.z)**2;
    if (d < best) { best = d; point = q; }
  }
  return point;
}

// Traverse every cell touched by a segment. A diagonal cannot squeeze between two blocked corners.
export function visible(mask: Uint8Array, a: Vec2, b: Vec2) {
  let i = cell(a);
  const end = cell(b);
  if (i < 0 || end < 0 || mask[i] || mask[end]) return false;
  const dx = (b.x-a.x)*SCALE, dz = (b.z-a.z)*SCALE;
  const sx = Math.sign(dx), sz = Math.sign(dz)*COLS;
  const x = (a.x+W/2)*SCALE, z = (a.z+H/2)*SCALE;
  let tx = dx ? (Math.floor(x)+(dx>0?1:0)-x)/dx : Infinity;
  let tz = dz ? (Math.floor(z)+(dz>0?1:0)-z)/dz : Infinity;
  while (i !== end) {
    const u = i%COLS === end%COLS ? Infinity : tx;
    const v = Math.floor(i/COLS) === Math.floor(end/COLS) ? Infinity : tz;
    if (Math.abs(u-v)<1e-9) {
      if (mask[i+sx] || mask[i+sz]) return false;
      i += sx+sz; tx += 1/Math.abs(dx); tz += 1/Math.abs(dz);
    } else if (u<v) { i += sx; tx += 1/Math.abs(dx); }
    else { i += sz; tz += 1/Math.abs(dz); }
    if (mask[i]) return false;
  }
  return true;
}

// A* with a min-heap. Smooth the resulting chain by walking to the furthest visible waypoint.
export function findRoute(mask: Uint8Array, from: Vec2, to: Vec2): Vec2[] | null {
  if (visible(mask,from,to)) return [to];
  const start = cell(from), end = cell(to);
  if (start<0 || end<0 || mask[start] || mask[end]) return null;
  const prev = new Int32Array(mask.length).fill(-1), cost = new Float64Array(mask.length).fill(Infinity);
  const closed = new Uint8Array(mask.length);
  const heap: { i: number; f: number }[] = [];
  function push(i: number) {
    const f = cost[i]+Math.hypot(i%COLS-end%COLS,Math.floor(i/COLS)-Math.floor(end/COLS));
    let k = heap.length;
    while (k && heap[(k-1)>>1].f > f) { heap[k] = heap[(k-1)>>1]; k = (k-1)>>1; }
    heap[k] = { i, f };
  }
  cost[start] = 0; push(start);
  while (heap.length) {
    const { i } = heap[0], tail = heap.pop()!;
    if (i === end) break;
    if (heap.length) {
      let k = 0;
      while (2*k+1 < heap.length) {
        let child = 2*k+1;
        if (heap[child+1]?.f < heap[child].f) child++;
        if (heap[child].f >= tail.f) break;
        heap[k] = heap[child]; k = child;
      }
      heap[k] = tail;
    }
    if (closed[i]) continue;
    closed[i] = 1;
    for (let dz=-1; dz<=1; dz++) for (let dx=-1; dx<=1; dx++) {
      const j = i+dz*COLS+dx;
      if (i%COLS+dx<0 || i%COLS+dx>=COLS || mask[j] !== 0 || closed[j]) continue;
      if (dx && dz && (mask[i+dx] || mask[i+dz*COLS])) continue;
      const d = cost[i]+(dx && dz ? Math.SQRT2 : 1);
      if (d < cost[j]) { cost[j]=d; prev[j]=i; push(j); }
    }
  }
  if (prev[end]<0) return null;
  const chain = [to], route: Vec2[] = [];
  for (let i=end; i>=0; i=prev[i]) chain.push(centre(i));
  let at = from;
  while (chain.length) {
    const next = chain.findIndex(p=>visible(mask,at,p));
    if (next<0) return null;
    at = chain[next]; route.push(at); chain.length = next;
  }
  return route;
}

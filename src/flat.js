// The battlefield, drawn straight down on a 2D canvas: Millbrook's painting, or a painted-style map for the others.
// It only reads the engine's battle (G) and plays a few of its events; main.js passes the same world-to-screen
// mapping it uses for taps, menus and the HUD, so they line up. See mockups/map-study.html for the look it comes from.
import { RANGE_ASPECT, reach } from './engine/math.ts';
import { W, H } from './engine/map.ts';
import { ALDRIC_V2, aldricPoseV2 } from './aldric-battle.ts';
import { ARCHER_CELL, ARCHER_BOARD, ARCHER_RELEASE, ARCHER_SCALE, ARCHER_WAIST, ARCHER_TIERS, archerCrewLayout, archerFrame, archerSlot, archerTier } from './archer-battle.ts';
import { CANNON_ART, CANNON_BOARD, CANNON_CELL, CANNON_SCALE, CANNON_VIEWS, GUNNER_FOOT, GUNNER_SCALE,
  cannonHeading, cannonMuzzle, cannonRecoil, cannonTier, gunnerFrame, turnCannon } from './cannon-battle.ts';
import archerTowersUrl from './art/battle/archer-animation.webp';
import archerCrewUrl from './art/battle/archer-crew.webp';
import millbrookUrl from './art/battle/millbrook-lane.webp';
import fieldsUrl from './art/battle/millbrook-fields.webp';
import { FROST_FOOT, FROST_MAGE_SIZE, FROST_MAGE_WAIST, FROST_MAGE_X, FROST_MAGE_Y, FROST_SCALE, frostRow } from './frost-battle.ts';
import { ENEMY_HEIGHT_DIVISOR, ENEMY_WALKS as enemyWalkArt } from './enemy-walks.js';
import { BATTLE_ART_PIXELS_PER_TILE as S, ENEMY_HEIGHT, HERO_ART_HEIGHT, UNIT_SCALE } from './battle-unit-scale.js';

// each painted battle's plate, by map key; all share Millbrook Lane's 64 × 36-tile framing
const PLATES = Object.fromEntries(Object.entries({ mill: millbrookUrl, fields: fieldsUrl }).map(([key, url]) => { const img = new Image(); img.src = url; return [key, img]; }));
const archerTowers = new Image();
archerTowers.src = archerTowersUrl;
const archerCrew = new Image();
archerCrew.src = archerCrewUrl;
const ENEMY_WALKS = Object.fromEntries(Object.entries(enemyWalkArt).map(([key, walk]) => {
  const image = new Image();
  image.src = walk.url;
  return [key, { ...walk, image }];
}));
const millSprites = Object.fromEntries(Object.entries(import.meta.glob([
  './art/battle/{aldric-v2-*,cannon-crew,*-battle,frost-spire,frost-mage}.webp',
  './art/almanac/{barracks-*,frost-a,frost-b,u_*}.webp',
], { eager: true, import: 'default' })).map(([file, url]) => {
  const img = new Image();
  img.src = url;
  return [file.split('/').pop().slice(0, -5), img];
}));
function paintSprite(key, width, height, flip = false) {
  const img = millSprites[key];
  if (!img?.naturalWidth) return false;
  const scale = Math.min(width / img.naturalWidth, height / img.naturalHeight);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  ctx.save(); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
  return true;
}

// the Millbrook painting's scenery beyond the board, in tiles (it is 64 × 36 tiles)
const MILL_WEST = 9, MILL_NORTH = 2, MILL_SOUTH = 2;
const TH = {
  meadow: { g: ['#6e9e3c', '#82b347', '#98c55a'], road: '#ecd3a0', rim: '#b88d55', ink: '#2c2416', tree: ['#3f7a2c', '#6aa83c', '#9bcf5a'], kind: 'round', liq: ['#3d8fd0', '#6bb8ec', '#2a5a8a'] },
  forest: { g: ['#4c7d33', '#5d8f3c', '#70a447'], road: '#e0c48e', rim: '#9a7444', ink: '#22200f', tree: ['#2c5e2a', '#4a8a36', '#78b44c'], kind: 'round', dense: true },
  mire: { g: ['#55683a', '#64794a', '#768c58'], road: '#cdb487', rim: '#7f6643', ink: '#1e2014', tree: ['#4b5a33', '#6b7d45', '#8ea060'], kind: 'dead', liq: ['#4c5e2c', '#6e823e', '#2e3a1a'] },
  alpine: { g: ['#7b8c5e', '#8d9d6c', '#a3b07e'], road: '#e6d7b2', rim: '#9a8a6a', ink: '#25261e', tree: ['#2e5a44', '#3f7a58', '#5f9a72'], kind: 'pine' },
  snow: { g: ['#c9d8e6', '#dbe7f1', '#eef4f9'], road: '#cfb894', rim: '#8f7a62', ink: '#2a2e3a', tree: ['#2e5a5a', '#3f7a72', '#f4f8fb'], kind: 'snowpine', liq: ['#9fd2ee', '#d4eefb', '#6aa4c8'] },
  ember: { g: ['#4a3d38', '#56473f', '#655349'], road: '#c9aa86', rim: '#6e5240', ink: '#1a1210', tree: ['#2e2420', '#4a3a32', '#6a5446'], kind: 'dead', liq: ['#ff6a1a', '#ffc23a', '#a8280a'] },
};
// The renderer's size unit: a painted walk cycle is size / ENEMY_HEIGHT_DIVISOR tiles tall, any other enemy is drawn 3.5 * size.
function enemySize(type) {
  return ENEMY_HEIGHT[type] * (enemyWalkArt[type] ? ENEMY_HEIGHT_DIVISOR : S / (3.5 * UNIT_SCALE));
}
// enemy looks: skin, body, size (px at 40 px/tile), ears, flying
const EN = {
  runner: ['#8ac05a', '#8a5a30', enemySize('runner'), 1], soldier: ['#6f9a48', '#6a6a72', enemySize('soldier'), 1], sapper: ['#8ac05a', '#a0402a', enemySize('sapper'), 1], shaman: ['#8ac05a', '#6a3a8a', enemySize('shaman'), 1],
  brute: ['#7a9a4a', '#6a4426', enemySize('brute'), 1], rider: ['#7a9a4a', '#7a5030', enemySize('rider'), 1], knight: ['#b8bcc8', '#8a8e9a', enemySize('knight'), 0], golem: ['#8a8a9a', '#5a5a6a', enemySize('golem'), 0],
  gruk: ['#6a8a3a', '#4a3a22', enemySize('gruk'), 1], boss: ['#8a7a7a', '#4a3a3a', enemySize('boss'), 0], flyer: ['#5a3a6a', '#3a2440', enemySize('flyer'), 0, 1], wraith: ['#cfe8ff', '#8ab4d8', enemySize('wraith'), 0, 1],
};

let ctx, th, ink, R = Math.random;
const rnd = (a, b) => a + R() * (b - a);
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function vnoise(seed) { const r = rng(seed), g = []; for (let i = 0; i < 4096; i++) g.push(r());
  const at = (x, y) => g[((y & 63) << 6) | (x & 63)], sm = t => t * t * (3 - 2 * t);
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi), a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }; }
function chaikin(pts, it = 3) { for (let k = 0; k < it; k++) { const o = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
  o.push(pts[pts.length - 1]); pts = o; } return pts; }
function sample(pts, step) { const out = []; let len = 0;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let t = 0; t < d; t += step) out.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d, len + t]); len += d; }
  out.push([...pts[pts.length - 1], len]); return out; }
function segDist(px, py, pts) { let m = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(px - ax - t * dx, py - ay - t * dy)); } return m; }
const P = v => v * S;
function blob(x, y, r, fill, line, lw = 4) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); if (line) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(); } if (fill) { ctx.fillStyle = fill; ctx.fill(); } }
function ell(x, y, rx, ry, fill, line, lw = 4) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(); } }
function poly(pts, fill, line, lw = 4) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.strokeStyle = line; ctx.stroke(); } }
function rrect(x, y, w, h, r, fill, line, lw = 4) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(); } }

// liquid test in tile space (the content's liquid functions take tile coordinates)
function inLiquid(L, x, y) { if (!L) return false;
  if (L.axis === 'z') return Math.abs(x - L.c(y)) < L.w + .6;
  if (L.axis === 'x') return x < L.maxX && Math.abs(y - L.c(x)) < L.w + .6;
  const [cx, cy, rx, ry] = L.lake; return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1; }

// ---------------------------------------------------------------- the generated ground, built once per map
function paintStatic(G) {
  const def = G.def, cv = document.createElement('canvas');
  cv.width = P(W); cv.height = P(H); ctx = cv.getContext('2d');
  th = TH[def.theme] || TH.meadow; ink = th.ink; R = rng(G.map.index * 977 + 13);
  const L = def.liquid, noise = vnoise(G.map.index * 31 + 7), noise2 = vnoise(G.map.index * 53 + 1);
  const roads = G.map.paths.map(p => chaikin(p.pts.map(q => [q.x + W / 2, q.z + H / 2])));
  const pads = G.spots.map(s => [s.x + W / 2, s.z + H / 2]);
  const roadD = (x, y) => Math.min(...roads.map(r => segDist(x, y, r))), RW = 1.15;
  ctx.fillStyle = th.g[1]; ctx.fillRect(0, 0, cv.width, cv.height);
  for (let y = -.5; y < H + 1; y += .35) for (let x = -.5; x < W + 1; x += .35) {
    const n = noise(x * .18, y * .18) * .7 + noise2(x * .5, y * .5) * .3; if (n > .38 && n < .62) continue;
    blob(P(x + rnd(-.15, .15)), P(y + rnd(-.15, .15)), P(rnd(.3, .45)), n < .38 ? th.g[0] : th.g[2]); }
  if (def.theme === 'ember') { ctx.lineCap = 'round'; for (let i = 0; i < 60; i++) { let x = rnd(0, W), y = rnd(0, H); if (roadD(x, y) < 2.5) continue;
    ctx.beginPath(); ctx.moveTo(P(x), P(y)); for (let k = 0; k < 4; k++) { x += rnd(-1, 1); y += rnd(-.6, .6); ctx.lineTo(P(x), P(y)); }
    ctx.lineWidth = 7; ctx.strokeStyle = '#2a1a14'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#ff7a2a'; ctx.stroke(); } }
  for (let i = 0; i < 520; i++) { const x = rnd(0, W), y = rnd(0, H); if (roadD(x, y) < RW + .4 || inLiquid(L, x, y)) continue; const px = P(x), py = P(y);
    if (def.theme === 'snow' || def.theme === 'ember') { ell(px, py, rnd(3, 7), rnd(2, 4), th.g[0]); continue; }
    ctx.strokeStyle = th.g[0]; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px - 6, py - 7); ctx.lineTo(px - 2, py); ctx.lineTo(px, py - 9); ctx.lineTo(px + 2, py); ctx.lineTo(px + 6, py - 7); ctx.stroke(); }
  if (L) paintLiquid(L, def.theme);
  const samples = roads.map(r => sample(r, .3));
  const layer = (r, col) => samples.forEach(s => s.forEach(([x, y]) => { if (!inLiquid(L, x, y)) blob(P(x), P(y), P(r + rnd(-.06, .06)), col); }));
  const seed = G.map.index * 5 + 3;
  R = rng(seed); layer(RW + .32, ink); R = rng(seed); layer(RW + .22, th.rim); R = rng(seed); layer(RW, th.road);
  if (def.bog) { const s = samples[0], len = s[s.length - 1][2];
    for (const [a, b] of def.bog) s.forEach(([x, y, d]) => { if (d > a * len && d < b * len) blob(P(x + rnd(-.3, .3)), P(y + rnd(-.3, .3)), P(rnd(.45, .75)), R() < .5 ? '#6e6a3a' : '#5c5a30'); }); }
  samples.forEach(s => s.forEach(([x, y]) => { if (R() < .35 && !inLiquid(L, x, y)) ell(P(x + rnd(-.8, .8)), P(y + rnd(-.8, .8)), rnd(2, 5), rnd(1.5, 3), th.rim); }));
  if (L && L.axis) samples.forEach(s => { let run = []; const flush = () => { if (run.length > 1) bridge(run); run = []; }; s.forEach(p => inLiquid(L, p[0], p[1]) ? run.push(p) : flush()); flush(); });
  // scenery: dense at the borders, sparse near the road, never on pads, water, the castle or the village lanes
  const items = [], [cx, cy] = def.castle, v = def.village;
  const free = (x, y, need) => roadD(x, y) > RW + need && !pads.some(([px, py]) => Math.hypot(px - x, py - y) < 1.9 + need * .5) && !inLiquid(L, x, y) && !(x > cx - 4 && x < cx + 5 && y > cy - 5 && y < cy + 4);
  for (let i = 0; i < 4; i++) { const x = rnd(v[0] + 1, v[2]), y = rnd(v[1] + 1, v[3]); if (free(x, y, .9)) items.push({ x, y, k: 'house' }); }
  for (let i = 0; i < 2600; i++) {
    const x = rnd(-.5, W + .5), y = rnd(-.5, H + 1), edge = Math.min(x, W - x, y, H - y), d = roadD(x, y);
    const want = (th.dense ? .16 : .07) * Math.min(1, (d - 3) / 6) + (edge < 1.8 ? .5 : edge < 3 ? .12 : 0);
    if (R() > want || !free(x, y, 1.2) || items.some(o => Math.hypot(o.x - x, (o.y - y) * 1.6) < .95)) continue;
    const r = R(); items.push({ x, y, k: r < .62 ? 'tree' : r < .8 ? 'bush' : 'rock', s: rnd(.85, 1.25) }); }
  if (def.theme === 'mire') for (let i = 0; i < 70; i++) { const x = rnd(0, W), y = rnd(0, H); if (free(x, y, .4)) items.push({ x, y, k: 'reed' }); }
  if (def.theme === 'meadow') for (let i = 0; i < 90; i++) { const x = rnd(0, W), y = rnd(0, H); if (free(x, y, .3)) items.push({ x, y, k: 'flower' }); }
  items.sort((a, b) => a.y - b.y).forEach(o => scenery(P(o.x), P(o.y), o));
  G.def.paths.forEach(p => { const [x, z] = p[0]; skull(P(Math.min(Math.max(x + .5, 1.3), W - 1.3)), P(Math.min(Math.max(z + .5, 1.3), H - 1.3))); });
  return cv;
}

function landscapeSpans(start, length, before, after, scale, edge) {
  const spans = [{ from: 0, length, at: start, flip: false }];
  for (let at = start, flip = true; at > 0; flip = !flip) {
    at -= before * scale;
    spans.push({ from: 0, length: before, at, flip });
  }
  for (let at = start + length * scale, flip = true; at < edge; flip = !flip) {
    spans.push({ from: length - after, length: after, at, flip });
    at += after * scale;
  }
  return spans;
}

// Silhouettes in the original 3840 x 2160 painting, relative to each bridge crop.
// Clip only ground units so the original painted rail stays visible through the sprite.
const fieldsRails = [
  { x: 2430, y: 1230, path: new Path2D(
    'M138 287 L138 224 Q149 210 160 224 L160 230 L210 210 L210 198 Q221 184 232 197 L232 201 L278 189 L278 182 Q289 169 299 182 L299 185 L348 180 L348 169 Q358 157 370 169 L367 227 L347 228 L347 192 L299 197 L298 235 L278 238 L278 201 L232 213 L231 251 L210 259 L210 223 L160 244 L160 282 Z') },
  { x: 1410, y: 660, path: new Path2D(
    'M70 135 L70 78 Q79 66 89 77 L89 86 Q122 136 138 232 L143 237 L136 297 L119 297 L118 278 Q110 185 79 147 L80 139 Z ' +
    'M202 118 L203 69 Q214 58 224 70 L222 81 L234 101 Q246 101 243 120 Q267 178 273 221 Q283 221 286 230 L279 278 L262 287 L263 245 Q248 167 211 134 Z') },
];
function clipFieldsRail(unit, x0, y0, k) {
  const u = (unit.x + 32) * 60, v = (unit.z + 18) * 60;
  for (const rail of fieldsRails) {
    const x = u - rail.x, y = v - rail.y;
    if (x < 10 || x > 440 || y < 50 || y > 385) continue;
    // Units standing on the foreground bank must remain in front of the fence.
    if (rail === fieldsRails[0] ? y > 326 - .26*x : y > 307) continue;
    const mask = new Path2D();
    mask.rect(-10000,-10000,20000,20000);
    mask.addPath(rail.path, new DOMMatrix([k/60,0,0,k/60,x0+(rail.x/60-9)*k,y0+(rail.y/60-2)*k]));
    ctx.clip(mask, 'evenodd');
  }
}

function drawMillbrookGround(ground, x, y, k, w, h) {
  const left = x - MILL_WEST * k, top = y - MILL_NORTH * k;
  const right = x + (W + MILL_WEST) * k, bottom = y + (H + MILL_SOUTH) * k;
  if (left <= 0 && top <= 0 && right >= w && bottom >= h) {
    ctx.drawImage(ground, left, top, right - left, bottom - top);
    return;
  }
  // Repeat only the scenery outside the board, mirroring each strip at its seam.
  const scaleX = (right - left) / ground.width, scaleY = (bottom - top) / ground.height;
  const cols = landscapeSpans(left, ground.width, MILL_WEST * k / scaleX, MILL_WEST * k / scaleX, scaleX, w);
  const rows = landscapeSpans(top, ground.height, MILL_NORTH * k / scaleY, MILL_SOUTH * k / scaleY, scaleY, h);
  for (const col of cols) for (const row of rows) {
    const dw = col.length * scaleX, dh = row.length * scaleY;
    ctx.save();
    ctx.translate(col.at + (col.flip ? dw : 0), row.at + (row.flip ? dh : 0));
    ctx.scale(col.flip ? -1 : 1, row.flip ? -1 : 1);
    ctx.drawImage(ground, col.from, row.from, col.length, row.length, 0, 0, dw, dh);
    ctx.restore();
  }
  // Fade the mirrored strips into the dark ground over 3 tiles, so the repeated scenery reads as a frame, not more map.
  const fade = 3 * k, edge = (x0, y0, x1, y1, rx, ry, rw, rh) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#24301d00'); g.addColorStop(1, '#24301d'); ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
  };
  if (left > 0) edge(left, 0, left - fade, 0, 0, 0, left, h);
  if (right < w) edge(right, 0, right + fade, 0, right, 0, w - right, h);
  if (top > 0) edge(0, top, 0, top - fade, 0, 0, w, top);
  if (bottom < h) edge(0, bottom, 0, bottom + fade, 0, bottom, w, h - bottom);
}
function paintLiquid(L, theme) {
  const [deep, lite, dark] = th.liq;
  const shape = pad => { ctx.beginPath();
    if (L.axis === 'z') { for (let y = -1; y <= H + 1; y += .25) ctx.lineTo(P(L.c(y) - L.w - pad), P(y)); for (let y = H + 1; y >= -1; y -= .25) ctx.lineTo(P(L.c(y) + L.w + pad), P(y)); }
    else if (L.axis === 'x') { for (let x = -1; x <= L.maxX; x += .25) ctx.lineTo(P(x), P(L.c(x) - L.w - pad)); ctx.lineTo(P(L.maxX + .6 + pad), P(L.c(L.maxX))); for (let x = L.maxX; x >= -1; x -= .25) ctx.lineTo(P(x), P(L.c(x) + L.w + pad)); }
    else { const [cx, cy, rx, ry] = L.lake; for (let a = 0; a < 6.3; a += .12) { const w = 1 + .08 * Math.sin(a * 5 + cx); ctx.lineTo(P(cx + Math.cos(a) * (rx + pad) * w), P(cy + Math.sin(a) * (ry + pad) * w)); } }
    ctx.closePath(); };
  shape(.55); ctx.fillStyle = th.rim; ctx.fill(); shape(.3); ctx.fillStyle = ink; ctx.fill(); shape(.18); ctx.fillStyle = dark; ctx.fill(); shape(0); ctx.fillStyle = deep; ctx.fill();
  ctx.save(); shape(0); ctx.clip();
  for (let i = 0; i < 140; i++) ell(P(rnd(0, W)), P(rnd(0, H)), rnd(6, 16), rnd(2, 4), lite);
  if (L.kind === 'bog') for (let i = 0; i < 18; i++) blob(P(rnd(12, 17)), P(rnd(10, 21)), rnd(4, 8), null, '#8ea050', 2);
  ctx.restore();
}
function bridge(run) {
  const a = run[0], b = run[run.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 1.6;
  ctx.save(); ctx.translate(P((a[0] + b[0]) / 2), P((a[1] + b[1]) / 2)); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
  rrect(-P(len / 2), -P(1.1), P(len), P(2.2), 6, '#9a6a3a', ink, 5);
  for (let x = -len / 2 + .3; x < len / 2; x += .45) { ctx.fillStyle = '#b8844a'; ctx.fillRect(P(x), -P(1), P(.32), P(2)); }
  [-1.15, 1.15].forEach(y => rrect(-P(len / 2), P(y) - 5, P(len), 10, 4, '#6a4424', ink, 3));
  ctx.restore();
}
function pad(x, y) {
  ell(x, y + 6, P(1.25), P(.95), '#00000030'); ell(x, y, P(1.2), P(.9), th.rim, ink, 5); ell(x, y - 3, P(1.02), P(.72), th.road);
  for (let a = 0; a < 6.28; a += .7) ell(x + Math.cos(a) * P(1.15), y + Math.sin(a) * P(.86), 6, 4, '#a59a88', ink, 2.5);
  rrect(x - 3, y - 34, 6, 30, 2, '#7a5030', ink, 3); rrect(x - 13, y - 46, 26, 18, 3, '#f4ead2', ink, 3.5);
  ctx.fillStyle = '#7a5030'; ctx.fillRect(x - 5, y - 41, 10, 3); ctx.fillRect(x - 2, y - 41, 4, 9);
}
function skull(x, y) { blob(x, y, 30, '#2a1e14', '#f2b544', 5); blob(x, y - 4, 15, '#f4ead2'); rrect(x - 9, y + 4, 18, 10, 3, '#f4ead2'); blob(x - 6, y - 4, 4.5, '#2a1e14'); blob(x + 6, y - 4, 4.5, '#2a1e14'); }
function scenery(x, y, o) {
  const s = o.s || 1, [d, mid, lt] = th.tree;
  ell(x, y + 2, 22 * s, 8 * s, '#00000038');
  if (o.k === 'tree') {
    if (th.kind === 'round') { rrect(x - 5, y - 18 * s, 10, 20 * s, 3, '#6a4426', ink, 3);
      const c = [[-14, -34], [14, -34], [0, -50], [0, -30]].map(([a, b]) => [x + a * s, y + b * s]);
      c.forEach(([a, b]) => blob(a, b, 20 * s, null, ink, 9)); c.forEach(([a, b]) => blob(a, b, 20 * s, mid));
      blob(x - 6 * s, y - 52 * s, 11 * s, lt); blob(x - 18 * s, y - 38 * s, 8 * s, lt); blob(x + 12 * s, y - 26 * s, 12 * s, d); }
    else if (th.kind === 'pine' || th.kind === 'snowpine') { rrect(x - 4, y - 14 * s, 8, 16 * s, 2, '#5a3a22', ink, 3);
      [[0, 30], [-14, 22], [-28, 16]].forEach(([oy, w]) => { const t = y - (66 - oy) * s, b = y - (20 - oy) * s;
        poly([[x, t], [x - w * s, b], [x + w * s, b]], mid, ink, 4); poly([[x, t], [x + w * s, b], [x + 2, b]], d); });
      if (th.kind === 'snowpine') blob(x, y - 60 * s, 7 * s, lt); }
    else { ctx.lineCap = 'round'; const br = (x0, y0, a, l, w) => { const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l;
        ctx.strokeStyle = ink; ctx.lineWidth = w + 5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = mid; ctx.lineWidth = w; ctx.stroke(); if (l > 10) { br(x1, y1, a - .5, l * .6, w * .65); br(x1, y1, a + .45, l * .6, w * .65); } };
      br(x, y, -1.57 + rnd(-.15, .15), 30 * s, 8 * s); }
  } else if (o.k === 'bush') { const c = [[-9, -8], [9, -8], [0, -16]]; c.forEach(([a, b]) => blob(x + a * s, y + b * s, 11 * s, null, ink, 7));
    c.forEach(([a, b]) => blob(x + a * s, y + b * s, 11 * s, th.kind === 'dead' ? d : mid)); blob(x - 3 * s, y - 20 * s, 5 * s, lt);
  } else if (o.k === 'rock') { const r = 14 * s, snow = th.kind === 'snowpine';
    poly([[x - r, y], [x - r * .8, y - r * .9], [x - r * .1, y - r * 1.3], [x + r * .9, y - r * .8], [x + r, y]], snow ? '#8a94a2' : '#8f887c', ink, 4);
    poly([[x - r * .8, y - r * .9], [x - r * .1, y - r * 1.3], [x + r * .9, y - r * .8], [x, y - r * .6]], snow ? '#f4f8fb' : '#b8b0a2');
  } else if (o.k === 'reed') { ctx.lineCap = 'round'; for (let i = -2; i <= 2; i++) { ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + i * 4, y); ctx.lineTo(x + i * 6, y - 22 + Math.abs(i) * 3); ctx.stroke(); ctx.strokeStyle = '#8ea050'; ctx.lineWidth = 2.5; ctx.stroke(); }
  } else if (o.k === 'flower') { [['#fff6c8', -4, 0], ['#ff8ab0', 4, -3], ['#ffd84a', 0, 4]].forEach(([c, a, b]) => blob(x + a, y + b, 3.5, c, ink, 2.5));
  } else if (o.k === 'house') { const snow = th.kind === 'snowpine';
    rrect(x - 26, y - 34, 52, 34, 4, snow ? '#d8cfc0' : '#e8dcc0', ink, 4); rrect(x - 7, y - 20, 14, 20, 3, '#6a4426', ink, 3);
    poly([[x - 34, y - 32], [x, y - 62], [x + 34, y - 32]], th.kind === 'dead' ? '#5a4a3a' : '#c2502e', ink, 4); poly([[x, y - 62], [x + 34, y - 32], [x + 8, y - 32]], '#00000025');
    if (snow) poly([[x - 22, y - 43], [x, y - 62], [x + 22, y - 43]], '#f4f8fb');
    rrect(x + 12, y - 28, 9, 9, 2, '#ffd877', ink, 2.5); }
}

// ---------------------------------------------------------------- live sprites, drawn at (0, 0) in 40 px/tile units
function castle(fallen) {
  const st = fallen ? '#8a8478' : '#cfc7b6', sh = fallen ? '#6a655c' : '#a59d8c', roof = '#3f6fd0';
  ell(0, 6, 120, 26, '#00000040');
  rrect(-100, -70, 200, 72, 6, st, ink, 5); ctx.fillStyle = sh; ctx.fillRect(-96, -20, 192, 18);
  for (let i = -95; i < 95; i += 22) rrect(i, -84, 14, 16, 2, st, ink, 3.5);
  rrect(-26, -54, 52, 56, [26, 26, 0, 0], '#5a3a22', ink, 5); ctx.fillStyle = '#3a2414'; for (let i = -18; i < 20; i += 10) ctx.fillRect(i, -46, 3, 48);
  if (fallen) return;
  [[-104, 0], [104, 0], [-50, -40], [50, -40]].forEach(([tx, ty]) => { const w = ty ? 46 : 52, h = ty ? 120 : 110;
    rrect(tx - w / 2, ty - h, w, h, 5, st, ink, 5); ctx.fillStyle = sh; ctx.fillRect(tx + w / 2 - 14, ty - h + 4, 10, h - 8);
    rrect(tx - 6, ty - h + 26, 12, 18, [6, 6, 0, 0], '#3a2e40', ink, 3);
    poly([[tx - w / 2 - 8, ty - h + 2], [tx, ty - h - 44], [tx + w / 2 + 8, ty - h + 2]], roof, ink, 5); poly([[tx, ty - h - 44], [tx + w / 2 + 8, ty - h + 2], [tx + 6, ty - h + 2]], '#2a4ea0');
    ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, ty - h - 44); ctx.lineTo(tx, ty - h - 70); ctx.stroke();
    poly([[tx, ty - h - 70], [tx + 22, ty - h - 64], [tx, ty - h - 57]], '#f2b544', ink, 2.5); });
  blob(0, -210, 22, '#ffd04a80'); blob(0, -210, 11, '#fff2b0', ink, 3); rrect(-8, -200, 16, 40, 3, st, ink, 4);
}
const towerScale = lvl => .82 + lvl * .06;
const archerArt = t => t?.type === 'arrow' ? ARCHER_TIERS[archerTier(t.lvl, t.spec)] : null;
const facing = (x, target) => target.x < x ? -1 : 1;
function paintArcher(t, art, shot, battleTime) {
  ctx.imageSmoothingQuality = 'high';
  const size = ARCHER_BOARD * ARCHER_SCALE, foot = art.foot * ARCHER_SCALE;
  const layer = col => ctx.drawImage(archerTowers, col * ARCHER_CELL, archerTier(t.lvl, t.spec) * ARCHER_CELL,
    ARCHER_CELL, ARCHER_CELL, -size / 2, -foot, size, size);
  layer(0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-size / 2, -foot, size, art.cutoff * ARCHER_SCALE);
  ctx.clip();
  const tracking = t.target?.alive && t.stunT <= 0;
  const next = archerSlot(t.shots, art.crew.length);
  const age = shot ? battleTime - shot.time : Infinity;
  archerCrewLayout(archerTier(t.lvl, t.spec), t.wideFormation > 0).forEach(([x, y, scale], slot) => {
    const firedSide = shot?.sides[slot];
    const frame = archerFrame(t.cool, tracking && slot === next && age >= .19, firedSide ? age : Infinity);
    const dx = (x - ARCHER_BOARD / 2) * ARCHER_SCALE;
    const side = firedSide && age < .19 ? firedSide : tracking ? facing(t.x + dx / S, t.target) : firedSide ?? 1;
    ctx.save();
    ctx.translate(dx, (y - art.foot) * ARCHER_SCALE);
    ctx.scale(side * scale, scale);
    ctx.drawImage(archerCrew, frame * ARCHER_CELL, art.color * ARCHER_CELL, ARCHER_CELL, ARCHER_CELL,
      -size / 2, -ARCHER_WAIST * ARCHER_SCALE, size, size);
    ctx.restore();
  });
  ctx.restore();
  layer(1);
}
// The Frost Spire: spire, then the casting mage, then the spire's front rim over the mage's waist.
const frostReady = t => t.type === 'frost' && millSprites['frost-spire']?.naturalWidth && millSprites['frost-mage']?.naturalWidth;
function paintFrost(t, shot, battleTime) {
  ctx.imageSmoothingQuality = 'high';
  const row = frostRow(t.lvl), size = 512 * FROST_SCALE, foot = FROST_FOOT * FROST_SCALE;
  const atlas = millSprites['frost-spire'], mage = millSprites['frost-mage'], cell = mage.naturalHeight / 2;
  const layer = col => ctx.drawImage(atlas, col * 512, row * 512, 512, 512, -size / 2, -foot, size, size);
  layer(0);
  const tracking = t.target?.alive && t.stunT <= 0, age = shot ? battleTime - shot.time : Infinity;
  const side = age < .19 ? shot.sides[0] : tracking ? facing(t.x, t.target) : shot?.sides[0] ?? 1, m = FROST_MAGE_SIZE * FROST_SCALE;
  ctx.save();
  ctx.translate((FROST_MAGE_X - 256) * FROST_SCALE, (FROST_MAGE_Y[row] - FROST_FOOT) * FROST_SCALE);
  ctx.scale(side, 1);
  ctx.drawImage(mage, archerFrame(t.cool, tracking, age) * cell, 0, cell, cell, -m / 2, -FROST_MAGE_WAIST * m, m, m);
  ctx.restore();
  layer(1);
}
const cannonArt = t => t.type === 'cannon' ? CANNON_ART[cannonTier(t.lvl, t.spec)] : null;
const headingTo = (tower, target) => cannonHeading(target.x - tower.x, target.z - tower.z);

function paintCannon(t, art, aim, battleTime) {
  const size = CANNON_BOARD * CANNON_SCALE, foot = art.foot * CANNON_SCALE;
  const atlas = millSprites[art.key];
  const layer = cell => ctx.drawImage(atlas, cell % 3 * CANNON_CELL, Math.floor(cell / 3) * CANNON_CELL,
    CANNON_CELL, CANNON_CELL, -size / 2, -foot, size, size);
  const age = battleTime - aim.shot;
  const frame = gunnerFrame(t.cool, !!t.target?.alive && t.stunT <= 0, age);
  const [cell, side] = CANNON_VIEWS[aim.heading], [rx, ry] = cannonRecoil(aim.heading, frame);
  ctx.imageSmoothingQuality = 'high';
  layer(0);
  if (t.spec) layer(7 + aim.heading);
  ctx.save();
  ctx.translate(rx * CANNON_SCALE, ry * CANNON_SCALE);
  ctx.scale(side, 1);
  layer(cell);
  ctx.restore();
  layer(1);
  const crew = millSprites['cannon-crew'];
  if (crew.naturalWidth) {
    const x = -42, y = 8, crewSize = CANNON_BOARD * GUNNER_SCALE;
    ctx.save();
    ctx.translate(x, y + 1);
    ctx.scale(1, .28);
    const shadow = ctx.createRadialGradient(0, 0, 3, 0, 0, 18);
    shadow.addColorStop(0, '#00000050');
    shadow.addColorStop(1, '#00000000');
    blob(0, 0, 18, shadow);
    ctx.restore();
    ctx.drawImage(crew, frame * CANNON_CELL, art.crew * CANNON_CELL, CANNON_CELL, CANNON_CELL,
      x - crewSize / 2, y - GUNNER_FOOT * GUNNER_SCALE, crewSize, crewSize);
  }
}

function tower(t, time, shot, battleTime, cannon) {
  const art = archerTowers.naturalWidth && archerCrew.naturalWidth && archerArt(t);
  const frost = !t.spec && frostReady(t);
  const st = '#d8cfbd', sh = '#aaa192', lvl = t.spec ? 4 : t.lvl, k = art || cannon || frost ? 1 : towerScale(lvl);
  ell(0, 0, 39, 7, '#00000032');
  const b = t.buildT ?? 1, rise = 1 - (1 - b) ** 3; // a new tower settles in from just above and fades up, with a dust ring; no squashing
  if (b < 1) ell(0, 0, 39 + 26 * b, 7 + 5 * b, `rgba(214,198,168,${.45 * (1 - b)})`);
  ctx.save(); ctx.scale(k, k); ctx.translate(0, -(1 - rise) * 24); ctx.globalAlpha = Math.min(1, b * 3);
  if (art) paintArcher(t, art, shot, battleTime);
  if (cannon) paintCannon(t, cannonArt(t), cannon, battleTime);
  if (frost) paintFrost(t, shot, battleTime);
  const still = t.type === 'barracks' ? 104 : t.type === 'frost' && t.spec ? 142 : 0;
  const hasArt = art || cannon || frost || (still && paintSprite(`${t.type}-${t.spec || t.lvl}`, still, still));
  if (!hasArt && t.type === 'barracks') { rrect(-40, -46, 80, 48, 5, st, ink, 5); ctx.fillStyle = sh; ctx.fillRect(20, -42, 16, 42);
    poly([[-50, -44], [0, -84], [50, -44]], t.spec === 'a' ? '#d8a030' : t.spec === 'b' ? '#3f7a3a' : '#b8402a', ink, 5); poly([[0, -84], [50, -44], [10, -44]], '#00000030');
    rrect(-11, -28, 22, 30, [11, 11, 0, 0], '#5a3a22', ink, 4); ell(0, -58, 10, 12, '#3f6fd0', ink, 3); ctx.fillStyle = '#f2b544'; ctx.fillRect(-2, -66, 4, 16);
  } else if (!hasArt && t.type === 'drum') { rrect(-34, -40, 68, 42, 6, st, ink, 5); ctx.fillStyle = sh; ctx.fillRect(14, -36, 16, 36);
    rrect(-30, -74, 60, 36, 6, '#a8302a', ink, 5); ell(0, -74, 30, 10, '#f4ead2', ink, 4); ctx.strokeStyle = '#f2b544'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-28, -60); ctx.lineTo(-10, -42); ctx.lineTo(10, -60); ctx.lineTo(28, -42); ctx.stroke();
    const hit = Math.max(0, Math.sin(time * 6)) * 6; ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-20, -96 + hit); ctx.lineTo(-6, -78 + hit); ctx.stroke();
  } else if (!hasArt) {
    const top = { arrow: '#9a6a3a', cannon: '#6a6a72', frost: '#5ab4e8', tesla: '#7a5ac8', flame: '#8a3a2a' }[t.type] || '#888';
    rrect(-30, -62, 60, 64, 6, st, ink, 5); ctx.fillStyle = sh; ctx.fillRect(12, -58, 14, 58);
    ctx.strokeStyle = sh; ctx.lineWidth = 2; for (const y of [-40, -24]) { ctx.beginPath(); ctx.moveTo(-28, y); ctx.lineTo(28, y); ctx.stroke(); }
    rrect(-12, -24, 24, 26, [12, 12, 0, 0], '#5a3a22', ink, 4); rrect(-38, -80, 76, 22, 5, top, ink, 5);
    if (t.type === 'arrow') { for (let i = -34; i < 34; i += 17) rrect(i, -94, 12, 16, 2, top, ink, 3.5); blob(-8, -96, 9, '#3f8a3a', ink, 3); blob(12, -96, 9, '#3f8a3a', ink, 3);
      ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(22, -82); ctx.lineTo(22, -124); ctx.stroke(); poly([[22, -124], [44, -116], [22, -108]], '#c2402a', ink, 2.5); }
    if (t.type === 'cannon') { ell(0, -88, 26, 14, '#4a4a52', ink, 4); ctx.save(); ctx.translate(0, -92); ctx.rotate(-.5); rrect(-6, -10, 46, 20, 8, '#2e2e36', ink, 4); ctx.restore(); }
    if (t.type === 'frost') { poly([[0, -150], [-20, -100], [0, -82], [20, -100]], '#bfe8ff', ink, 4); poly([[0, -150], [20, -100], [0, -82]], '#7ac4ee'); blob(0, -116, 26, '#bfe8ff30'); }
    if (t.type === 'tesla') { rrect(-6, -128, 12, 50, 3, '#c8a040', ink, 3.5); blob(0, -132, 15, '#b49aff', ink, 4); blob(-4, -136, 5, '#fff'); }
    if (t.type === 'flame') { ell(0, -86, 30, 12, '#3a2a24', ink, 4); for (let i = -2; i <= 2; i++) { const f = 22 + 10 * Math.sin(time * 9 + i * 1.7); poly([[i * 9 - 8, -88], [i * 9, -88 - f], [i * 9 + 8, -88]], i & 1 ? '#ffc23a' : '#ff6a1a'); } }
  }
  ctx.restore();
}
// Aldric V2 (the chibi sheets): one cel from src/art/battle/aldric-v2-<sheet>.webp, feet on the ground point
const flashCv = document.createElement('canvas'), flashCx = flashCv.getContext('2d');
function paintAldric(pose, height) {
  const img = millSprites[`aldric-v2-${pose.sheet}`], art = ALDRIC_V2[pose.sheet];
  if (!img?.naturalWidth) return false;
  const scale = height / art.contactHeight, sx = (pose.frame % art.columns) * art.width, sy = Math.floor(pose.frame / art.columns) * art.height;
  const w = art.width * scale, h = art.height * scale, left = -art.anchorX * scale, top = -art.baseline * scale;
  ctx.save();
  ctx.translate(-pose.side * pose.recoil, 0);
  ctx.scale(pose.side, 1);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, art.width, art.height, left, top, w, h);
  if (pose.flash > 0) { // white flash on a hit, cut to the cel's own shape
    flashCv.width = art.width; flashCv.height = art.height;
    flashCx.drawImage(img, sx, sy, art.width, art.height, 0, 0, art.width, art.height);
    flashCx.globalCompositeOperation = 'source-atop'; flashCx.fillStyle = '#fff'; flashCx.fillRect(0, 0, art.width, art.height);
    flashCx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = pose.flash; ctx.drawImage(flashCv, left, top, w, h);
  }
  ctx.restore();
  return true;
}


function enemyWalkScale(size, walk) {
  return (size / ENEMY_HEIGHT_DIVISOR) * S / (walk.contactHeight * UNIT_SCALE);
}

function mob(e, time, isSoldier, hero, painted, aldric, walkSide) {
  ctx.save(); ctx.scale(UNIT_SCALE, UNIT_SCALE); mobBody(e, time, isSoldier, hero, painted, aldric, walkSide); ctx.restore();
}

function mobBody(e, time, isSoldier, hero, painted, aldric, walkSide) {
  const walk = isSoldier ? null : ENEMY_WALKS[e.type];
  const walkScale = walk?.image.naturalWidth ? enemyWalkScale(EN[e.type][2], walk) : 0;
  const air = !isSoldier && EN[e.type]?.[4], bob = walkScale || aldric ? 0 : Math.abs(Math.sin(time * 9 + e.id)) * 3;
  ell(0, 2, 14, 5, '#00000040');
  ctx.save(); ctx.translate(0, -bob - (air ? 46 : 0));
  const h = isSoldier ? (hero ? HERO_ART_HEIGHT : 42) : (EN[e.type]?.[2] ?? 10) * 3.5;
  // Militia share the Footman until they have their own sprite.
  const art = e.type === 'militia' ? 'u_footman' : 'u_' + e.type;
  const flip = Math.sin(e.heading) < -.1;
  const hasArt = walkScale || (aldric && paintAldric(aldric, h)) || (isSoldier && paintSprite(art, h, h, flip));
  if (walkScale) {
    const { image, width, height, columns, frames, baseline, frameTime } = walk;
    const stride = Math.floor((painted ? e.walked : e.d) / (e.def.speed * frameTime)) % frames;
    ctx.save();
    ctx.scale(walkSide, 1);
    ctx.drawImage(image, stride % columns * width, Math.floor(stride / columns) * height,
      width, height, -width * walkScale / 2, -baseline * walkScale, width * walkScale, height * walkScale);
    ctx.restore();
  }
  if (!hasArt && isSoldier) { const s = hero ? 1.4 : 1;
    ctx.scale(s, s); rrect(-8, -22, 16, 22, 5, hero ? '#f2b544' : '#e8e4dc', ink, 3.5); blob(0, -27, 8, hero ? '#e8c49a' : '#b8bcc8', ink, 3.5); ctx.fillStyle = '#3f6fd0'; ctx.fillRect(-7, -14, 14, 5);
    ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(11, -6); ctx.lineTo(11, -30); ctx.stroke(); if (hero) poly([[-8, -34], [0, -44], [8, -34]], '#c2402a', ink, 2.5);
  } else if (!isSoldier) { const [skin, body, r, ears] = EN[e.type] || EN.runner;
    if (!hasArt) {
      if (air) { const f = Math.sin(time * 18 + e.id) * 8; poly([[-4, -r * 1.6], [-r * 2.6, -r * 2.2 - f], [-r * 1.2, -r * .8]], body, ink, 3); poly([[4, -r * 1.6], [r * 2.6, -r * 2.2 - f], [r * 1.2, -r * .8]], body, ink, 3); }
      rrect(-r * .8, -r * 2, r * 1.6, r * 2, r * .6, body, ink, 3.5); blob(0, -r * 2.3, r * .85, skin, ink, 3.5);
      if (ears) { poly([[-r * .8, -r * 2.5], [-r * 1.5, -r * 2.9], [-r * .5, -r * 2.1]], skin, ink, 2.5); poly([[r * .8, -r * 2.5], [r * 1.5, -r * 2.9], [r * .5, -r * 2.1]], skin, ink, 2.5); }
      blob(-r * .3, -r * 2.35, 2.2, '#fff'); blob(r * .3, -r * 2.35, 2.2, '#fff');
    }
    if (e.freeze > 0) { ctx.globalAlpha = .5; rrect(-r, -r * 3.2, r * 2, r * 3.3, 6, '#bfe8ff', '#ffffff', 2); ctx.globalAlpha = 1; }
    if (e.burn > 0) poly([[-6, -r * 3.1], [0, -r * 3.1 - 10 - 4 * Math.sin(time * 20)], [6, -r * 3.1]], '#ff8a2a');
  }
  ctx.restore();
  if (e.hp < e.maxHp || hero) {
    const r = isSoldier ? 14 : (EN[e.type]?.[2] ?? 10), w = Math.max(24, r * 2.4);
    const barHeight = isSoldier ? 48 * (hero ? 1.3 : 1) : r * 3.6;
    const y = walkScale ? -walk.baseline * walkScale - 4 : -barHeight - bob - (air ? 46 : 0);
    ctx.fillStyle = ink; ctx.fillRect(-w / 2 - 2, y - 2, w + 4, 8); ctx.fillStyle = '#c2302a'; ctx.fillRect(-w / 2, y, w, 4); ctx.fillStyle = isSoldier ? '#6ab4ff' : '#6ad04a'; ctx.fillRect(-w / 2, y, w * Math.max(0, e.hp / e.maxHp), 4); }
}

function flyingArrow(x, y, heading, scale) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(heading); ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-3, 0);
  ctx.strokeStyle = '#2c2416'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.strokeStyle = '#d1a471'; ctx.lineWidth = 1.85; ctx.stroke();
  poly([[-17, -2.2], [-13, -1.35], [-11, 0], [-13, 1.35], [-17, 2.2], [-16, 0]], '#f1dfb5', '#2c2416', 1);
  poly([[0, 0], [-6, -3], [-6, 3]], '#aeb2a0', '#2c2416', 1.15);
  ctx.restore();
}

// ---------------------------------------------------------------- the view
export function makeFlat(after) {
  const cv = document.createElement('canvas'); cv.id = 'flat'; cv.hidden = true;
  Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
  after.after(cv);
  const c2 = cv.getContext('2d');
  const rewardFont = `700 22px ${getComputedStyle(cv).fontFamily}`;
  let ground = null, groundKey = '', time = 0, fx = [], boxes = [];
  const archerShots = new WeakMap(), arrowOrigins = new WeakMap();
  const cannonAims = new WeakMap(), ballOrigins = new WeakMap();
  const aldricViews = new WeakMap();
  const walkSides = new WeakMap();
  const aldricView = s => {
    if (!aldricViews.has(s)) aldricViews.set(s, { side: 1, hurtAt: -Infinity });
    return aldricViews.get(s);
  };
  const aimFor = t => {
    let aim = cannonAims.get(t);
    if (!aim) {
      aim = { heading: 0, nextStep: null, shot: -Infinity };
      cannonAims.set(t, aim);
    }
    return aim;
  };
  const H3 = .8; // screen px of height per px of ground, so heights read up-screen like the painted sprites
  return {
    canvas: cv,
    reset() { time = 0; fx = []; boxes = []; },
    aldricHurt(s, battleTime) { aldricView(s).hurtAt = battleTime; },
    /** an engine event: puffs, blasts and zaps */
    event(ev, battleTime) {
      const at = ev.e ? { x: ev.e.x, z: ev.e.z } : ev.at;
      if (ev.t === 'kill') fx.push({ k: 'poof', ...at, t: 0, n: ev.reward });
      else if (ev.t === 'gate') fx.push({ k: 'poof', ...at, t: 0 });
      else if (ev.t === 'heal') fx.push({ k: 'heal', ...at, t: 0 });
      else if (ev.t === 'blast') fx.push({ k: 'boom', ...at, r: ev.r, t: 0 });
      else if (ev.t === 'upgrade' || ev.t === 'specialise' || ev.t === 'wideFormation') archerShots.delete(ev.tower);
      else if (ev.t === 'fire' && ev.arrows) {
        const t = ev.tower, art = archerArt(t), sides = [], crew = archerCrewLayout(archerTier(t.lvl, t.spec), t.wideFormation > 0);
        ev.arrows.forEach((arrow, i) => {
          const slot = arrow === ev.recruitArrow ? 2 : archerSlot(t.shots - 1, art.crew.length, i);
          const [x, y, scale] = crew[slot], dx = (x - ARCHER_BOARD / 2) * ARCHER_SCALE;
          const side = sides[slot] ??= facing(t.x + dx / S, arrow.last);
          arrowOrigins.set(arrow, {
            x: t.x, z: t.z + .3,
            dx: dx + (ARCHER_RELEASE[0] - ARCHER_BOARD / 2) * side * scale * ARCHER_SCALE,
            dy: (y - art.foot + (ARCHER_RELEASE[1] - ARCHER_WAIST) * scale) * ARCHER_SCALE * t.buildT,
          });
        });
        archerShots.set(t, { time: battleTime, sides });
      } else if (ev.t === 'fire' && ev.tower.type === 'frost') archerShots.set(ev.tower, { time: battleTime, sides: [facing(ev.tower.x, ev.target)] });
      else if (ev.t === 'fire' && ev.tower.type === 'cannon') {
        const t = ev.tower, aim = aimFor(t);
        aim.heading = headingTo(t, ev.target);
        aim.nextStep = null;
        aim.shot = battleTime;
        if (ev.ball && millSprites[cannonArt(t).key].naturalWidth) {
          const [dx, dy] = cannonMuzzle(cannonTier(t.lvl, t.spec), aim.heading);
          ballOrigins.set(ev.ball, { x: t.x, z: t.z + .3, dx, dy: dy * Math.min(1, t.buildT) });
        }
      } else if (ev.t === 'fire' && (ev.tower.type === 'tesla' || ev.tower.type === 'flame')) fx.push({ k: ev.tower.type, from: ev.tower, chain: [ev.target, ...(ev.chains?.flat() ?? [])].map(e => ({ x: e.x, z: e.z })), t: 0 });
      else if (ev.t === 'cast') fx.push({ k: 'boom', ...at, r: 2.5, t: 0 });
    },
    /** The topmost battle record whose sprite is under a screen point. */
    pick(x, y) { for (let i = boxes.length - 1; i >= 0; i--) { const b = boxes[i]; if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return b[4]; } return null; },
    /** toScreen(x, z) → [px, py] in CSS pixels for a ground point */
    draw(G, dt, toScreen, rings, selection) {
      const dpr = Math.min(devicePixelRatio, 2), w = innerWidth, h = innerHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      time += dt;
      const plate = PLATES[G.def.key], painted = G.wideRoad && plate?.naturalWidth;
      if (!painted && G.def.key !== groundKey) { ground = paintStatic(G); groundKey = G.def.key; }
      ctx = c2; th = TH[G.def.theme] || TH.meadow; ink = th.ink;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = G.wideRoad ? '#24301d' : th.g[0]; ctx.fillRect(0, 0, w, h);
      const [x0, y0] = toScreen(-W / 2, -H / 2), [x1, y1] = toScreen(W / 2, H / 2), k = (x1 - x0) / W, f = k / S;
      if (painted) {
        ctx.imageSmoothingQuality = 'high';
        drawMillbrookGround(plate, x0, y0, k, w, h);
        ctx.imageSmoothingQuality = 'low';
      }
      else ctx.drawImage(ground, x0, y0, x1 - x0, y1 - y0);
      const at = (x, z, fn, lift = 0) => { const [sx, sy] = toScreen(x, z); ctx.save(); ctx.translate(sx, sy - lift * k * H3); ctx.scale(f, f); fn(); ctx.restore(); };
      const hit = (record, x, z, width, height, lift = 0, unit = false) => {
        if (unit) { width *= UNIT_SCALE; height *= UNIT_SCALE; lift *= UNIT_SCALE; }
        const [sx, sy] = toScreen(x, z), y = sy - lift * f;
        boxes.push([sx - width * f / 2, y - height * f, sx + width * f / 2, y + 10 * f, record]);
      };
      // the painting has its own pads
      if (!painted) for (const s of G.spots) if (!s.used) at(s.x, s.z, () => pad(0, 0));
      // ground effects and the range ring
      for (const p of G.firePatches) at(p.x, p.z, () => { ctx.globalAlpha = .55; ell(0, 0, 44, 30, '#ff6a1a'); ell(0, 0, 26, 16, '#ffc23a'); ctx.globalAlpha = 1; });
      for (const p of G.icePatches) at(p.x, p.z, () => { ctx.globalAlpha = .6; ell(0, 0, 48, 36, '#d4eefb', '#ffffff', 3); ctx.globalAlpha = 1; });
      for (const { x, z, r, color } of rings) at(x, z, () => {
        ctx.globalAlpha = .16; ell(0, 0, reach(r) * S, reach(r) * S * RANGE_ASPECT, color); ctx.globalAlpha = 1;
        ctx.setLineDash([10, 8]); ell(0, 0, reach(r) * S, reach(r) * S * RANGE_ASPECT, null, color, 3); ctx.setLineDash([]);
      });
      if (selection) at(selection.x, selection.z, () => ell(0, 0, 33, 25, null, '#fff0ac', 3));
      // everything upright, sorted by depth; flyers last
      const drawUnit = (unit, draw) => {
        const masked = painted && G.def.key === 'fields' && !unit.def?.air;
        if (masked) { ctx.save(); clipFieldsRail(unit, x0, y0, k); }
        at(unit.x, unit.z, draw);
        if (masked) ctx.restore();
      };
      const list = [], cs = painted ? G.def.painted.lanes[0].at(-1) : G.def.castle; // the painted lane ends at the Keep
      const keepX = cs[0] - W / 2 + .5, keepZ = cs[1] - H / 2 + 2.4;
      if (!G.wideRoad) list.push({ z: keepZ, d: () => at(keepX, keepZ, () => castle(G.state === 'fallen')) }); // painted maps draw no Keep
      boxes = [];
      for (const t of G.towers) list.push({ z: t.z + .3, d: () => {
        const gun = cannonArt(t);
        const aim = gun && millSprites[gun.key].naturalWidth ? aimFor(t) : null;
        if (aim && G.time - aim.shot >= .175) {
          turnCannon(aim, t.target?.alive && t.stunT <= 0 ? headingTo(t, t.target) : null, G.time);
        }
        at(t.x, t.z + (G.def.painted?.towerZ ?? .3), () => tower(t, time, archerShots.get(t), G.time, aim));
        const art = archerArt(t);
        hit(t, t.x, t.z + .3, aim ? 112 : art?.width ?? (t.type === 'frost' ? 132 : 94), art?.height ?? (t.type === 'frost' ? 152 : 128));
      } });
      for (const e of G.enemies) if (e.alive) {
        const r = EN[e.type]?.[2] ?? 10, air = EN[e.type]?.[4];
        list.push({ z: e.z + (air ? 99 : 0), d: () => {
          let side = 1;
          const walk = ENEMY_WALKS[e.type];
          if (walk) {
            const horizontal = Math.sin(e.heading);
            // Keep the last facing on near-vertical stretches of road.
            side = Math.abs(horizontal) > .15 ? Math.sign(horizontal) : walkSides.get(e) ?? 1;
            walkSides.set(e, side);
          }
          drawUnit(e, () => mob(e, time, false, false, G.wideRoad, null, side));
          if (walk?.image.naturalWidth) {
            const scale = enemyWalkScale(r, walk);
            hit(e, e.x, e.z, walk.width * scale, walk.baseline * scale, 0, true);
          } else {
            hit(e, e.x, e.z, r * 3.5, r * (e.type === 'runner' ? 4.1 : 3.7), air ? 46 : 0, true);
          }
        } });
      }
      const units = new Set(G.soldiers); if (G.hero?.unit.alive) units.add(G.hero.unit);
      for (const s of units) if (s.alive) list.push({ z: s.z, d: () => {
        const hero = s === G.hero?.unit;
        let pose;
        if (hero && G.hero.key === 'aldric') {
          const view = aldricView(s);
          const horizontal = s.atk ? s.atk.e.x - s.x : Math.sin(s.heading);
          if (Math.abs(horizontal) > .15) view.side = Math.sign(horizontal);
          pose = { ...aldricPoseV2(G.time, s.atk?.t, G.hero.route.length > 0, G.report.hero.walked,
            G.time - view.hurtAt, !!s.target), side: view.side };
        }
        drawUnit(s, () => mob(s, time, true, hero, G.wideRoad, pose));
        hit(s, s.x, s.z, hero ? 52 : 36, hero ? 63 : 47, 0, true);
      } });
      list.sort((a, b) => a.z - b.z).forEach(o => o.d());
      // projectiles: ground position plus their height read up-screen
      for (const p of G.projs) {
        if (p.k === 'shard') { at(p.p.x, p.p.z, () => poly([[0, -8], [6, 0], [0, 8], [-6, 0]], '#bfe8ff', ink, 2.5), p.p.y - 1); continue; }
        const q = Math.min(1, p.t / p.T), to = p.k === 'arrow' ? p.last : p.aim, arc = p.k === 'bomblet' ? 1.2 : p.k === 'boulder' ? 8 : p.arc;
        const pos = q2 => [p.s.x + (to.x - p.s.x) * q2, p.s.z + (to.z - p.s.z) * q2, p.s.y + (to.y - p.s.y) * q2 + arc * 4 * q2 * (1 - q2) - 1];
        const [x, z, y] = pos(q);
        const origin = p.k === 'ball' && G.wideRoad && ballOrigins.get(p);
        if (origin) {
          const [px, py] = toScreen(origin.x, origin.z);
          const [ox, oy] = toScreen(p.s.x, p.s.z);
          const [sx, sy] = toScreen(x, z);
          ctx.save();
          ctx.translate(sx + (px + origin.dx * f - ox) * (1 - q),
            sy - y * k * H3 + (py + origin.dy * f - oy + (p.s.y - 1) * k * H3) * (1 - q));
          ctx.scale(f, f);
          blob(0, 0, 7, '#2e2e36', ink, 3);
          ctx.restore();
        } else if (p.k === 'arrow') {
          const origin = arrowOrigins.get(p);
          const [ox, oy] = toScreen(p.s.x, p.s.z);
          let dx = 0, dy = 0;
          if (origin) {
            const [tx, ty] = toScreen(origin.x, origin.z);
            dx = tx + origin.dx * f - ox; dy = ty + origin.dy * f - oy + (p.s.y - 1) * k * H3;
          }
          const [sx, sy] = toScreen(x, z), [tx, ty] = toScreen(to.x, to.z);
          const rise = to.y - p.s.y + 4 * arc * (1 - 2 * q);
          const heading = Math.atan2(ty - oy - rise * k * H3 - dy, tx - ox - dx);
          flyingArrow(sx + dx * (1 - q), sy - y * k * H3 + dy * (1 - q), heading, Math.max(.47, f) * (p.big ? 1.2 : 1));
        }
        else at(x, z, () => blob(0, 0, p.k === 'boulder' ? 12 : p.k === 'bomblet' ? 4 : 7, p.k === 'boulder' ? '#8f887c' : '#2e2e36', ink, 3), y);
      }
      // short-lived effects
      fx = fx.filter(o => (o.t += dt) < (o.k === 'poof' ? .5 : .35));
      for (const o of fx) {
        if (o.k === 'poof') at(o.x, o.z, () => { const q = o.t / .5; ctx.globalAlpha = 1 - q; for (let i = 0; i < 5; i++) blob(Math.cos(i * 1.26) * 18 * q, -14 + Math.sin(i * 1.26) * 10 * q - 10 * q, 10 * (1 - q) + 4, '#f4ead2', ink, 2.5);
          if (o.n) { ctx.font = rewardFont; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = ink; ctx.strokeText('+' + o.n, 0, -40 - 30 * q); ctx.fillStyle = '#f2b544'; ctx.fillText('+' + o.n, 0, -40 - 30 * q); }
          ctx.globalAlpha = 1; });
        else if (o.k === 'heal') at(o.x, o.z, () => {
          const q = o.t / .35;
          ctx.globalAlpha = 1 - q * q;
          ctx.fillStyle = '#95ffb6';
          for (let i = -1; i <= 1; i++) {
            const x = i * (12 + 7 * q), y = -ENEMY_HEIGHT.shaman * S - 15 * q + 7 * Math.abs(i);
            ctx.fillRect(x - 5, y - 1.5, 10, 3);
            ctx.fillRect(x - 1.5, y - 5, 3, 10);
          }
        });
        else if (o.k === 'boom') at(o.x, o.z, () => { const q = o.t / .35; ctx.globalAlpha = 1 - q; blob(0, 0, (o.r || 1) * S * (.4 + q * .6), '#ffc23a', ink, 4); blob(0, 0, (o.r || 1) * S * .4 * (1 - q), '#fff6c8'); ctx.globalAlpha = 1; });
        else { const [sx, sy] = toScreen(o.from.x, o.from.z), pts = [[sx, sy - (o.k === 'tesla' ? 120 : 80) * f], ...o.chain.map(c => { const [a, b] = toScreen(c.x, c.z); return [a, b - 20 * f]; })];
          ctx.lineJoin = 'round'; for (const [col, lw] of [[ink, 7], [o.k === 'tesla' ? '#e6dcff' : '#ffb04a', 3.5]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
            pts.forEach(([a, b], i) => { if (!i) return ctx.moveTo(a, b); const [pa, pb] = pts[i - 1]; if (o.k === 'tesla') ctx.lineTo((a + pa) / 2 + (Math.sin(time * 50 + i) * 8), (b + pb) / 2); ctx.lineTo(a, b); }); ctx.stroke(); } }
      }
    },
  };
}

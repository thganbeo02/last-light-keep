// Road Editor: drag the painted battles' lanes and pads over their plate, tune the wander amplitude, and watch the real
// engine walk a wave on the edited roads. Edits live in MAPS (in this page only) and in localStorage, until applied.
// Apply writes only the selected map through the local Vite server.
import { readDraft } from './road-draft.js';
import { terrainEditor } from './terrain-editor.js';
import { MAPS } from '../src/content/maps.ts';
import { WANDER } from '../src/engine/enemies.ts';
import { DT, tick } from '../src/engine/game.ts';
import { laneColors as LANE_COL, rowSpread as ROW_SPREAD, bridgeBand, roadSpread, roadTrace } from '../src/road-trace.js';
import { W, H, makePath } from '../src/engine/map.ts';
import { makeGame } from '../src/engine/state.ts';
import millUrl from '../src/art/battle/millbrook-lane.webp';
import fieldsUrl from '../src/art/battle/millbrook-fields.webp';

const PLATE_URL = { mill: millUrl, fields: fieldsUrl };
// The plates are 64 × 36 tiles with the 46 × 32 board 9 tiles in and 2 down; the view adds one tile of margin.
// Painted points are measured from the top-left edge of the board.
const VX0 = -10, VY0 = -3, VW = 66, VH = 38, PLATE = [-9, -2, 64, 36];
const SHARED = 0.05, HIT_PX = 9;

const $ = id => document.getElementById(id);
const cv = $('view'), ctx = cv.getContext('2d');
const painted = MAPS.map((m, i) => [m, i]).filter(([m]) => m.painted && PLATE_URL[m.key]);
const original = new Map(painted.map(([m]) => [m.key, JSON.stringify(pick(m.painted))]));

let draftBase, def, mapIdx, plate, g, acc = 0, sel = null, drag = null, last = performance.now();

function pick(p) { return { lanes: p.lanes, pads: p.pads, wander: p.wander ?? WANDER, blocked: p.blocked }; }
function apply(p, data) { p.lanes = data.lanes; p.pads = data.pads; p.wander = data.wander; p.blocked = data.blocked ?? p.blocked; terrain.load(p); }
const draftKey = () => `roadEditor.${def.key}`;
function saveDraft() {
  const draft = pick(def.painted);
  if (JSON.stringify(draft) === original.get(def.key)) {
    localStorage.removeItem(draftKey());
    draftBase = JSON.parse(original.get(def.key));
  } else localStorage.setItem(draftKey(), JSON.stringify({ base: draftBase, draft }));
  writeOut();
}

const terrain = terrainEditor(cv, tileAt, saveDraft, status);
const padsMode = () => $('mode').value === 'pads';
$('mode').onchange = () => {
  sel = null; drag = null;
  $('terrainTools').hidden = !terrain.enabled();
  $('roadTools').hidden = $('roadHelp').hidden = terrain.enabled();
  cv.classList.remove('grab');
  terrain.refresh();
  status(padsMode() ? 'Drag a numbered pad to move it.' : '');
};
$('water').onclick = () => terrain.detect(plate);
// ---- map, wave and engine
$('map').innerHTML = painted.map(([m, i]) => `<option value="${i}">${m.name}</option>`).join('');
$('map').value = String(painted.find(([m]) => m.key === (sessionStorage.getItem('roadEditor.map') || 'fields'))?.[1] ?? painted[0][1]);
function loadMap() {
  mapIdx = Number($('map').value); def = MAPS[mapIdx];
  const draft = localStorage.getItem(draftKey());
  const saved = readDraft(draft, original.get(def.key));
  draftBase = saved.base;
  apply(def.painted, saved.draft);
  plate = new Image(); plate.src = PLATE_URL[def.key];
  $('wave').innerHTML = Array.from({ length: def.waves }, (_, k) => `<option>${k + 1}</option>`).join('');
  $('wave').value = String(def.waves); // the last wave uses every road
  setAmp(def.painted.wander);
  sel = null; restart(); writeOut();
  sessionStorage.setItem('roadEditor.map', def.key);
  if (draft && JSON.stringify(saved.draft) === original.get(def.key)) { localStorage.removeItem(draftKey()); status('Matches maps.ts.'); return; }
  if (JSON.stringify(draftBase) !== original.get(def.key)) return status('Map changed on disk. Copy your draft before resetting to the file.');
  status(draft ? 'Loaded your saved draft for this map.' : '');
}
function restart() {
  g = makeGame({ map: mapIdx, mode: 'play', wideRoad: true, seed: 1, difficulty: 'casual' });
  tick(g, [{ do: 'devWave', n: Number($('wave').value) }]);
  g.countdown = 0; // the wave sets off on the next step
}
function step() {
  g.hp = g.maxHp; // a test walk never loses
  tick(g);
  if (g.wave >= Number($('wave').value) && !g.spawnQ.length && !g.enemies.some(e => e.alive)) restart();
}

// ---- amplitude
function setAmp(v) { v = Math.max(0, Math.min(1.2, +v || 0)); def.painted.wander = v; $('amp').value = v; $('ampN').value = v.toFixed(2); }
$('amp').addEventListener('input', () => { setAmp($('amp').value); saveDraft(); });
$('ampN').addEventListener('change', () => { setAmp($('ampN').value); saveDraft(); });

// ---- view transform: tiles ↔ canvas pixels
let s = 10;
function resize() {
  const dpr = Math.min(devicePixelRatio, 2), w = cv.clientWidth;
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * VH / VW * dpr); s = cv.width / VW;
}
const px = (x, y) => [(x - VX0) * s, (y - VY0) * s];
function tileAt(ev) {
  const r = cv.getBoundingClientRect(), k = cv.width / r.width;
  return [(ev.clientX - r.left) * k / s + VX0, (ev.clientY - r.top) * k / s + VY0];
}
const r2 = v => Math.round(v * 100) / 100;

// ---- picking: a point, with every copy of it the roads share
function pointsNear(x, y) {
  const out = [], tol = HIT_PX * Math.min(devicePixelRatio, 2) / s;
  def.painted.lanes.forEach((L, li) => L.forEach((p, pi) => { if (Math.hypot(p[0] - x, p[1] - y) <= tol) out.push({ li, pi, d: Math.hypot(p[0] - x, p[1] - y) }); }));
  out.sort((a, b) => a.d - b.d);
  if (!out.length) return null;
  const [hx, hy] = def.painted.lanes[out[0].li][out[0].pi];
  return linked(hx, hy);
}
function linked(x, y) {
  const out = [];
  def.painted.lanes.forEach((L, li) => L.forEach((p, pi) => { if (Math.hypot(p[0] - x, p[1] - y) <= SHARED) out.push({ li, pi }); }));
  return { kind: 'lane', refs: out };
}
function padNear(x, y) {
  const i = def.painted.pads.findIndex(p => Math.hypot(p[0] - x, p[1] - y) < 1.1);
  return i < 0 ? null : { kind: 'pad', i };
}
function moveSel(x, y) {
  if (sel.kind === 'pad') def.painted.pads[sel.i] = [r2(x), r2(y)];
  else for (const { li, pi } of sel.refs) def.painted.lanes[li][pi] = [r2(x), r2(y)];
}
function selPos() { return sel.kind === 'pad' ? def.painted.pads[sel.i] : def.painted.lanes[sel.refs[0].li][sel.refs[0].pi]; }

cv.addEventListener('contextmenu', ev => ev.preventDefault());
cv.addEventListener('pointerdown', ev => {
  const [x, y] = tileAt(ev);
  if (terrain.enabled()) return;
  const hit = padsMode() ? padNear(x,y) : pointsNear(x,y);
  if (hit && hit.kind === 'lane' && (ev.button === 2 || ev.altKey)) { removePoint(hit); return; }
  sel = hit;
  if (hit) { drag = true; cv.setPointerCapture(ev.pointerId); cv.focus(); }
});
cv.addEventListener('pointermove', ev => {
  const [x, y] = tileAt(ev);
  if (drag && sel) { moveSel(x, y); return; }
  if (!terrain.enabled()) cv.classList.toggle('grab', !!(padsMode() ? padNear(x,y) : pointsNear(x,y)));
});
cv.addEventListener('pointerup', () => { if (drag) { drag = null; restart(); saveDraft(); } });
cv.addEventListener('dblclick', ev => $('mode').value === 'roads' && insertPoint(...tileAt(ev)));
cv.tabIndex = 0;
cv.addEventListener('keydown', ev => {
  if (!sel) return;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
  if (d) {
    ev.preventDefault();
    const k = ev.shiftKey ? .5 : .05, [x, y] = selPos();
    moveSel(x + d[0] * k, y + d[1] * k); restart(); saveDraft();
  } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && sel.kind === 'lane') { ev.preventDefault(); removePoint(sel); }
});

function removePoint(hit) {
  const byLane = new Map();
  for (const r of hit.refs) byLane.set(r.li, [...(byLane.get(r.li) || []), r.pi]);
  for (const [li, pis] of byLane) {
    if (def.painted.lanes[li].length - pis.length < 2) { status('A road needs at least two points.'); return; }
  }
  for (const [li, pis] of byLane) def.painted.lanes[li] = def.painted.lanes[li].filter((_, pi) => !pis.includes(pi));
  sel = null; restart(); saveDraft();
}
/** Inserts a point on the nearest segment, and on the same segment of any road that shares it. */
function insertPoint(x, y) {
  let best = null;
  def.painted.lanes.forEach((L, li) => { for (let i = 0; i < L.length - 1; i++) { const d = segDist(x, y, L[i], L[i + 1]); if (!best || d < best.d) best = { li, i, d }; } });
  if (!best || best.d * s > HIT_PX * 2 * Math.min(devicePixelRatio, 2)) return;
  const [a, b] = [def.painted.lanes[best.li][best.i], def.painted.lanes[best.li][best.i + 1]], p = [r2(x), r2(y)];
  if (same(p, a) || same(p, b)) return;
  def.painted.lanes.forEach((L, li) => {
    const i = L.findIndex((q, k) => k < L.length - 1 && same(q, a) && same(L[k + 1], b));
    if (i >= 0) L.splice(i + 1, 0, [...p]);
  });
  sel = linked(...p); restart(); saveDraft();
}
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= SHARED;
function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}

// ---- output
function writeOut() {
  const P = def.painted, pt = p => `[${r2(p[0])}, ${r2(p[1])}]`;
  const rows = (list, per, ind) => { const out = []; for (let i = 0; i < list.length; i += per) out.push(ind + list.slice(i, i + per).map(pt).join(', ') + ','); return out.join('\n'); };
  $('out').value = [
    `    // ${def.name} (key "${def.key}"), from the Road Editor`,
    `    painted: {`,
    `      split: ${P.split},`,
    `      blocked: ${JSON.stringify(P.blocked)} as number[],`,
    `      wander: ${r2(P.wander)},`,
    `      lanes: [`,
    ...P.lanes.map(L => `        [\n${rows(L, 7, '          ')}\n        ],`),
    `      ],`,
    ...(P.towerZ == null ? [] : [`      towerZ: ${P.towerZ},`]),
    `      pads: [`,
    rows(P.pads, 7, '        '),
    `      ],`,
    `    },`,
  ].join('\n');
}
$('preview').onclick = () => {
  const tab = window.open('about:blank', '_blank');
  if (!tab) return status('Allow pop-ups for localhost to preview a battle.');
  tab.sessionStorage.setItem('roadPreview', JSON.stringify({ key: def.key, draft: pick(def.painted) }));
  tab.location.replace('/?roadPreview=' + def.key);
};
$('apply').onclick = async () => {
  const key = def.key, draft = structuredClone(pick(def.painted)), base = draftBase;
  if (JSON.stringify(draft) === original.get(key)) return status('Already matches maps.ts.');
  if (!confirm('Save ' + def.name + ' roads, pads, walkability and amplitude to maps.ts? Open battles will reload.')) return;
  $('apply').disabled = true;
  try {
    const response = await fetch('/__apply-roads', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, base, draft }),
    });
    const message = await response.text();
    if (!response.ok || message !== 'Applied') throw Error(response.ok ? 'Use the local dev server to apply.' : message);
    original.set(key, JSON.stringify(draft));
    if (key === def.key) { draftBase = draft; saveDraft(); status('Applied to maps.ts.'); }
  } catch (error) { status(error.message); }
  finally { $('apply').disabled = false; }
};
function status(t) { $('status').textContent = t; }
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('out').value); status('Copied. Replace the painted block of this map in src/content/maps.ts.'); }
  catch { $('out').select(); status('Select-all done: press Cmd+C.'); }
});
$('reset').addEventListener('click', () => { localStorage.removeItem(draftKey()); draftBase = JSON.parse(original.get(def.key)); apply(def.painted, structuredClone(draftBase)); setAmp(def.painted.wander); sel = null; restart(); writeOut(); status('Back to the roads in maps.ts.'); });
$('restart').addEventListener('click', restart);
$('wave').addEventListener('change', restart);
$('map').addEventListener('change', loadMap);

// ---- drawing
function polyline(pts, color, width, alpha = 1) {
  ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = px(x, y); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.stroke(); ctx.globalAlpha = 1;
}
const ENEMY_COL = { runner: '#7fdc4f', soldier: '#e0503a', brute: '#b06cf0' };
function draw() {
  ctx.fillStyle = '#24301d'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (plate?.naturalWidth) { const [x, y] = px(PLATE[0], PLATE[1]); ctx.drawImage(plate, x, y, PLATE[2] * s, PLATE[3] * s); }
  // the board the engine plays on
  { const [x, y] = px(0, 0); ctx.setLineDash([8, 6]); ctx.strokeStyle = '#ffffff80'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, W * s, H * s); ctx.setLineDash([]); }
  if (terrain.enabled()) return terrain.draw(ctx, px, s);
  const P = def.painted, spread = roadSpread(P.wander);
  P.lanes.forEach((lane, i) => {
    const path = drag ? makePath(lane, true) : g.map.paths[i];
    const points = roadTrace(path).map(({ x, z }) => [x + W / 2, z + H / 2]);
    if ($('showBand').checked && def.bridges) {
      ctx.save(); ctx.beginPath();
      for (const p of bridgeBand(def, path)) ctx.lineTo(...px(p.x + W/2, p.z + H/2));
      ctx.globalAlpha = .3; ctx.fillStyle = LANE_COL[i]; ctx.fill(); ctx.restore();
    } else if ($('showBand').checked) polyline(points, LANE_COL[i], 2 * spread * s, .3);
    polyline(points, LANE_COL[i], 2.5 * Math.min(devicePixelRatio, 2));
  });
  // pads
  for (const [i, [x, y]] of P.pads.entries()) {
    const [a, b] = px(x, y), on = sel?.kind === 'pad' && sel.i === i;
    ctx.strokeStyle = on ? '#fff' : padsMode() ? '#ffb347' : '#ffffff70'; ctx.lineWidth = on ? 3 : 2;
    ctx.beginPath(); ctx.ellipse(a, b, s * 1.0, s * .7, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle; ctx.font = `${Math.round(s * .7)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(String(i), a, b + s * .25);
  }
  // enemies, from the engine (world units back to tiles)
  if ($('showEnemies').checked) for (const e of g.enemies) if (e.alive) {
    const [a, b] = px(e.x + W / 2, e.z + H / 2);
    ctx.fillStyle = ENEMY_COL[e.type] || '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(a, b, s * (e.type === 'runner' ? .3 : .4), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // points: shared ones drawn as squares
  const dpr = Math.min(devicePixelRatio, 2);
  P.lanes.forEach((L, li) => L.forEach((p, pi) => {
    const [a, b] = px(p[0], p[1]), shared = P.lanes.some((M, mi) => mi !== li && M.some(q => same(p, q)));
    const on = sel?.kind === 'lane' && sel.refs.some(r => r.li === li && r.pi === pi), r = (on ? 7 : 5) * dpr;
    ctx.fillStyle = on ? '#fff' : LANE_COL[li % 3]; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath(); shared ? ctx.rect(a - r, b - r, 2 * r, 2 * r) : ctx.arc(a, b, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }));
  ctx.fillStyle = '#fff'; ctx.font = `${12 * dpr}px system-ui`; ctx.textAlign = 'left';
  ctx.fillText(`Wave ${g.wave} · ${g.enemies.filter(e => e.alive).length} on the road · spread ±${spread.toFixed(2)} tiles (${ROW_SPREAD} rows + 1.6 × ${P.wander.toFixed(2)} wander)`, 10 * dpr, cv.height - 10 * dpr);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!drag && !terrain.enabled()) { acc += dt * Number($('speed').value); while (acc >= DT) { step(); acc -= DT; } }
  draw();
}
addEventListener('resize', resize);
resize(); loadMap(); requestAnimationFrame(frame);

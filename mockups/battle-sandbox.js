// Battle Sandbox: the real engine (src/engine) with one tower on a painted map. Nothing here re-implements a rule:
// targets, cooldowns, projectiles and enemy walking all come from tick(). The page draws them and checks that the
// gap between a tower's shots is its stat cooldown (stats().rate), the game's own number.
import { MAPS } from '../src/content/maps.ts';
import { TT } from '../src/content/towers.ts';
import { WIDE_FORMATION_DAMAGE } from '../src/content/abilities.ts';
import { ENEMY_WALKS } from '../src/enemy-walks.js';
import { ENEMY_HEIGHT } from '../src/battle-unit-scale.js';
import { RANGE_ASPECT, reach } from '../src/engine/math.ts';
import { DT, tick } from '../src/engine/game.ts';
import { H, W } from '../src/engine/map.ts';
import { makeGame } from '../src/engine/state.ts';
import { buildTower, inRange as withinReach, tooClose, specialise, stats, upgradeTower, upgradeWideFormation } from '../src/engine/towers.ts';
import { cannonHeading, cannonMuzzle, turnCannon } from '../src/cannon-battle.ts';
import { ARCHER_BOARD, ARCHER_SCALE, ARCHER_TIERS, archerCrewLayout, archerSlot } from '../src/archer-battle.ts';
import { TOWER_ART, TOWER_FRAMES } from './tower-animation/forms.js';
import { ALL_LAYERS, RELEASE_FRAME, size, towerArt, towerScale, paintTower } from './tower-animation/paint.js';
import millUrl from '../src/art/battle/millbrook-lane.webp';
import fieldsUrl from '../src/art/battle/millbrook-fields.webp';

const PLATE_URL = { mill: millUrl, fields: fieldsUrl };
// The plates are 64 × 36 tiles with the 46 × 32 board 9 tiles in and 2 down; the view adds one tile of margin.
const VX0 = -10, VY0 = -3, VW = 66, VH = 38, PLATE = [-9, -2, 64, 36];
const LIFT = .8; // screen height per world y, as the game's flat view (H3)
const FORMS = TOWER_ART; // the painted forms of the Tower Animation page: archer and cannon in full, the Frost Spire's three levels
const ENEMY_COL = { runner: '#7fdc4f', soldier: '#e0503a', brute: '#b06cf0', flyer: '#9ad7ff' };

const $ = id => document.getElementById(id);
const cv = $('view'), ctx = cv.getContext('2d');
const board = Object.assign(document.createElement('canvas'), { width: size, height: size }), bctx = board.getContext('2d');
const walkImg = Object.fromEntries(Object.entries(ENEMY_WALKS).map(([k, w]) => { const i = new Image(); i.src = w.url; return [k, i]; }));
const painted = MAPS.map((m, i) => [m, i]).filter(([m]) => m.painted && PLATE_URL[m.key]);

let mapIdx, plate, g, t, pad = null, acc = 0, last = performance.now(), paused = matchMedia('(prefers-reduced-motion: reduce)').matches, s = 10;
let volley = { slots: new Set([0]), sides: [], at: -1e9 }, aim = { heading: 0, nextStep: null, shot: -1e9 }, muzzles = new Map();
let shots = [], prevX = new Map(), idleAt = -1, castAt = -1e9, form, art = null;

$('map').innerHTML = painted.map(([m, i]) => `<option value="${i}">${m.name}</option>`).join('');
$('map').value = String(painted.find(([m]) => m.key === 'fields')?.[1] ?? painted[0][1]);
$('form').innerHTML = FORMS.map(f => `<option value="${f.id}">${f.name} · ${f.suffix}</option>`).join('');
$('form').value = 'arrow-1';
WIDE_FORMATION_DAMAGE.forEach((damage, i) => $('formation').add(new Option(`Rank ${i + 1} · ${damage}%`, i + 1)));

function loadMap() {
  mapIdx = Number($('map').value);
  const def = MAPS[mapIdx];
  plate = new Image(); plate.src = PLATE_URL[def.key];
  $('wave').innerHTML = Array.from({ length: def.waves }, (_, k) => `<option>${k + 1}</option>`).join('');
  $('wave').value = '3';
  if (pad == null) pad = def.painted.pads.map(([x, z], i) => [Math.hypot(x - W / 2, z - H / 2), i]).sort((a, b) => a[0] - b[0])[0][1]; // the pad nearest the middle
  restart();
}
function restart() {
  g = makeGame({ map: mapIdx, mode: 'play', wideRoad: true, seed: 1, difficulty: 'casual' });
  g.gold = 1e6;
  form = FORMS.find(f => f.id === $('form').value);
  art = null; towerArt(form).then(a => { if (form.id === $('form').value) art = a; });
  const [type, level] = form.id.split('-');
  $('formation-picker').hidden = form.id !== 'arrow-b';
  t = buildTower(g, type, pad, { instant: true });
  for (let k = 1; k < Math.min(3, Number(level) || 3); k++) upgradeTower(g, t);
  if (level === 'a' || level === 'b') { while (t.lvl < 3) upgradeTower(g, t); specialise(g, t, level); }
  if (form.id === 'arrow-b') {
    for (let i = 0; i < Number($('formation').value); i++) upgradeWideFormation(g, t);
  }
  t.mode = $('aim').value;
  tick(g, [{ do: 'devWave', n: Number($('wave').value) }]);
  g.countdown = 0; // the wave sets off on the next step
  aim = { heading: 0, nextStep: null, shot: -1e9 }; volley = { slots: new Set([0]), sides: [], at: -1e9 }; muzzles.clear(); shots = []; prevX.clear(); acc = 0; idleAt = -1; castAt = -1e9;
}
const crewLayout = () => archerCrewLayout(form.archerRow, t.wideFormation > 0);
const slotX = slot => t.x + (crewLayout()[slot][0] - ARCHER_BOARD / 2) * ARCHER_SCALE / 40;
/** Each slot faces its target: the side it fired to for a moment, then whatever the tower is aiming at, else the way it last faced. */
function crewSides() {
      const n = ARCHER_TIERS[form.archerRow].crew.length;
  return Array.from({ length: n }, (_, i) => g.time - volley.at < .19 && volley.sides[i] ? volley.sides[i]
    : t.target?.alive ? (t.target.x < slotX(i) ? -1 : 1) : volley.sides[i] ?? 1);
}
const durations = () => TOWER_FRAMES[form.family].map(([, ms]) => ms * (form.tempo ?? 1));
const frameStart = n => durations().slice(0, n).reduce((a, d) => a + d, 0);
/** The cast frame now: the shot's release frame lands on the engine's fire step, then the rest plays out and it rests on frame 0. */
function frameNow() {
  let ms = (g.time - castAt) * 1000;
  for (const [i, d] of durations().entries()) { if (ms < d) return i; ms -= d; }
  return 0;
}
function step() {
  g.hp = g.maxHp; // a test walk never loses
  for (const e of g.enemies) prevX.set(e, e.x);
  for (const ev of tick(g)) if (ev.t === 'fire' && ev.tower === t) {
    if (form.cannonRow !== undefined) { // the barrel snaps to the shot, and the ball leaves its muzzle
      aim.heading = cannonHeading(ev.target.x - t.x, ev.target.z - t.z); aim.nextStep = null; aim.shot = g.time;
      if (ev.ball) muzzles.set(ev.ball, cannonMuzzle(form.cannonRow, aim.heading));
    }
    if (ev.arrows) { // each arrow leaves a crew slot, which turns to face its target
      const n = ARCHER_TIERS[form.archerRow].crew.length;
      volley = { slots: new Set(), sides: [], at: g.time };
      ev.arrows.forEach((a, i) => { const slot = a === ev.recruitArrow ? 2 : archerSlot(t.shots - 1, n, i); volley.slots.add(slot); volley.sides[slot] ??= a.last.x < slotX(slot) ? -1 : 1; });
    }
    castAt = g.time - frameStart(RELEASE_FRAME[form.family]) / 1000; shots.push({ at: g.time, cont: shots.length > 0 && idleAt < shots[shots.length - 1].at }); }
  if (form.cannonRow !== undefined && g.time - aim.shot >= .175) turnCannon(aim, t.target?.alive && t.stunT <= 0 ? cannonHeading(t.target.x - t.x, t.target.z - t.z) : null, g.time);
  if (!t.target) idleAt = g.time; // a step with nothing to aim at: the gap after it is waiting, not cooling down
  if (g.wave >= Number($('wave').value) && !g.spawnQ.length && !g.enemies.some(e => e.alive) && !g.projs.length) restart();
}

// ---- view
function resize() {
  const dpr = Math.min(devicePixelRatio, 2), w = cv.clientWidth;
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * VH / VW * dpr); s = cv.width / VW;
}
const px = (x, z) => [(x + W / 2 - .5 - VX0) * s, (z + H / 2 - .5 - VY0) * s]; // world → canvas
const lift = y => Math.max(0, y - 1) * LIFT * s;
function draw() {
  ctx.fillStyle = '#24301d'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (plate?.naturalWidth) { const [x, y] = [(PLATE[0] - VX0) * s, (PLATE[1] - VY0) * s]; ctx.drawImage(plate, x, y, PLATE[2] * s, PLATE[3] * s); }
  const st = stats(g, t), [tx, ty] = px(t.x, t.z);
  // pads
  for (const [i, sp] of g.spots.entries()) {
    const [a, b] = px(sp.x, sp.z);
    ctx.strokeStyle = i === t.plot ? '#fff' : '#ffffff70'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(a, b, s, s * .7, 0, 0, 7); ctx.stroke();
  }
  if ($('ring').checked) {
    ctx.save(); ctx.globalAlpha = .18; ctx.fillStyle = '#5fd0ff'; ctx.beginPath(); ctx.ellipse(tx, ty, reach(st.range) * s, reach(st.range) * s * RANGE_ASPECT, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.setLineDash([10, 8]); ctx.strokeStyle = '#5fd0ff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  // things sort by depth, like the game's flat view
  const items = [];
  items.push([t.z, () => {
    if (!art) return;
    const { u, foot } = towerScale(form), k = s / (40 * u); // one tile is 40 art units
    bctx.clearRect(0, 0, size, size); paintTower(bctx, form, art, frameNow(), ALL_LAYERS, 0, aim.heading, form.archerRow !== undefined ? { slots: volley.slots, sides: crewSides(), recruited: t.wideFormation > 0 } : null);
    ctx.drawImage(board, tx - foot[0] * k, ty - foot[1] * k, size * k, size * k);
  }]);
  for (const e of g.enemies) if (e.alive) items.push([e.z, () => drawEnemy(e)]);
  items.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  for (const p of g.projs) drawProj(p);
  ctx.fillStyle = '#fff'; ctx.font = `${12 * Math.min(devicePixelRatio, 2)}px system-ui`; ctx.textAlign = 'left';
  ctx.fillText(`Wave ${g.wave} · ${g.enemies.filter(e => e.alive).length} on the road · ${g.time.toFixed(1)} s`, 10, cv.height - 10);
}
function drawEnemy(e) {
  const [a, b0] = px(e.x, e.z), b = b0 - lift(e.y), walk = ENEMY_WALKS[e.type], im = walkImg[e.type];
  const hp = Math.max(0, e.hp / e.maxHp), tall = (ENEMY_HEIGHT[e.type] ?? 1.6) * s;
  ctx.fillStyle = '#00000040'; ctx.beginPath(); ctx.ellipse(a, b0, tall * .22, tall * .08, 0, 0, 7); ctx.fill();
  if (walk && im.complete && im.naturalWidth) {
    const f = Math.floor(g.time / walk.frameTime) % walk.frames, k = tall / walk.contactHeight, flip = (e.x - (prevX.get(e) ?? e.x)) < 0;
    ctx.save(); ctx.translate(a, b); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, f % walk.columns * walk.width, Math.floor(f / walk.columns) * walk.height, walk.width, walk.height,
      -walk.width * k / 2, -walk.baseline * k, walk.width * k, walk.height * k);
    ctx.restore();
  } else {
    ctx.fillStyle = ENEMY_COL[e.type] || '#ddd'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(a, b - tall * .4, tall * .3, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#000a'; ctx.fillRect(a - tall * .25, b - tall - 6, tall * .5, 4);
  ctx.fillStyle = hp > .5 ? '#7fdc4f' : hp > .25 ? '#f2b544' : '#e0503a'; ctx.fillRect(a - tall * .25, b - tall - 6, tall * .5 * hp, 4);
}
function drawProj(p) {
  if (p.k === 'shard') { const [a, b] = px(p.p.x, p.p.z); dot(a, b - lift(p.p.y), s * .22, '#bfe8ff'); return; }
  const q = Math.min(1, p.t / p.T), to = p.k === 'arrow' ? p.last : p.aim, arc = p.k === 'bomblet' ? 1.2 : p.k === 'boulder' ? 8 : p.arc;
  const x = p.s.x + (to.x - p.s.x) * q, z = p.s.z + (to.z - p.s.z) * q;
  const y = p.s.y + (to.y - p.s.y) * q + arc * 4 * q * (1 - q);
  let [a, b] = px(x, z);
  const m = muzzles.get(p); // a cannonball starts at the barrel's muzzle, then flies to where the enemy will be
  if (m) { const [sx, sy] = px(t.x, t.z + .3), [ex, ey] = px(p.s.x, p.s.z); a += (sx + m[0] * s / 40 - ex) * (1 - q); b += (sy + m[1] * s / 40 - ey + lift(p.s.y)) * (1 - q); }
  if (p.k === 'arrow') {
    const [a2, b2] = px(to.x, to.z), ang = Math.atan2(b2 - lift(to.y) - (b - lift(y)), a2 - a);
    ctx.save(); ctx.translate(a, b - lift(y)); ctx.rotate(ang); ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 3 * (p.big ? 1.2 : 1);
    ctx.beginPath(); ctx.moveTo(-s * .4, 0); ctx.lineTo(s * .3, 0); ctx.stroke(); ctx.restore();
  } else dot(a, b - lift(y), s * (p.k === 'ball' ? .24 : .14), '#2e2e36');
}
function dot(x, y, r, fill) { ctx.fillStyle = fill; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); }

// ---- the check: the gap between shots is the stat cooldown
function readout() {
  const st = stats(g, t), gaps = shots.map((v, i) => (v.cont ? v.at - shots[i - 1].at : null)).filter(d => d != null);
  $('sDmg').textContent = st.dmg.toFixed(1); $('sRange').textContent = `${reach(st.range).toFixed(2)} tiles`; $('sRate').textContent = `Every ${st.rate.toFixed(3)} s`;
  $('sShots').textContent = String(t.shots);
  const inRange = g.enemies.filter(e => e.alive && withinReach(t, e, st.range) && !tooClose(g, t, e)).length;
  $('sIn').textContent = String(inRange);
  const v = $('verdict');
  if (gaps.length) {
    // The engine steps at 30 a second and fires once the cooldown has run out, so a gap with a target throughout is
    // the cooldown rounded up to a step. Gaps that began with the tower idle are left out.
    const tight = gaps, low = Math.min(...tight);
    $('sGap').textContent = tight.length ? `${low.toFixed(3)} s shortest` : '–';
    const ok = tight.length && low >= st.rate - 1e-6 && low <= st.rate + DT + 1e-6;
    v.className = tight.length ? (ok ? 'ok' : 'off') : '';
    v.textContent = !tight.length ? 'Waiting for back-to-back shots.' : ok ? 'Matches the game: the shortest gap is the cooldown, rounded up to one 1/30 s engine step.' : 'Off: the shortest gap is not the cooldown. A drum, banner or haste changes it.';
  } else { $('sGap').textContent = '–'; v.className = ''; v.textContent = 'Waiting for the first two shots.'; }
  $('log').innerHTML = shots.slice(-8).map(v => `<li>${v.at.toFixed(2)} s${v.cont ? '' : ' (first after idle)'}</li>`).join('');
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!paused) { acc += dt * Number($('speed').value); while (acc >= DT) { step(); acc -= DT; } }
  draw(); readout();
}
cv.addEventListener('pointerdown', ev => {
  const r = cv.getBoundingClientRect(), k = cv.width / r.width, x = (ev.clientX - r.left) * k, y = (ev.clientY - r.top) * k;
  let best = -1, bd = (1.4 * s) ** 2;
  g.spots.forEach((sp, i) => { const [a, b] = px(sp.x, sp.z), d = (a - x) ** 2 + (b - y) ** 2; if (d < bd) { bd = d; best = i; } });
  if (best >= 0) { pad = best; restart(); }
});
$('map').addEventListener('change', () => { pad = null; loadMap(); });
for (const id of ['form', 'formation', 'aim', 'wave']) $(id).addEventListener('change', restart);
$('restart').addEventListener('click', restart);
$('pause').addEventListener('click', () => { paused = !paused; $('pause').textContent = paused ? 'Play' : 'Pause'; });
addEventListener('resize', resize);
$('pause').textContent = paused ? 'Play' : 'Pause';
resize(); loadMap(); requestAnimationFrame(frame);

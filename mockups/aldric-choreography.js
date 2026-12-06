import { HEROES, HERO_SPEED } from '../src/content/heroes.ts';
import { ALDRIC_ART, ALDRIC_HIT, ALDRIC_RUN, aldricPose } from '../src/aldric-battle.ts';
import { HERO_ART_HEIGHT, HERO_HEIGHT } from '../src/battle-unit-scale.js';
import aldricUrl from '../src/art/battle/aldric-animation.webp';
import chibiIdleUrl from './art/aldric-v2/idle.png';
import chibiRunUrl from './art/aldric-v2/run.png';
import chibiAttackUrl from './art/aldric-v2/attack.png';

const RATE = HEROES.aldric.rate;
const HERO_TILES = HERO_HEIGHT;
const RUN_TILES = 6;
// One pass, in seconds. The second pass mirrors it, running back and facing left.
const PHASES = [
  ['Idle', 1.5],
  ['Run', RUN_TILES / HERO_SPEED],
  ['Ready', .25],
  ['Attack', 3 * RATE],
  ['Hit reaction', ALDRIC_HIT.duration],
  ['Idle', .8],
];
const PASS = PHASES.reduce((sum, [, length]) => sum + length, 0);
const LOOP = 2 * PASS;

/** Where the sequence is at `t` seconds: the phase, Aldric's place in tiles, and the inputs the pose rules take. */
function sample(t) {
  const dir = t < PASS ? 1 : -1;
  let local = t % PASS, index = 0;
  while (local >= PHASES[index][1]) local -= PHASES[index++][1];
  const name = PHASES[index][0];
  const from = dir > 0 ? 2 : 2 + RUN_TILES;
  const ran = name === 'Run' ? local * HERO_SPEED : index > 1 ? RUN_TILES : 0;
  const s = { name, dir, x: from + dir * ran, walked: ran, swing: undefined, hitAge: Infinity, braced: name === 'Ready' || name === 'Attack' };
  if (name === 'Attack') s.swing = local % RATE; // a swing starts every RATE seconds, as the engine's cooldown does
  if (name === 'Hit reaction') s.hitAge = local;
  return s;
}

// Sheets. `anchorX` is the feet centre in the cell; `contactHeight` is the standing figure’s height in cell pixels
// (the run sheet’s is scaled from its shield, which is the same size in every sheet).
const V1 = { url: aldricUrl, ...ALDRIC_ART, columns: 8, anchorX: ALDRIC_ART.width / 2 };
const V2 = {
  idle: { url: chibiIdleUrl, width: 1254, height: 1254, baseline: 1179, contactHeight: 1105, columns: 6, anchorX: 625.5, frames: 12, frameTime: .12 },
  run: { url: chibiRunUrl, width: 512, height: 469, baseline: 444, contactHeight: 395, columns: 4, anchorX: 312, rowOffsets: [0, 470], frames: 8 },
  attack: { url: chibiAttackUrl, width: 540, height: 555, baseline: 525, contactHeight: 442.5, columns: 8, anchorX: 270,
    starts: [0, .05, .12, .22, .27, .39, .47, .54], swing: .6 },
};

function v1Pose(t, s) {
  const attack = s.swing !== undefined && s.swing < .36 ? s.swing : undefined; // the engine ends a swing at .36 s
  const p = aldricPose(t, attack, s.name === 'Run', s.walked, s.hitAge, s.braced);
  const label = p.row === 3 ? 'Hit reaction' : p.row === 2 ? 'Attack' : p.row === 1 ? 'Run' : s.braced ? 'Ready (held idle cel)' : 'Idle';
  return { art: V1, frame: p.frame, row: p.row, recoil: p.recoil, flash: p.flash, overlay: p.flash > 0 ? { frame: 0, row: 4 } : null, label, frames: [8, 8, 8, 3][p.row] };
}

function v2Pose(t, s) {
  const hit = s.hitAge < ALDRIC_HIT.duration ? aldricPose(0, undefined, false, 0, s.hitAge, false) : null;
  const ready = { art: V2.attack, frame: 0, label: 'Ready (slash frame 1)', frames: 8 };
  let pose;
  if (hit) pose = { ...ready, label: 'Hit reaction (code flash)' };
  else if (s.swing !== undefined && s.swing < V2.attack.swing) {
    pose = { art: V2.attack, frame: V2.attack.starts.findLastIndex(start => start <= s.swing), label: 'Attack', frames: 8 };
  } else if (s.name === 'Run') {
    pose = { art: V2.run, frame: Math.floor(s.walked / ALDRIC_RUN.tilesPerFrame) % V2.run.frames, label: 'Run', frames: 8 };
  } else if (s.braced) pose = ready;
  else pose = { art: V2.idle, frame: Math.floor(t / V2.idle.frameTime) % V2.idle.frames, label: 'Idle', frames: 12 };
  return { ...pose, row: 0, recoil: hit?.recoil ?? 0, flash: hit?.flash ?? 0 };
}

const images = new Map();
function imageFor(url) {
  if (!images.has(url)) { const image = new Image(); image.src = url; images.set(url, image); }
  return images.get(url);
}
const flashCanvas = document.createElement('canvas');
const flashContext = flashCanvas.getContext('2d');

function drawCel(ctx, art, frame, row, x, ground, heroPx, dir, codeFlash = 0) {
  const image = imageFor(art.url);
  if (!image.naturalWidth) return;
  const scale = heroPx / art.contactHeight;
  const atlasRow = row + Math.floor(frame / art.columns);
  const sx = (frame % art.columns) * art.width, sy = art.rowOffsets?.[atlasRow] ?? atlasRow * art.height;
  const w = art.width * scale, h = art.height * scale, left = -art.anchorX * scale, top = -art.baseline * scale;
  ctx.save();
  ctx.translate(x, ground);
  ctx.scale(dir, 1);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, sx, sy, art.width, art.height, left, top, w, h);
  if (codeFlash > 0) {
    flashCanvas.width = Math.ceil(w * 2); flashCanvas.height = Math.ceil(h * 2);
    flashContext.drawImage(image, sx, sy, art.width, art.height, 0, 0, flashCanvas.width, flashCanvas.height);
    flashContext.globalCompositeOperation = 'source-atop';
    flashContext.fillStyle = '#fff';
    flashContext.fillRect(0, 0, flashCanvas.width, flashCanvas.height);
    flashContext.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = codeFlash;
    ctx.drawImage(flashCanvas, left, top, w, h);
  }
  ctx.restore();
}

const stages = ['v1', 'v2'].map(id => {
  const canvas = document.getElementById(id);
  return { id, canvas, context: canvas.getContext('2d'), label: document.getElementById(`${id}-pose`), pose: id === 'v1' ? v1Pose : v2Pose };
});

function draw(stage, t) {
  const { canvas, context: ctx } = stage;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio, 2);
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tile = Math.min(width / (RUN_TILES + 4), (height - 40) / (HERO_TILES + .3));
  const left = (width - (RUN_TILES + 4) * tile) / 2, ground = height - 28;
  ctx.fillStyle = '#22342a'; ctx.fillRect(0, 0, width, ground);
  ctx.fillStyle = '#344032'; ctx.fillRect(0, ground, width, height - ground);
  ctx.fillStyle = '#405749';
  for (let n = 0; n <= RUN_TILES + 4; n++) ctx.fillRect(left + n * tile, 10, 1, ground - 10);
  ctx.fillStyle = '#7c8b72'; ctx.fillRect(0, ground, width, 1);

  const s = sample(t), p = stage.pose(t, s);
  const heroPx = HERO_TILES * tile;
  const x = left + s.x * tile - s.dir * p.recoil * heroPx / HERO_ART_HEIGHT;
  ctx.fillStyle = '#0b140db0'; ctx.beginPath(); ctx.ellipse(x, ground + 2, tile * .3, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  if (p.overlay) {
    drawCel(ctx, p.art, p.frame, p.row, x, ground, heroPx, s.dir);
    ctx.save(); ctx.globalAlpha = p.flash; drawCel(ctx, p.art, p.overlay.frame, p.overlay.row, x, ground, heroPx, s.dir); ctx.restore();
  } else {
    drawCel(ctx, p.art, p.frame, p.row, x, ground, heroPx, s.dir, p.flash);
  }
  const text = `${p.label} · frame ${p.frame + 1}/${p.frames} · facing ${s.dir > 0 ? 'right' : 'left'}`;
  if (stage.label.textContent !== text) stage.label.textContent = text;
}

const play = document.getElementById('play');
const playback = document.getElementById('playback');
const seek = document.getElementById('seek');
const time = document.getElementById('time');
seek.max = Math.round(LOOP * 1000);
let t = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, previous;
const setPlaying = value => { playing = value; play.textContent = playing ? 'Pause' : 'Play'; };
setPlaying(playing);
play.addEventListener('click', () => setPlaying(!playing));
document.getElementById('restart').addEventListener('click', () => { t = 0; });
seek.addEventListener('input', () => { setPlaying(false); t = seek.valueAsNumber / 1000; });
Object.values(V2).forEach(art => imageFor(art.url));
imageFor(V1.url);

function tick(now) {
  const dt = Math.min((now - (previous ?? now)) / 1000, .05);
  previous = now;
  if (playing) t = (t + dt * Number(playback.value)) % LOOP;
  for (const stage of stages) draw(stage, t);
  seek.value = Math.round(t * 1000);
  const label = `${t.toFixed(2)} / ${LOOP.toFixed(1)} s · ${sample(t).name}`;
  if (time.textContent !== label) time.textContent = label;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

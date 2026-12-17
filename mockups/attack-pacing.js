import { HERO_SWING, HEROES } from '../src/content/heroes.ts';
import { ALDRIC_V2, ALDRIC_ART, ALDRIC_ATTACK, ALDRIC_HIT, ALDRIC_IDLE, aldricPoseV2, aldricPose } from '../src/aldric-battle.ts';
import { ENEMY_WALKS } from '../src/enemy-walks.js';
import { ENEMY_HEIGHT, HERO_ART_HEIGHT, HERO_HEIGHT } from '../src/battle-unit-scale.js';
import aldricUrl from '../src/art/battle/aldric-animation.webp';
import chibiAttackUrl from '../src/art/battle/aldric-v2-attack.webp';

const aldric = HEROES.aldric;
// `starts`, `swing` and `hit` are in seconds at the version's own pace; the Swing input stretches them evenly.
const VERSIONS = {
  v1: {
    url: aldricUrl, art: { ...ALDRIC_ART, columns: 8 }, row: 2, starts: ALDRIC_ATTACK.starts,
    swing: HERO_SWING.duration, hit: HERO_SWING.contact, rest: { row: 0, frame: ALDRIC_IDLE.braceFrame }, // the engine's swing and contact today
  },
  v2: {
    url: chibiAttackUrl, art: ALDRIC_V2.attack,
    row: 0, starts: ALDRIC_V2.attack.starts, swing: HERO_SWING.duration, hit: HERO_SWING.contact, rest: { row: 0, frame: 0 },
  },
};
const hero = { tiles: HERO_HEIGHT };
const orc = { url: ENEMY_WALKS.soldier.url, art: ENEMY_WALKS.soldier, tiles: ENEMY_HEIGHT.soldier };

const ORC_GAP = 1.3; // tiles between the two; the engine lets the orc close to Aldric's .95-tile reach
const $ = selector => document.querySelector(selector);
const play = $('#play');
const playback = $('#playback');
const images = new Map();
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches; // reduced motion: start paused

function imageFor(url) {
  if (!images.has(url)) { const image = new Image(); image.src = url; images.set(url, image); }
  return images.get(url);
}

const flashCanvas = document.createElement('canvas');
const flashContext = flashCanvas.getContext('2d');

/** Draws one cel. `flash` (0–1) lays a white silhouette of the same cel on top: no extra art needed. */
function drawCel(ctx, url, art, tiles, tile, x, y, frame, row, side, flash = 0) {
  const image = imageFor(url);
  if (!image.naturalWidth) return;
  const scale = tiles * tile / art.contactHeight;
  const w = art.width * scale, h = art.height * scale;
  const cel = target => target.drawImage(image, (frame % art.columns) * art.width, row * art.height, art.width, art.height, 0, 0, target.canvas.width, target.canvas.height);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, (frame % art.columns) * art.width, row * art.height, art.width, art.height, -w / 2, -art.baseline * scale, w, h);
  if (flash > 0) {
    flashCanvas.width = Math.ceil(w * 2); flashCanvas.height = Math.ceil(h * 2);
    cel(flashContext);
    flashContext.globalCompositeOperation = 'source-atop';
    flashContext.fillStyle = '#fff';
    flashContext.fillRect(0, 0, flashCanvas.width, flashCanvas.height);
    flashContext.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = flash;
    ctx.drawImage(flashCanvas, -w / 2, -art.baseline * scale, w, h);
  }
  ctx.restore();
}

/** The orc's stand-in hit reaction: a short shove away from the blow and a fading white flash. */
const reaction = age => ({ shove: age < .25 ? 4 * Math.sin(Math.PI * age / .25) : 0, flash: age < .08 ? .75 * (1 - age / .08) : 0 });

/** Where a lane is in its attack cycle: the swing plays, then Aldric holds his ready pose until the next attack. */
function state(lane) {
  const v = VERSIONS[lane.version], k = lane.swing / v.swing;
  const cycle = Math.max(lane.interval, lane.swing); // the next swing waits for this one to finish, as in battle
  const local = lane.time % cycle;
  const hitAt = v.hit * k;
  const sinceHit = lane.time < hitAt ? Infinity : (local - hitAt + cycle) % cycle;
  if (local >= lane.swing) return { v, cycle, hitAt, sinceHit, row: v.rest.row, frame: v.rest.frame };
  return { v, cycle, hitAt, sinceHit, row: v.row, frame: v.starts.findLastIndex(start => start * k <= local) };
}

function draw(lane) {
  const { canvas, context: ctx } = lane;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio, 2);
  if (canvas.width !== Math.round(width * dpr)) { canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tile = Math.min(width / 7, height * .36), ground = height - 26;
  ctx.fillStyle = '#22342a'; ctx.fillRect(0, 0, width, ground);
  ctx.fillStyle = '#344032'; ctx.fillRect(0, ground, width, height - ground);
  ctx.fillStyle = '#405749';
  for (let x = width / 2 % tile; x < width; x += tile) ctx.fillRect(x, 10, 1, ground - 10);
  ctx.fillStyle = '#7c8b72'; ctx.fillRect(0, ground, width, 1);

  const s = state(lane);
  const heroX = width / 2 - ORC_GAP * tile / 2, orcX = heroX + ORC_GAP * tile;
  for (const x of [heroX, orcX]) { ctx.fillStyle = '#0b140db0'; ctx.beginPath(); ctx.ellipse(x, ground + 2, tile * .25, 3, 0, 0, Math.PI * 2); ctx.fill(); }

  const age = s.sinceHit, orcHit = reaction(age);
  drawCel(ctx, orc.url, orc.art, orc.tiles, tile, orcX + orcHit.shove, ground, 0, 0, -1, orcHit.flash);
  // Aldric's own hit uses the game's recoil and flash. V1 swaps to its hurt cels and painted flash (rows 3 and 4);
  // V2 has no hit art, so it holds the ready cel and makes the flash from it in code.
  const hurt = lane.time - lane.hurtAt;
  const hurtPose = lane.version === 'v1' ? aldricPose : aldricPoseV2;
  const pose = hurt < ALDRIC_HIT.duration ? hurtPose(0, undefined, false, 0, hurt, false) : null;
  const heroX2 = heroX - (pose?.recoil ?? 0) * hero.tiles * tile / HERO_ART_HEIGHT;
  if (pose && lane.version === 'v1') {
    drawCel(ctx, s.v.url, s.v.art, hero.tiles, tile, heroX2, ground, pose.frame, pose.row, 1);
    if (pose.flash > 0) { ctx.save(); ctx.globalAlpha = pose.flash; drawCel(ctx, s.v.url, s.v.art, hero.tiles, tile, heroX2, ground, 0, 4, 1); ctx.restore(); }
  } else {
    drawCel(ctx, s.v.url, s.v.art, hero.tiles, tile, heroX2, ground, pose?.frame ?? s.frame, s.row, 1, pose?.flash ?? 0);
  }
  if (age < .6) {
    ctx.save();
    ctx.globalAlpha = 1 - age / .6;
    ctx.font = '700 15px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 3;
    ctx.strokeStyle = '#2a1a10'; ctx.fillStyle = '#ffd77a';
    const y = ground - orc.tiles * tile - 6 - 22 * age;
    ctx.strokeText(`-${aldric.dmg}`, orcX, y); ctx.fillText(`-${aldric.dmg}`, orcX, y);
    ctx.restore();
  }
  ctx.fillStyle = '#b9c7ba'; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`Frame ${s.row === s.v.row && lane.time % s.cycle < lane.swing ? s.frame + 1 : 'ready'}`, 12, 22);
}

function updateMetrics(lane) {
  const v = VERSIONS[lane.version], cycle = Math.max(lane.interval, lane.swing);
  const capped = lane.interval < lane.swing ? ' (capped by the swing)' : '';
  lane.metrics.textContent = `Hit at ${(v.hit * lane.swing / v.swing).toFixed(2)} s · rest ${(cycle - lane.swing).toFixed(2)} s · `
    + `${(1 / cycle).toFixed(2)} attacks/s${capped} · ${(aldric.dmg / cycle).toFixed(1)} damage/s on one target`;
}

function makeLane(label, version, interval) {
  const section = $('#lane-template').content.firstElementChild.cloneNode(true);
  const find = selector => section.querySelector(selector);
  const canvas = find('canvas');
  const lane = {
    canvas, context: canvas.getContext('2d'), time: 0, hurtAt: -Infinity, version, interval, swing: VERSIONS[version].swing,
    versionInput: find('.version'), intervalInput: find('.interval'), swingInput: find('.swing'), metrics: find('.metrics'),
  };
  find('.lane-title').textContent = label;
  canvas.setAttribute('aria-label', `Lane ${label}: Aldric attacking an orc`);
  const sync = () => {
    lane.versionInput.value = lane.version;
    lane.intervalInput.value = lane.interval;
    lane.swingInput.value = lane.swing;
    lane.time = 0;
    updateMetrics(lane);
  };
  lane.versionInput.addEventListener('change', () => { lane.version = lane.versionInput.value; lane.swing = VERSIONS[lane.version].swing; sync(); });
  find('.defaults').addEventListener('click', () => { lane.interval = aldric.rate; lane.swing = VERSIONS[lane.version].swing; sync(); });
  for (const [key, input] of [['interval', lane.intervalInput], ['swing', lane.swingInput]]) {
    input.addEventListener('input', () => {
      if (input.validity.valid && input.valueAsNumber > 0) { lane[key] = input.valueAsNumber; updateMetrics(lane); }
    });
    input.addEventListener('blur', () => { input.value = lane[key]; });
  }
  $('#lanes').append(section);
  sync();
  return lane;
}

const lanes = [makeLane('A', 'v2', 1.4), makeLane('B', 'v2', aldric.rate), makeLane('C', 'v2', .8)]; // V1 stays one pick away
Object.values(VERSIONS).forEach(v => imageFor(v.url));
imageFor(orc.url);

play.textContent = playing ? 'Pause' : 'Play';
play.addEventListener('click', () => { playing = !playing; play.textContent = playing ? 'Pause' : 'Play'; });
$('#hurt').addEventListener('click', () => lanes.forEach(lane => { lane.hurtAt = lane.time; }));
$('#restart').addEventListener('click', () => lanes.forEach(lane => { lane.time = 0; }));
let previous;
function tick(now) {
  const dt = Math.min((now - (previous ?? now)) / 1000, .05);
  previous = now;
  for (const lane of lanes) {
    if (playing) lane.time += dt * Number(playback.value);
    draw(lane);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

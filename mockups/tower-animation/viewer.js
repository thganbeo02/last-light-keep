import { ENEMY_WALKS } from '../../src/enemy-walks.js';
import { ENEMY_CY } from '../../src/content/enemy-dims.ts';
import { MUZZLE_Y } from '../../src/content/tower-dims.ts';
import { TT } from '../../src/content/towers.ts';
import { BATTLE_ART_PIXELS_PER_TILE as TILE_ART, ENEMY_HEIGHT, UNIT_SCALE } from '../../src/battle-unit-scale.js';
import { ARCHER_BOARD, ARCHER_RELEASE, ARCHER_SCALE, ARCHER_CELL, ARCHER_TIERS, ARCHER_WAIST } from '../../src/archer-battle.ts';
import archerCrewUrl from '../../src/art/battle/archer-crew.webp';
import archerTowersUrl from '../../src/art/battle/archer-animation.webp';
import { CANNON_ART, CANNON_BOARD, CANNON_CELL, CANNON_SCALE, CANNON_VIEWS, GUNNER_FOOT, GUNNER_SCALE, cannonMuzzle, cannonRecoil } from '../../src/cannon-battle.ts';
import cannonCrewUrl from '../../src/art/battle/cannon-crew.webp';
import { FROST_SPIRE, TOWER_ART, TOWER_FRAMES } from './forms.js';

const $ = id => document.getElementById(id);
const stage = $('stage').getContext('2d');
const small = $('small').getContext('2d');
const toggles = Object.fromEntries([...document.querySelectorAll('[data-layer]')].map(box => [box.dataset.layer, box]));
const layerLabels = Object.fromEntries(['base', 'rail'].map(key => [key, toggles[key].nextElementSibling]));
const allLayers = Object.fromEntries(Object.keys(toggles).map(key => [key, { checked: true }]));
const play = $('play'), fire = $('fire'), scrub = $('scrub'), robe = $('robe');
const size = 512;
const mageCell = 384;
const mageWaist = 278;
const mageSize = ARCHER_BOARD * ARCHER_TIERS[0].crew[0][2];
const MAGE_TIP = [338, 222]; // the staff crystal in the burst frame (frame 4) of the 384px crew cell
const mageSheet = '../../docs/art/ice-mage-crew-sheet.png';
const mageGif = '../../docs/art/ice-mage-cast.gif';
const [spireX, spireY, spireSize] = FROST_SPIRE.bounds;
const spireScale = spireSize / FROST_SPIRE.sourceSize;
const fx = $('fx').getContext('2d');
const enemyImages = Object.fromEntries(Object.entries(ENEMY_WALKS).map(([key, w]) => {
  const image = new Image(); image.src = w.url; return [key, image];
}));
const FX_W = 3 * size;
// Enemy position in tiles from the tower's foot (dx right, dz down-screen), as the game's flat view lays out the ground.
const target = { kind: 'soldier', dx: 4, dz: .4, hit: -1e9 };
const RELEASE_FRAME = { Archer: 4, Cannon: 2, 'Frost Spire': 4 };
const RANGE = { 'arrow-a': 11, 'cannon-a': 12, 'cannon-b': 4.5 };
const RING = { arrow: '#3f8f3f', cannon: '#4a4f5a', frost: '#5fd0ff' };
const GROUND_Y = 1.05, LIFT = .8; // world y of the road, and screen height per world y (the game's H3)
let shot = null;
let selected, art, sequence, frame = 0, elapsed = 0, pending = 0, last = null, once = false;

async function loadImage(url, width, height) {
  const image = new Image();
  image.src = url;
  await image.decode();
  if (image.naturalWidth !== width || image.naturalHeight !== height) throw new Error('Invalid atlas dimensions');
  return image;
}
const archerArt = Promise.all([
  loadImage(archerTowersUrl, 2 * ARCHER_CELL, ARCHER_TIERS.length * ARCHER_CELL),
  loadImage(archerCrewUrl, 6 * ARCHER_CELL, 2 * ARCHER_CELL),
]).then(([towers, crew]) => ({ towers, crew }));
const cannonUrls = import.meta.glob('../../src/art/battle/{cannon-1,cannon-2,twin-battery,siege-mortar,scattershot}-battle.webp', { eager: true, import: 'default' });
const cannonCrew = loadImage(cannonCrewUrl, 6 * CANNON_CELL, 4 * CANNON_CELL);
const cannonArt = CANNON_ART.map(({ key }, row) => {
  const url = cannonUrls[`../../src/art/battle/${key}.webp`];
  return Promise.all([
    loadImage(url, 3 * CANNON_CELL, (row >= 3 ? 5 : 3) * CANNON_CELL),
    cannonCrew,
  ]).then(([mount, crew]) => ({ mount, crew, url }));
});
const mageCrew = loadImage(mageSheet, mageCell * 6, mageCell * 2);
const spireArt = FROST_SPIRE.levels.map(({ file, mageY, rim }) => {
  const url = `../../docs/art/${file}`;
  const front = new Path2D();
  rim.forEach(([x, y], index) => {
    front[index === 0 ? 'moveTo' : 'lineTo'](spireX + x * spireScale, spireY + y * spireScale);
  });
  front.closePath();
  const withoutRim = new Path2D(front);
  withoutRim.rect(0, 0, size, size);
  return Promise.all([
    loadImage(url, FROST_SPIRE.sourceSize, FROST_SPIRE.sourceSize),
    mageCrew,
  ]).then(([base, crew]) => ({ base, crew, front, withoutRim, mageY, url }));
});

function paintArcher(ctx, tower, images, index, layers) {
  const tier = ARCHER_TIERS[tower.archerRow];
  const layer = column => ctx.drawImage(images.towers, column * ARCHER_CELL, tower.archerRow * ARCHER_CELL,
    ARCHER_CELL, ARCHER_CELL, 0, 0, ARCHER_BOARD, ARCHER_BOARD);
  if (layers.base.checked) layer(0);
  if (layers.crew.checked) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, ARCHER_BOARD, tier.cutoff);
    ctx.clip();
    tier.crew.forEach(([x, y, scale], slot) => {
      const pose = slot === 0 || (tower.id === 'arrow-b' && slot === 1 && index >= 4) ? index : 0;
      ctx.drawImage(images.crew, pose * ARCHER_CELL, tier.color * ARCHER_CELL, ARCHER_CELL, ARCHER_CELL,
        x - ARCHER_BOARD * scale / 2, y - ARCHER_WAIST * scale, ARCHER_BOARD * scale, ARCHER_BOARD * scale);
    });
    ctx.restore();
  }
  if (layers.rail.checked) layer(1);
}
function paintCannon(ctx, tower, images, index, layers) {
  const { crew, foot } = CANNON_ART[tower.cannonRow];
  const heading = 0;
  const [barrel] = CANNON_VIEWS[heading];
  const [rx, ry] = cannonRecoil(heading, index);
  ctx.save();
  // Leave room for the gunner, whose feet sit beyond the mount's artboard.
  ctx.translate(70, 18);
  ctx.scale(.83, .83);
  const layer = (cell, x = 0, y = 0) => ctx.drawImage(images.mount,
    cell % 3 * CANNON_CELL, Math.floor(cell / 3) * CANNON_CELL, CANNON_CELL, CANNON_CELL,
    x, y, CANNON_BOARD, CANNON_BOARD);
  if (layers.base.checked) {
    layer(0);
    if (tower.cannonRow >= 3) layer(7 + heading);
  }
  if (layers.weapon.checked) layer(barrel, rx, ry);
  if (layers.rail.checked) layer(1);
  if (layers.crew.checked) {
    const scale = GUNNER_SCALE / CANNON_SCALE;
    const crewSize = CANNON_BOARD * scale;
    ctx.drawImage(images.crew, index * CANNON_CELL, crew * CANNON_CELL, CANNON_CELL, CANNON_CELL,
      (CANNON_BOARD - crewSize) / 2 - 42 / CANNON_SCALE,
      foot + 8 / CANNON_SCALE - GUNNER_FOOT * scale, crewSize, crewSize);
  }
  ctx.restore();
}
function show(src, label) {
  const img = new Image(); img.src = src; img.alt = label;
  const caption = document.createElement('p'); caption.textContent = `${label} — right-click the image, Copy Image`;
  $('shown').replaceChildren(caption, img);
  img.scrollIntoView({ block: 'nearest' });
}
async function showText(label, url) {
  const pre = document.createElement('pre'), caption = document.createElement('p');
  caption.textContent = label;
  try { pre.textContent = await (await fetch(url)).text(); } catch { pre.textContent = 'Could not load this file.'; }
  $('shown').replaceChildren(caption, pre);
  pre.scrollIntoView({ block: 'nearest' });
}
function addExport(tower, images, render, label, frameCount) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => {
    const sheet = document.createElement('canvas');
    sheet.width = size * (frameCount === 6 ? 3 : 1);
    sheet.height = size * (frameCount === 6 ? 2 : 1);
    const context = sheet.getContext('2d');
    for (let index = 0; index < frameCount; index++) {
      context.setTransform(1, 0, 0, 1, index % 3 * size, Math.floor(index / 3) * size);
      context.save();
      context.beginPath();
      context.rect(0, 0, size, size);
      context.clip();
      render(context, tower, images, index, allLayers);
      context.restore();
    }
    show(sheet.toDataURL(), label);
  });
  $('links').append(button);
}
function paintSpire(ctx, images, index, layers) {
  if (layers.base.checked) {
    ctx.save();
    if (!layers.rail.checked) ctx.clip(images.withoutRim, 'evenodd');
    ctx.drawImage(images.base, spireX, spireY, spireSize, spireSize);
    ctx.restore();
  }
  if (layers.crew.checked) {
    ctx.drawImage(images.crew, index * mageCell, Number(robe.value) * mageCell, mageCell, mageCell,
      FROST_SPIRE.mageX - mageSize / 2, images.mageY - mageWaist * mageSize / mageCell, mageSize, mageSize);
  }
  if (layers.rail.checked) {
    ctx.save();
    ctx.clip(images.front);
    ctx.drawImage(images.base, spireX, spireY, spireSize, spireSize);
    ctx.restore();
  }
}
function paint(ctx, index, layers) {
  ctx.clearRect(0, 0, size, size);
  if (selected.spireLevel !== undefined) paintSpire(ctx, art, index, layers);
  else if (selected.cannonRow !== undefined) paintCannon(ctx, selected, art, index, layers);
  else paintArcher(ctx, selected, art, index, layers);
}
// The game's scale for the selected tower, in this stage's pixels. u = stage px per game art unit; a tile is 40 art units.
function rig(tower) {
  const form = ['1', '2', '3', 'a', 'b'][tower.archerRow ?? tower.cannonRow ?? tower.spireLevel], spec = form === 'a' || form === 'b';
  const key = spec ? form : Number(form);
  if (tower.archerRow !== undefined) {
    const tier = ARCHER_TIERS[tower.archerRow], [x, y, scale] = tier.crew[0];
    return { type: 'arrow', u: 1 / ARCHER_SCALE, foot: [256, tier.foot], range: RANGE[tower.id] ?? TT.arrow.range, my: MUZZLE_Y.arrow[key],
      speed: form === 'a' ? 26 : 17, big: form === 'a', from: [x + (ARCHER_RELEASE[0] - ARCHER_BOARD / 2) * scale, y + (ARCHER_RELEASE[1] - ARCHER_WAIST) * scale] };
  }
  if (tower.cannonRow !== undefined) {
    const u = .83 / CANNON_SCALE, foot = [70 + .83 * 256, 18 + .83 * CANNON_ART[tower.cannonRow].foot], [mx, my] = cannonMuzzle(tower.cannonRow, 0);
    return { type: 'cannon', u, foot, range: RANGE[tower.id] ?? TT.cannon.range, my: MUZZLE_Y.cannon[key], from: [foot[0] + mx * u, foot[1] + my * u],
      splash: form === 'a' ? 3 : form === 'b' ? 0 : TT.cannon.splash + .25 * tower.cannonRow, mortar: form === 'a', cone: form === 'b' };
  }
  // ponytail: the Frost Spire mage art isn't in the game yet; it borrows the archer scale and the frost muzzle height
  const u = 1 / ARCHER_SCALE, k = mageSize / mageCell, { mageY } = FROST_SPIRE.levels[tower.spireLevel];
  // the shard leaves the staff crystal; pathAt adds .3 tile to `from`, so take it off here
  const from = [FROST_SPIRE.mageX - mageSize / 2 + MAGE_TIP[0] * k, mageY - mageWaist * k + MAGE_TIP[1] * k - .3 * 40 * u];
  return { type: 'frost', u, foot: [256, 480], range: TT.frost.range, my: MUZZLE_Y.frost[key], from };
}
const tileOf = r => 40 * r.u;
function updateReadout() {
  if (!selected) return;
  const r = rig(selected), d = Math.hypot(target.dx, target.dz);
  $('readout').textContent = `${target.dx.toFixed(1)} right, ${target.dz.toFixed(1)} down · distance ${d.toFixed(1)} tiles · range ${r.range} · ${d <= r.range ? 'in range' : 'out of range'}` +
    (shot ? ` · flies ${shot.T.toFixed(2)} s` : '');
}
function launch() {
  if (target.kind === 'none') return;
  const r = rig(selected), cy = ENEMY_CY[target.kind] ?? 1, dh = Math.hypot(target.dx, target.dz), ty = GROUND_Y + cy;
  const d3 = Math.hypot(dh, r.my - ty), t0 = performance.now();
  let T, arc = 0, to = ty;
  if (r.type === 'arrow') { T = d3 / r.speed + .05; arc = d3 * (r.big ? .03 : .07); }
  else if (r.type === 'cannon') { T = (.75 + dh * .06) * (r.mortar ? 1.25 : 1); arc = (1.6 + dh * .35) * (r.mortar ? 1.8 : 1); to = GROUND_Y + .2; }
  else T = d3 / 11; // shard: straight at 11 tiles/s
  if (r.cone) T = .2;
  shot = { r, t0, T, arc, to, dx: target.dx, dz: target.dz };
  target.hit = t0 + T * 1000;
  updateReadout();
}
// Screen position at flight fraction q: the game's ground lerp, height lift and the sprite-origin blend, in stage px.
function pathAt(q) {
  const { r, arc, to } = shot, T = tileOf(r), [fx0, fy0] = r.foot, lift = y => (y - 1) * LIFT * T;
  const y = r.my + (to - r.my) * q + arc * 4 * q * (1 - q);
  let x = fx0 + shot.dx * T * q, z = fy0 + shot.dz * T * q - lift(y);
  if (r.from) { x += (r.from[0] - fx0) * (1 - q); z += (r.from[1] + .3 * T - fy0 + lift(r.my)) * (1 - q); }
  return [x, z];
}
function drawFx() {
  const now = performance.now();
  fx.clearRect(0, 0, FX_W, size);
  if (!selected) return;
  const r = rig(selected), T = tileOf(r), [fx0, fy0] = r.foot;
  if ($('ring').checked) {
    fx.save(); fx.globalAlpha = .16; fx.fillStyle = RING[r.type]; fx.beginPath(); fx.arc(fx0, fy0, r.range * T, 0, 7); fx.fill();
    fx.globalAlpha = 1; fx.setLineDash([10 * r.u / 2, 8 * r.u / 2]); fx.strokeStyle = RING[r.type]; fx.lineWidth = 3 * r.u / 2; fx.stroke(); fx.restore();
  }
  const walk = ENEMY_WALKS[target.kind], image = enemyImages[target.kind];
  if (walk && image?.complete) {
    const f = Math.floor(now / (walk.frameTime * 1000)) % walk.frames, s = ENEMY_HEIGHT[target.kind] * TILE_ART * r.u / walk.contactHeight;
    const gx = fx0 + target.dx * T, gy = fy0 + target.dz * T, k = UNIT_SCALE * r.u;
    fx.save();
    fx.fillStyle = '#00000040'; fx.beginPath(); fx.ellipse(gx, gy + 2 * k, 14 * k, 5 * k, 0, 0, 7); fx.fill();
    if (now - target.hit >= 0 && now - target.hit < 160) fx.globalAlpha = Math.floor((now - target.hit) / 40) % 2 ? 1 : .35;
    fx.translate(gx, gy); fx.scale(-1, 1); // ponytail: sprites face right; the enemy walks toward the tower
    fx.drawImage(image, f % walk.columns * walk.width, Math.floor(f / walk.columns) * walk.height, walk.width, walk.height,
      -walk.width * s / 2, -walk.baseline * s, walk.width * s, walk.height * s);
    fx.restore();
  }
  if (!shot) return;
  const t = (now - shot.t0) / 1000, q = Math.min(1, t / shot.T), u = r.u;
  if (r.cone) { // Scattergun: an instant 70° cone, no projectile
    const [mx, my] = r.from; fx.save(); fx.globalAlpha = Math.max(0, 1 - t / .2) * .5; fx.fillStyle = '#ffd27a';
    fx.beginPath(); fx.moveTo(mx, my); fx.arc(mx, my, r.range * T, -.61, .61); fx.fill(); fx.restore();
    if (t > .2) shot = null;
    return;
  }
  if (t >= shot.T) {
    if (r.type === 'cannon' && t < shot.T + .35) { // the blast, r * S art units, as the game draws it
      const b = (t - shot.T) / .35, [bx, by] = [fx0 + shot.dx * T, fy0 + shot.dz * T];
      fx.save(); fx.globalAlpha = 1 - b; fx.fillStyle = '#ffc23a'; fx.strokeStyle = '#2c2416'; fx.lineWidth = 4 * u;
      fx.beginPath(); fx.arc(bx, by, r.splash * 40 * u * (.4 + b * .6), 0, 7); fx.fill(); fx.stroke();
      fx.fillStyle = '#fff6c8'; fx.beginPath(); fx.arc(bx, by, r.splash * 40 * u * .4 * (1 - b), 0, 7); fx.fill(); fx.restore();
    } else if (r.type !== 'cannon' || t > shot.T + .35) shot = null;
    return;
  }
  const [px, py] = pathAt(q), [nx, ny] = pathAt(Math.min(1, q + .02));
  fx.save(); fx.translate(px, py);
  if (r.type === 'arrow') {
    fx.rotate(Math.atan2(ny - py, nx - px)); fx.scale(u * (r.big ? 1.2 : 1), u * (r.big ? 1.2 : 1)); fx.lineCap = 'round';
    fx.beginPath(); fx.moveTo(-16, 0); fx.lineTo(-3, 0); fx.strokeStyle = '#2c2416'; fx.lineWidth = 3.4; fx.stroke();
    fx.strokeStyle = '#d1a471'; fx.lineWidth = 1.85; fx.stroke();
    fx.fillStyle = '#aeb2a0'; fx.strokeStyle = '#2c2416'; fx.lineWidth = 1.15; fx.beginPath(); fx.moveTo(0, 0); fx.lineTo(-6, -3); fx.lineTo(-6, 3); fx.closePath(); fx.fill(); fx.stroke();
  } else if (r.type === 'cannon') {
    fx.fillStyle = '#2e2e36'; fx.strokeStyle = '#2c2416'; fx.lineWidth = 3 * u; fx.beginPath(); fx.arc(0, 0, 7 * u, 0, 7); fx.fill(); fx.stroke();
  } else {
    fx.scale(u, u); fx.fillStyle = '#bfe8ff'; fx.strokeStyle = '#2c2416'; fx.lineWidth = 2.5; fx.beginPath();
    fx.moveTo(0, -8); fx.lineTo(6, 0); fx.lineTo(0, 8); fx.lineTo(-6, 0); fx.closePath(); fx.fill(); fx.stroke();
  }
  fx.restore();
}
(function loop() { drawFx(); requestAnimationFrame(loop); })();
function draw(index) {
  if (!art) return;
  if (index !== frame && index === RELEASE_FRAME[selected.family]) launch();
  frame = index;
  scrub.value = index;
  scrub.setAttribute('aria-valuetext', sequence[index][0]);
  $('pose').textContent = sequence[index][0];
  [...$('frames').children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  paint(stage, index, toggles);
  small.clearRect(0, 0, 86, 86);
  small.drawImage(stage.canvas, 0, 0, 86, 86);
}
function pause() {
  cancelAnimationFrame(pending);
  pending = 0; last = null; play.textContent = 'Play';
}
function atFrame(index) {
  pause();
  elapsed = sequence.slice(0, index).reduce((t, f) => t + f[1], 0);
  draw(index);
}
function tick(now) {
  if (last !== null) elapsed += Math.min(now - last, 100) * Number($('speed').value);
  last = now;
  const total = sequence.reduce((t, f) => t + f[1], 0);
  if (elapsed >= total) {
    elapsed %= total;
    if (once || !$('loop').checked) { atFrame(0); return; }
  }
  let i = 0, left = elapsed;
  while (left >= sequence[i][1]) left -= sequence[i++][1];
  if (i !== frame) draw(i);
  pending = requestAnimationFrame(tick);
}
function start(single) {
  if (single) atFrame(0);
  once = single; last = null; play.textContent = 'Pause';
  pending = requestAnimationFrame(tick);
}
async function select(tower) {
  pause();
  selected = tower; art = null; elapsed = 0; shot = null; updateReadout();
  play.disabled = fire.disabled = scrub.disabled = true;
  $('error').hidden = true;
  $('frames').replaceChildren();
  $('links').replaceChildren(); $('shown').replaceChildren();
  const mage = tower.spireLevel !== undefined;
  $('name').textContent = mage ? `${tower.name} · ${tower.suffix}` : tower.name;
  $('pose').textContent = 'Loading';
  stage.clearRect(0, 0, size, size); small.clearRect(0, 0, 86, 86);
  document.querySelectorAll('[data-id]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === tower.id)));
  const cannon = tower.cannonRow !== undefined;
  $('robe-picker').hidden = !mage;
  toggles.weapon.closest('label').hidden = !cannon;
  fire.textContent = mage ? 'Cast once' : 'Fire once';
  $('frames-title').textContent = mage ? 'Cast frames' : 'Firing frames';
  layerLabels.base.textContent = cannon ? 'Mount body' : 'Tower base';
  layerLabels.rail.textContent = mage ? 'Carved rim' : cannon ? 'Front mount layer' : 'Front railing';
  try {
    const loaded = await (mage ? spireArt[tower.spireLevel] : cannon ? cannonArt[tower.cannonRow] : archerArt);
    if (selected !== tower) return;
    art = loaded;
    sequence = TOWER_FRAMES[tower.family].map(([label, ms]) => [label, ms * (tower.tempo ?? 1)]);
    sequence.forEach(([label], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 72;
      canvas.setAttribute('aria-hidden','true');
      const mini = canvas.getContext('2d'); mini.scale(72 / size, 72 / size);
      paint(mini, index, allLayers);
      button.append(canvas, label);
      button.addEventListener('click', () => atFrame(index));
      $('frames').append(button);
    });
    const downloads = [];
    if (mage) {
      downloads.push([loaded.url, `Empty Frost Spire · ${tower.suffix}`], [mageSheet, 'Crew sheet · both robes']);
      if (tower.spireLevel === 0) downloads.push([mageGif, 'Level 1 cast GIF · both robes']);
    } else {
      const render = cannon ? paintCannon : paintArcher;
      addExport(tower, loaded, render, 'Transparent sprite', 1);
      addExport(tower, loaded, render, 'Composited frame sheet', 6);
      downloads.push(cannon ? [cannonCrewUrl, 'In-game gunner atlas'] : [archerCrewUrl, 'In-game crew atlas']);
      downloads.push(cannon ? [loaded.url, 'In-game cannon layers'] : [archerTowersUrl, 'In-game tower layers']);
    }
    for (const [url, label] of downloads) {
      const link = document.createElement('button');
      link.type = 'button'; link.textContent = label;
      link.addEventListener('click', () => show(url, label));
      $('links').append(link);
    }
    const prompts = document.createElement('button');
    prompts.type = 'button'; prompts.textContent = 'Art prompts and layer layout';
    prompts.addEventListener('click', () => showText('Art prompts and layer layout', 'prompts.md'));
    $('links').append(prompts);
    play.disabled = fire.disabled = scrub.disabled = false;
    draw(0);
  } catch {
    if (selected === tower) { $('error').hidden = false; $('pose').textContent = 'Unavailable'; }
  }
}

for (const family of Object.keys(TOWER_FRAMES)) {
  const section = document.createElement('section'); section.className = 'family';
  const heading = document.createElement('h2'); heading.textContent = family === 'Archer' ? 'Archer Tower' : family;
  const row = document.createElement('div'); row.className = 'forms';
  TOWER_ART.filter(tower => tower.family === family).forEach(tower => {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.id = tower.id;
    button.setAttribute('aria-label', tower.name + ' · ' + tower.suffix);
    const thumb = document.createElement('canvas');
    thumb.width = thumb.height = 54;
    thumb.setAttribute('aria-hidden', 'true');
    const context = thumb.getContext('2d');
    context.scale(54 / size, 54 / size);
    if (tower.spireLevel !== undefined) {
      spireArt[tower.spireLevel].then(({ base }) => {
        context.drawImage(base, spireX, spireY, spireSize, spireSize);
      }).catch(() => {});
    } else {
      const cannon = tower.cannonRow !== undefined;
      const render = cannon ? paintCannon : paintArcher;
      const images = cannon ? cannonArt[tower.cannonRow] : archerArt;
      images.then(loaded => render(context, tower, loaded, 0, allLayers)).catch(() => {});
    }
    button.append(thumb);
    button.append(tower.suffix === 'Specialisation' ? tower.name : tower.suffix);
    button.addEventListener('click', () => select(tower));
    row.append(button);
  });
  section.append(heading, row); $('gallery').append(section);
}
const place = (dx, dz) => {
  const r = rig(selected), max = (FX_W - 60 - r.foot[0]) / tileOf(r);
  target.dx = Math.max(.5, Math.min(max, dx)); target.dz = dz; updateReadout();
};
$('enemy').addEventListener('change', e => { target.kind = e.target.value; });
$('fx').addEventListener('click', e => {
  const b = e.target.getBoundingClientRect(), r = rig(selected), T = tileOf(r);
  place(((e.clientX - b.left) * FX_W / b.width - r.foot[0]) / T, ((e.clientY - b.top) * size / b.height - r.foot[1]) / T);
});
document.querySelectorAll('[data-near]').forEach(b => b.addEventListener('click', () => place(rig(selected).range * Number(b.dataset.near), .4)));
play.addEventListener('click', () => pending ? pause() : start(false));
fire.addEventListener('click', () => start(true));
scrub.addEventListener('input', () => atFrame(Number(scrub.value)));
robe.addEventListener('change', () => {
  if (!art || selected.spireLevel === undefined) return;
  $('frames').querySelectorAll('canvas').forEach((canvas, index) => paint(canvas.getContext('2d'), index, allLayers));
  draw(frame);
});
Object.values(toggles).forEach(box => box.addEventListener('change', () => draw(frame)));
let initialId = location.hash.slice(1);
if (initialId === 'ice-mage-blue' || initialId === 'ice-mage-silver') {
  if (initialId === 'ice-mage-silver') robe.value = '1';
  initialId = 'frost-1';
}
select(TOWER_ART.find(tower => tower.id === initialId) ?? TOWER_ART[0]);

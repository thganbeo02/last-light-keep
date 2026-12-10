import { ED } from '../src/content/enemies.ts';
import { HEROES, HERO_SPEED } from '../src/content/heroes.ts';
import { ALDRIC_RUN } from '../src/aldric-battle.ts';
import { ENEMY_WALKS } from '../src/enemy-walks.js';
import { ENEMY_HEIGHT, HERO_HEIGHT, METRES_PER_TILE } from '../src/battle-unit-scale.js';
import aldricRunUrl from './art/aldric-v2/run.png';
import aldricIdleUrl from './art/aldric-v2/idle.png';

// Aldric V2. `anchorX` is the feet centre in a cell; heights are scaled from his shield so every sheet matches.
const ALDRIC_V2_RUN = { width: 512, height: 470, baseline: 444, contactHeight: 395, columns: 4, frames: 8, anchorX: 312 };
const ALDRIC_V2_IDLE = { url: aldricIdleUrl, art: { width: 1254, height: 1254, baseline: 1179, contactHeight: 1105, columns: 6, anchorX: 625.5 } };

const portraits = import.meta.glob('../src/art/almanac/{e_,u_}*.webp', {
  eager: true, import: 'default', query: '?url',
});
const enemies = Object.entries(ED).map(([id, def]) => {
  const art = ENEMY_WALKS[id];
  return {
    id, name: def.title, speed: def.speed, flying: def.air,
    url: art?.url ?? portraits[`../src/art/almanac/e_${id}.webp`],
    art, tiles: ENEMY_HEIGHT[id],
    cycle: art ? art.frameTime * art.frames : null,
  };
});
const heroes = Object.entries(HEROES).map(([id, def]) => {
  const art = id === 'aldric' ? ALDRIC_V2_RUN : null;
  return {
    id, name: def.name, speed: HERO_SPEED, art, still: id === 'aldric' ? ALDRIC_V2_IDLE : null,
    url: art ? aldricRunUrl : portraits[`../src/art/almanac/u_${id}.webp`],
    tiles: HERO_HEIGHT,
    cycle: art ? ALDRIC_RUN.frames * ALDRIC_RUN.tilesPerFrame / HERO_SPEED : null,
  };
});
const roster = [...enemies, ...heroes];
const byId = new Map(roster.map(unit => [unit.id, unit]));
const $ = selector => document.querySelector(selector);
const play = $('#play');
const playback = $('#playback');
const direction = $('#direction');
const images = new Map();
const trackLength = 8;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches; // reduced motion: start paused

function imageFor(url) {
  if (!images.has(url)) {
    const image = new Image();
    image.src = url;
    images.set(url, image);
  }
  return images.get(url);
}

function setPlaying(value) {
  playing = value;
  play.textContent = value ? 'Pause' : 'Play';
}

function layout(canvas) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const tile = Math.min((width - 28) / 10, height * .30);
  return { width, height, tile, left: (width - 8 * tile) / 2, ground: height - 34 };
}

function wrap(value, length) {
  return ((value % length) + length) % length;
}

function prepareCanvas(canvas, ctx, width, height) {
  const dpr = Math.min(window.devicePixelRatio, 2);
  const pixelsWide = Math.round(width * dpr), pixelsHigh = Math.round(height * dpr);
  if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawUnit(ctx, unit, tile, x, y, frame, side, row) {
  const image = imageFor(unit.url);
  if (!image.naturalWidth) return;
  const art = unit.art;
  ctx.save();
  ctx.translate(x, y);
  if (art) {
    ctx.scale(side, 1);
    ctx.imageSmoothingQuality = 'high';
    const scale = unit.tiles * tile / art.contactHeight;
    const sourceRow = row ?? art.row ?? Math.floor(frame / art.columns);
    ctx.drawImage(image, (frame % art.columns) * art.width, sourceRow * art.height,
      art.width, art.height, -(art.anchorX ?? art.width / 2) * scale, -art.baseline * scale,
      art.width * scale, art.height * scale);
  } else {
    const h = unit.tiles * tile;
    const w = h * image.naturalWidth / image.naturalHeight;
    ctx.drawImage(image, -w / 2, -h, w, h);
  }
  ctx.restore();
}

function drawTrack(lane) {
  const { canvas, context: ctx, unit, speed, cycle, time } = lane;
  const { width, height, tile, left, ground } = layout(canvas);
  prepareCanvas(canvas, ctx, width, height);
  ctx.fillStyle = '#22342a';
  ctx.fillRect(0, 0, width, ground);
  ctx.fillStyle = '#344032';
  ctx.fillRect(0, ground, width, height - ground);
  ctx.font = '11px system-ui';
  ctx.textAlign = 'center';
  for (let n = 0; n <= trackLength; n++) {
    const x = left + n * tile;
    ctx.fillStyle = '#405749';
    ctx.fillRect(x, 12, 1, height - 17);
    ctx.fillStyle = '#b9c7ba';
    ctx.fillText(String(n), x, height - 12);
  }
  ctx.fillStyle = '#7c8b72';
  ctx.fillRect(0, ground, width, 1);

  const side = Number(direction.value);
  const travelled = time * speed;
  const along = wrap(travelled + .5, trackLength);
  const x = left + (side > 0 ? along : trackLength - along) * tile;
  const marker = left + lane.pin * tile;
  ctx.save();
  ctx.strokeStyle = '#f2ce85';
  ctx.setLineDash([4, 5]);
  ctx.beginPath(); ctx.moveTo(marker, 8); ctx.lineTo(marker, ground + 9); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#f2ce85';
  ctx.fillRect(marker - 5, ground - 1, 11, 3);

  const art = unit.art;
  const frame = art ? Math.floor((time / cycle + 1e-9) * art.frames) % art.frames : 0;
  const y = ground - (unit.flying ? tile * .65 : 0);
  ctx.fillStyle = '#0b140db0';
  ctx.beginPath(); ctx.ellipse(x, ground + 2, tile * .23, 3, 0, 0, Math.PI * 2); ctx.fill();
  drawUnit(ctx, unit, tile, x, y, frame, side);
  if (frame !== lane.lastFrame) {
    lane.lastFrame = frame;
    lane.frameButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === frame)));
  }
}

function updateMetrics(lane) {
  lane.metrics.textContent = lane.unit.art
    ? `${lane.unit.art.frames} frames · ${(lane.speed * lane.cycle).toFixed(2)} tiles per cycle · ${lane.unit.tiles.toFixed(2)} tiles tall`
    : `Static art · ${lane.unit.tiles.toFixed(2)} tiles tall`;
}

function seekFrame(lane, delta, target) {
  setPlaying(false);
  const cycleIndex = Math.floor(lane.time / lane.cycle);
  const current = Math.floor((lane.time / lane.cycle + 1e-9) * lane.unit.art.frames);
  const frame = target === undefined ? current + delta : cycleIndex * lane.unit.art.frames + target;
  lane.time = Math.max(0, frame) * lane.cycle / lane.unit.art.frames;
}

function applyUnit(lane, unit, trialCycle = unit.cycle) {
  lane.unit = unit;
  lane.speed = unit.speed;
  lane.cycle = trialCycle;
  lane.time = 0;
  lane.lastFrame = -1;
  lane.speedInput.value = Number(unit.speed.toFixed(2));
  lane.cycleInput.value = unit.art ? Number(trialCycle.toFixed(2)) : '';
  lane.cycleInput.disabled = !unit.art;
  lane.prev.disabled = lane.next.disabled = !unit.art;
  lane.frameButtons = Array.from({ length: unit.art?.frames ?? 0 }, (_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = i + 1;
    button.setAttribute('aria-label', `Go to frame ${i + 1}`);
    button.addEventListener('click', () => seekFrame(lane, 0, i));
    return button;
  });
  lane.frames.replaceChildren(...lane.frameButtons);
  imageFor(unit.url);
  updateMetrics(lane);
}

function makeLane(label, trialCycle) {
  const section = $('#lane-template').content.firstElementChild.cloneNode(true);
  const find = selector => section.querySelector(selector);
  const select = find('.unit');
  for (const [name, units] of [['Enemies', enemies], ['Heroes', heroes]]) {
    const group = document.createElement('optgroup');
    group.label = name;
    for (const unit of units) group.append(new Option(unit.name, unit.id));
    select.append(group);
  }
  select.value = 'soldier';
  find('.lane-title').textContent = label;
  const canvas = find('canvas');
  canvas.setAttribute('aria-label', `${label} movement track`);
  const lane = {
    canvas, context: canvas.getContext('2d'), pin: 3, speedInput: find('.speed'), cycleInput: find('.cycle'),
    prev: find('.prev'), next: find('.next'), frames: find('.frames'), metrics: find('.metrics'),
  };
  select.addEventListener('change', () => applyUnit(lane, byId.get(select.value)));
  find('.defaults').addEventListener('click', () => applyUnit(lane, lane.unit));
  for (const [key, input] of [['speed', lane.speedInput], ['cycle', lane.cycleInput]]) {
    input.addEventListener('input', () => {
      if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
        lane[key] = input.valueAsNumber;
        updateMetrics(lane);
      }
    });
    input.addEventListener('blur', () => { input.value = Number(lane[key].toFixed(2)); });
  }
  lane.prev.addEventListener('click', () => seekFrame(lane, -1));
  lane.next.addEventListener('click', () => seekFrame(lane, 1));
  canvas.addEventListener('click', event => {
    const { left, tile } = layout(canvas);
    lane.pin = Math.min(trackLength, Math.max(0, (event.offsetX - left) / tile));
  });
  $('#lanes').append(section);
  applyUnit(lane, byId.get('soldier'), trialCycle);
  return lane;
}

const lanes = [makeLane('A', undefined), makeLane('B', .80)];

function makeHeightLineup() {
  const lineup = $('.lineup');
  const list = $('.height-units');
  const tile = parseFloat(getComputedStyle(lineup).getPropertyValue('--tile'));
  for (const unit of [...roster].sort((a, b) => a.tiles - b.tiles)) {
    const item = document.createElement('li');
    const canvas = document.createElement('canvas');
    const name = document.createElement('span');
    const height = document.createElement('span');
    canvas.setAttribute('aria-hidden', 'true');
    name.className = 'height-label';
    name.textContent = unit.name;
    height.className = 'height-value';
    height.textContent = `${unit.tiles.toFixed(2)} tiles · ${(unit.tiles * METRES_PER_TILE).toFixed(2)} m`;
    item.append(canvas, name, height);
    list.append(item);
    const ctx = canvas.getContext('2d');
    const draw = () => {
      const width = canvas.clientWidth, ground = canvas.clientHeight - 1;
      prepareCanvas(canvas, ctx, width, ground + 1);
      ctx.clearRect(0, 0, width, ground + 1);
      drawUnit(ctx, { ...unit, ...unit.still }, tile, width / 2, ground, 0, 1, 0); // a standing pose where there is one
    };
    const image = imageFor((unit.still ?? unit).url);
    if (image.complete) draw();
    else image.addEventListener('load', draw, { once: true });
    window.addEventListener('resize', draw);
  }
  const previous = $('#height-prev');
  const next = $('#height-next');
  const updateButtons = () => {
    previous.disabled = lineup.scrollLeft <= 1;
    next.disabled = lineup.scrollLeft + lineup.clientWidth >= lineup.scrollWidth - 1;
  };
  previous.addEventListener('click', () => lineup.scrollBy({ left: -3 * tile * 3 }));
  next.addEventListener('click', () => lineup.scrollBy({ left: 3 * tile * 3 }));
  lineup.addEventListener('scroll', updateButtons);
  window.addEventListener('resize', updateButtons);
  updateButtons();
}

makeHeightLineup();
setPlaying(playing);
play.addEventListener('click', () => setPlaying(!playing));
$('#restart').addEventListener('click', () => lanes.forEach(lane => { lane.time = 0; }));
let previous;
function tick(now) {
  const dt = Math.min((now - (previous ?? now)) / 1000, .05);
  previous = now;
  for (const lane of lanes) {
    if (playing) lane.time += dt * Number(playback.value);
    drawTrack(lane);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

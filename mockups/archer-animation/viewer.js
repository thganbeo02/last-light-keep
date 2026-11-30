// Coordinates share a 520 px canvas. The archer sheet's hood is registered to the same point in every cell.
const poses = [
  { name: 'Ready',   ms: 210, grip: [265, 213], angle: -.69 },
  { name: 'Raise',   ms: 100, grip: [290, 174], angle: -.39 },
  { name: 'Draw',    ms: 125, grip: [299, 177], angle: -.035, nock: [230, 180] },
  { name: 'Aim',     ms: 140, grip: [301, 180], angle: -.03,  nock: [229, 182] },
  { name: 'Release', ms: 90,  grip: [300, 181], angle: -.05 },
  { name: 'Recover', ms: 185, grip: [265, 209], angle: -.65 },
];
let duration = 0;
for (const pose of poses) { pose.start = duration; duration += pose.ms; }
const release = poses[4].start;
const levels = [
  {
    files: ['tower.webp', 'front-rail.webp'],
    crew: [{ x: 247, y: 122, scale: 1, delay: 0 }],
  },
  {
    files: ['tower-2.webp', 'front-rail-2.webp'],
    crew: [
      { x: 211, y: 103, scale: .8, delay: 410, readyArrow: true },
      { x: 292, y: 101, scale: .82, delay: 0 },
    ],
  },
  {
    files: ['tower-3.webp', 'front-rail-3.webp'],
    crew: [
      { x: 177, y: 145, scale: .72, delay: 170 },
      { x: 247, y: 137, scale: .75, delay: 95 },
      { x: 321, y: 145, scale: .74, delay: 0 },
    ],
  },
];
const ink = '#2c2416';
const size = 520;
const frameWidth = 190, frameHeight = 148, archerX = 165, archerY = 99;
const $ = id => document.getElementById(id);
const stage = $('stage').getContext('2d');
const small = $('small').getContext('2d');
const scrub = $('scrub');
const play = $('play');
const shot = $('shot');
const speed = $('speed');
const loop = $('loop');
const tierButtons = [...document.querySelectorAll('[data-level]')];
const layers = Object.fromEntries([...document.querySelectorAll('[data-layer]')].map(input => [input.dataset.layer, input]));
const art = {};
let tier = 0, elapsed = poses[2].start, active = 2, request = 0, last = null, single = false;

function poseAt(time) {
  return time >= duration ? 0 : poses.findLastIndex(pose => time >= pose.start);
}

function line(ctx, points, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  points.slice(1).forEach(point => ctx.lineTo(...point));
  ctx.stroke();
}

function paintArrow(ctx, x, y, angle, length) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  line(ctx, [[0, 0], [length, 0]], ink, 4.6);
  line(ctx, [[0, 0], [length - 4, 0]], '#dba465', 2);
  ctx.fillStyle = '#dfd6bb';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(length + 5, 0);
  ctx.lineTo(length - 5, -4.3);
  ctx.lineTo(length - 4, 4.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  line(ctx, [[1, 0], [6, -4], [14, -4]], '#d8bd7f', 2);
  ctx.restore();
}

function paintBow(ctx, pose, index, time, flight = true) {
  const [x, y] = pose.grip;
  const { angle, nock } = pose;
  const c = Math.cos(angle), s = Math.sin(angle);
  const tip = -17;
  const flex = index === 3 ? -5 : index === 2 ? -3 : index === 4 ? 3 : 0;
  const loaded = index >= 1 && index <= 3;
  const dx = nock ? nock[0] - x : 0, dy = nock ? nock[1] - y : 0;
  const stringX = nock ? dx * c + dy * s : tip + (index === 4 ? 4 : 0);
  const stringY = nock ? dy * c - dx * s : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineCap = ctx.lineJoin = 'round';
  line(ctx, [[tip + flex, -35], [stringX, stringY], [tip + flex, 35]], ink, 4);
  line(ctx, [[tip + flex, -35], [stringX, stringY], [tip + flex, 35]], '#e6d4a3', 1.8);

  if (loaded) paintArrow(ctx, stringX, stringY, 0, 21 - stringX);
  ctx.beginPath();
  ctx.moveTo(tip + flex, -35);
  ctx.bezierCurveTo(2, -29, 9, -11, 2, 0);
  ctx.bezierCurveTo(9, 11, 2, 29, tip + flex, 35);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = '#d7a452';
  ctx.lineWidth = 5;
  ctx.stroke();
  line(ctx, [[3, -6], [1, 1], [3, 6]], '#714727', 5.3);
  ctx.restore();

  if (flight && time >= release) {
    const aim = poses[3];
    const distance = (time - release) * 1.72;
    paintArrow(ctx, aim.nock[0] + Math.cos(aim.angle) * distance, aim.nock[1] + Math.sin(aim.angle) * distance, aim.angle, 90);
  }
}

function paintArcher(ctx, index) {
  const sx = (index % 3) * frameWidth, sy = Math.floor(index / 3) * frameHeight;
  ctx.drawImage(art.archer, sx, sy, frameWidth, frameHeight, archerX, archerY, frameWidth, frameHeight);
}

function paintCrew(ctx, crew, showArcher, showBow, flight = true) {
  for (const { x, y, scale, readyArrow, frame, time } of crew) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-247, -122);
    if (showArcher) paintArcher(ctx, frame);
    if (showBow) {
      paintBow(ctx, poses[frame], frame, time, flight);
      if (readyArrow && frame === 0) paintArrow(ctx, 236, 211, -.52, 43);
    }
    ctx.restore();
  }
}

function makeBowSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = frameWidth * 3;
  canvas.height = frameHeight * 2;
  const ctx = canvas.getContext('2d');
  poses.forEach((pose, index) => {
    const x = (index % 3) * frameWidth, y = Math.floor(index / 3) * frameHeight;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, frameWidth, frameHeight);
    ctx.clip();
    ctx.translate(x - archerX, y - archerY);
    paintBow(ctx, pose, index, pose.start);
    ctx.restore();
  });
  const link = $('bow-sheet');
  link.href = canvas.toDataURL('image/png');
  link.hidden = false;
}

function render() {
  if (!art.towers) return;
  const index = poseAt(elapsed);
  if (index !== active) {
    $('frames').children[active].setAttribute('aria-pressed', 'false');
    $('frames').children[index].setAttribute('aria-pressed', 'true');
    active = index;
  }
  const pose = poses[index];
  if (scrub.getAttribute('aria-valuetext') !== pose.name) {
    scrub.value = index;
    scrub.setAttribute('aria-valuetext', pose.name);
    $('pose-name').textContent = pose.name;
    $('frame-count').textContent = (index + 1) + ' / ' + poses.length;
  }

  const [tower, front] = art.towers[tier];
  const crew = levels[tier].crew.map(actor => {
    const time = Math.max(0, elapsed - actor.delay);
    return { ...actor, time, frame: poseAt(time) };
  });
  const status = $('crew-status');
  const label = crew.map(actor => poses[actor.frame].name).join(' · ');
  if (status.textContent !== label) status.textContent = label;
  stage.clearRect(0, 0, size, size);
  if (layers.tower.checked) stage.drawImage(tower, 0, 0);
  paintCrew(stage, crew, layers.archer.checked, layers.bow.checked);
  if (layers.front.checked) stage.drawImage(front, 0, 0);
  small.clearRect(0, 0, small.canvas.width, small.canvas.height);
  small.drawImage(stage.canvas, 0, 0, small.canvas.width, small.canvas.height);
}

function pause() {
  cancelAnimationFrame(request);
  request = 0;
  last = null;
  play.textContent = 'Play';
}
function seek(index) {
  pause();
  elapsed = poses[index].start;
  render();
}
function tick(now) {
  if (last !== null) elapsed += Math.min(100, now - last) * Number(speed.value);
  last = now;
  const cycle = duration + Math.max(...levels[tier].crew.map(actor => actor.delay));
  if (elapsed >= cycle) {
    elapsed = loop.checked && !single ? elapsed % cycle : 0;
    if (!loop.checked || single) { pause(); render(); return; }
  }
  render();
  request = requestAnimationFrame(tick);
}
function start(once) {
  pause();
  single = once;
  if (once) elapsed = 0;
  render();
  play.textContent = 'Pause';
  request = requestAnimationFrame(tick);
}
function selectTier(index) {
  tier = index;
  tierButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === tier)));
  $('crew-status').hidden = tier === 0;
  $('stage').setAttribute('aria-label', `Level ${tier + 1} Archer Tower firing preview`);
  [$('tower-file').href, $('front-file').href] = levels[tier].files;
  seek(tier === 0 ? 2 : 3);
}
play.addEventListener('click', () => request ? pause() : start(false));
shot.addEventListener('click', () => start(true));
scrub.addEventListener('input', () => seek(Number(scrub.value)));
Object.values(layers).forEach(input => input.addEventListener('change', render));
tierButtons.forEach((button, i) => button.addEventListener('click', () => selectTier(i)));

async function loadLayers() {
  async function loadImage(file) {
    const image = new Image();
    image.src = file;
    await image.decode();
    return image;
  }
  const [archer, ...towers] = await Promise.all([
    loadImage('archer-poses.webp'),
    ...levels.map(level => Promise.all(level.files.map(loadImage))),
  ]);
  art.archer = archer;
  if (art.archer.width !== 3 * frameWidth || art.archer.height !== 2 * frameHeight ||
      towers.flat().some(img => img.width !== size || img.height !== size)) {
    throw new Error('Unexpected layer dimensions');
  }
  poses.forEach((pose, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(index === active));
    const thumbnail = document.createElement('canvas');
    thumbnail.width = thumbnail.height = 64;
    thumbnail.setAttribute('aria-hidden', 'true');
    const ctx = thumbnail.getContext('2d');
    ctx.scale(.39, .39);
    ctx.translate(-177, -97);
    paintArcher(ctx, index);
    paintBow(ctx, pose, index, pose.start);
    button.append(thumbnail, pose.name);
    button.addEventListener('click', () => seek(index));
    $('frames').append(button);
  });
  makeBowSheet();
  art.towers = towers;
  tierButtons.forEach(button => { button.disabled = false; });
  play.disabled = shot.disabled = false;
  render();
}

loadLayers().catch(() => { $('error').hidden = false; });

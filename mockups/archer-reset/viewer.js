const $ = id => document.getElementById(id);
const stage = $('stage');
const ctx = stage.getContext('2d');
const poses = [
  ['Ready', 230], ['Raise', 115], ['Draw', 125],
  ['Aim', 140], ['Release', 95], ['Recover', 155],
];
const levels = [
  { crew: [[256, 363.44, .88, 0]], cutoff: 512 },
  { crew: [[244, 222, .43, 0]], cutoff: 283 },
  { crew: [[207, 196, -.36, 0], [299, 198, .36, 115]], cutoff: 265 },
  { crew: [[161, 184, -.34, 110], [249, 184, .33, 0], [329, 179, .34, 165]], cutoff: 237 },
  { crew: [[250, 165, .43, 0]], cutoff: 207, purple: true },
  { crew: [[192, 165, -.33, 0], [320, 165, .33, 0], [151, 196, -.35, 130], [361, 196, .35, 130]], cutoff: 276, purple: true },
];
const sheets = {
  green: ['green-archer-sheet.png', 'simple-bow-sheet.png', 'green-archer-firing-sheet.png'],
  purple: ['purple-archer-sheet.png', 'purple-bow-sheet.png', 'purple-archer-firing-sheet.png'],
};
const frameStarts = poses.map((_, i) => poses.slice(0, i).reduce((t, pose) => t + pose[1], 0));
const cycle = frameStarts.at(-1) + poses.at(-1)[1];
const towerButtons = [...document.querySelectorAll('[data-level]')];
const frameButtons = poses.map(([name], i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.setAttribute('aria-pressed', 'false');
  button.disabled = true;
  button.addEventListener('click', () => {
    pause();
    elapsed = frameStarts[i];
    paint(false);
  });
  $('frames').append(button);
  return button;
});

let level = 0;
let elapsed = 0;
let tick = 0;
let last = null;
let once = false;
let staggered = false;
let art;

function frameAt(time) {
  return time >= cycle ? 0 : frameStarts.findLastIndex(start => time >= start);
}

function frameImage(sheet, index) {
  ctx.drawImage(sheet, index % 3 * 512, Math.floor(index / 3) * 512, 512, 512, 0, 0, 512, 512);
}

function crewTransform([x, y, scale]) {
  ctx.translate(x, y);
  ctx.scale(scale, Math.abs(scale));
  ctx.translate(-256, -330);
}

function projectile(actor, time) {
  const age = time - frameStarts[4];
  if (age < 0 || age > 220) return;
  ctx.save();
  crewTransform(actor);
  const x = art.release[0] + 16 + age * 1.6;
  const y = art.release[1] + age * age * .0005;
  ctx.lineCap = 'round';
  for (const [width, color] of [[10, '#2c2416'], [5.5, '#d1a471']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 43, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#aeb2a0';
  ctx.strokeStyle = '#2c2416';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 34, y - 8);
  ctx.lineTo(x + 51, y);
  ctx.lineTo(x + 34, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function paint(stagger = staggered) {
  if (!art) return;
  staggered = stagger;
  const { crew, cutoff, purple } = levels[level];
  const [crewSheet, bowSheet] = purple ? art.purple : art.green;
  const parts = art.towers[level];
  const index = frameAt(elapsed);
  ctx.clearRect(0, 0, 512, 512);
  if (parts) ctx.drawImage(parts[0], 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 512, cutoff);
  ctx.clip();
  for (const actor of crew) {
    const time = Math.max(0, elapsed - (stagger ? actor[3] : 0));
    const frame = frameAt(time);
    ctx.save();
    crewTransform(actor);
    if ($('crew').checked) frameImage(crewSheet, frame);
    if ($('bow').checked) frameImage(bowSheet, frame);
    ctx.restore();
  }
  ctx.restore();
  if (parts) ctx.drawImage(parts[1], 0, 0);
  if ($('bow').checked && $('flight').checked) {
    for (const actor of crew) projectile(actor, elapsed - (stagger ? actor[3] : 0));
  }
  $('status').textContent = poses[index][0];
  frameButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
}

function pause() {
  cancelAnimationFrame(tick);
  tick = 0;
  last = null;
  $('play').textContent = 'Play';
}

function advance(now) {
  if (last !== null) elapsed += Math.min(now - last, 100);
  last = now;
  const end = cycle + Math.max(...levels[level].crew.map(actor => actor[3]));
  if (elapsed >= end) {
    elapsed %= end;
    if (once) { pause(); paint(false); return; }
  }
  paint(true);
  tick = requestAnimationFrame(advance);
}

function start(single) {
  pause();
  once = single;
  if (single) elapsed = 0;
  $('play').textContent = 'Pause';
  tick = requestAnimationFrame(advance);
}

towerButtons.forEach(button => button.addEventListener('click', () => {
  pause();
  level = Number(button.dataset.level);
  elapsed = 0;
  const [crewSheet, bowSheet, combined] = levels[level].purple ? sheets.purple : sheets.green;
  $('crew-sheet').href = crewSheet;
  $('bow-sheet').href = bowSheet;
  $('combined-sheet').href = combined;
  towerButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  paint(false);
}));
$('play').addEventListener('click', () => tick ? pause() : start(false));
$('shot').addEventListener('click', () => start(true));
for (const key of ['crew', 'bow', 'flight']) $(key).addEventListener('change', () => paint());

async function image(src) {
  const result = new Image();
  result.src = src;
  await result.decode();
  return result;
}

Promise.all([
  Promise.all(sheets.green.slice(0, 2).map(image)),
  Promise.all(sheets.purple.slice(0, 2).map(image)),
  ...[1, 2, 3].map(level => Promise.all(['base', 'rail'].map(part =>
    image('../tower-animation/assets/arrow-' + level + '-' + part + '.webp')))),
  ...['longbow', 'volley'].map(name => Promise.all(['base', 'rail'].map(part =>
    image(name + '-' + part + '.webp')))),
]).then(([green, purple, ...towers]) => {
  art = { green, purple, towers: [null, ...towers], release: [366, 268] };
  for (const button of [$('play'), $('shot'), ...frameButtons]) button.disabled = false;
  paint(false);
}).catch(() => { $('status').textContent = 'Artwork could not load.'; });

const $ = id => document.getElementById(id);
const stage = $('stage').getContext('2d');
const small = $('small').getContext('2d');
const toggles = Object.fromEntries([...document.querySelectorAll('[data-layer]')].map(box => [box.dataset.layer, box]));
const layerLabels = Object.fromEntries(['base', 'rail', 'weapon'].map(key => [key, toggles[key].nextElementSibling]));
const play = $('play'), fire = $('fire'), scrub = $('scrub');
const size = 512;
let selected, art, sequence, frame = 0, elapsed = 0, pending = 0, last = null, once = false;

function asset(id, part = '') {
  return `assets/${id}${part ? '-' + part : ''}.webp`;
}
function frameImage(ctx, sheet, index) {
  ctx.drawImage(sheet, index % 3 * size, (index / 3 | 0) * size, size, size, 0, 0, size, size);
}
function paint(ctx, index, layers) {
  ctx.clearRect(0, 0, size, size);
  if (layers.base.checked) ctx.drawImage(art.base, 0, 0);
  if (selected.slots) {
    for (const [x, y, facingScale] of selected.slots) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facingScale, Math.abs(facingScale));
      ctx.translate(-256, -256);
      if (layers.crew.checked) frameImage(ctx, art.crew, index);
      if (layers.weapon.checked) frameImage(ctx, art.weapon, index);
      ctx.restore();
    }
  } else {
    if (art.crew && layers.crew.checked) frameImage(ctx, art.crew, index);
    if (layers.weapon.checked) frameImage(ctx, art.weapon, index);
  }
  if (layers.rail.checked) ctx.drawImage(art.rail, 0, 0);
  if (layers.effects.checked) frameImage(ctx, art.effects, index);
}
function draw(index) {
  if (!art) return;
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
  selected = tower; art = null; elapsed = 0;
  play.disabled = fire.disabled = scrub.disabled = true;
  $('error').hidden = true;
  $('frames').replaceChildren();
  $('links').replaceChildren();
  $('name').textContent = tower.name;
  $('pose').textContent = 'Loading';
  stage.clearRect(0, 0, size, size); small.clearRect(0, 0, 86, 86);
  document.querySelectorAll('[data-id]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === tower.id)));
  const entries = ['base', 'rail', 'weapon', 'effects'];
  if (tower.crew !== false) entries.push('crew');
  $('crew-toggle').hidden = tower.crew === false;
  const baseLabel = tower.groundMount ? 'Mount body' : 'Tower base';
  const railLabel = tower.groundMount ? 'Front trunnion cheek' : 'Front railing';
  const weaponLabel = tower.groundMount ? 'Barrel frames' : 'Weapon frames';
  layerLabels.base.textContent = baseLabel;
  layerLabels.rail.textContent = railLabel;
  layerLabels.weapon.textContent = tower.groundMount ? 'Barrel poses' : 'Weapon poses';
  try {
    const loaded = await Promise.all(entries.map(async key => {
      const img = new Image();
      img.src = asset(tower.id, key);
      await img.decode();
      const animated = key !== 'base' && key !== 'rail';
      if (img.naturalWidth !== size * (animated ? 3 : 1) || img.naturalHeight !== size * (animated ? 2 : 1)) throw new Error('Invalid atlas dimensions');
      return [key, img];
    }));
    if (selected !== tower) return;
    art = Object.fromEntries(loaded);
    sequence = TOWER_FRAMES[tower.family].map(([label, ms]) => [
      tower.id === 'cannon-3' && label === 'Recoil' ? 'Second shot' : label,
      ms * (tower.tempo ?? 1),
    ]);
    sequence.forEach(([label], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 72;
      canvas.setAttribute('aria-hidden','true');
      const mini = canvas.getContext('2d'); mini.scale(72 / size, 72 / size);
      paint(mini, index, Object.fromEntries(entries.map(key => [key, {checked:true}])));
      button.append(canvas, label);
      button.addEventListener('click', () => atFrame(index));
      $('frames').append(button);
    });
    const downloads = [['', 'Transparent sprite'], ['base', baseLabel], ['rail', railLabel], ['weapon', weaponLabel], ['effects', 'Shot effects'], ['frames', 'Composited frame sheet']];
    if (tower.crew !== false) downloads.push(['crew', tower.slots ? 'Single archer frames' : 'Crew frames']);
    if (tower.family === 'Cannon') downloads.push(['gun', tower.groundMount ? 'Isolated barrel' : 'Isolated gun']);
    if (tower.groundMount) downloads.push(['mount', 'Full fixed mount']);
    for (const [part,label] of downloads) {
      const link = document.createElement('a');
      link.href = asset(tower.id, part); link.download = ''; link.textContent = label;
      $('links').append(link);
    }
    play.disabled = fire.disabled = scrub.disabled = false;
    draw(0);
  } catch {
    if (selected === tower) { $('error').hidden = false; $('pose').textContent = 'Unavailable'; }
  }
}

for (const family of ['Archer', 'Cannon']) {
  const section = document.createElement('section'); section.className = 'family';
  const heading = document.createElement('h2'); heading.textContent = family === 'Archer' ? 'Archer Tower' : family;
  const row = document.createElement('div'); row.className = 'forms';
  TOWER_ART.filter(tower => tower.family === family).forEach(tower => {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.id = tower.id;
    button.setAttribute('aria-label', tower.name + ' · ' + tower.suffix);
    const img = new Image(); img.src = asset(tower.id); img.alt = '';
    button.append(img, tower.suffix === 'Specialisation' ? tower.name : tower.suffix);
    button.addEventListener('click', () => select(tower));
    row.append(button);
  });
  section.append(heading, row); $('gallery').append(section);
}
play.addEventListener('click', () => pending ? pause() : start(false));
fire.addEventListener('click', () => start(true));
scrub.addEventListener('input', () => atFrame(Number(scrub.value)));
Object.values(toggles).forEach(box => box.addEventListener('change', () => draw(frame)));
select(TOWER_ART[0]);

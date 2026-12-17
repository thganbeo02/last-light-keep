import aldricUrl from '../src/art/battle/aldric-animation.webp';
import chibiSheetUrl from '../src/art/battle/aldric-v2-idle.webp';
import chibiRunSheetUrl from '../src/art/battle/aldric-v2-run.webp';
import chibiAttackSheetUrl from '../src/art/battle/aldric-v2-attack.webp';
import { ALDRIC_V2, ALDRIC_ART, ALDRIC_ATTACK, ALDRIC_HIT, ALDRIC_IDLE, ALDRIC_RUN, aldricPoseV2, aldricPose } from '../src/aldric-battle.ts';
import { HERO_SWING, HERO_SPEED } from '../src/content/heroes.ts';
import { ENEMY_WALKS } from '../src/enemy-walks.js';
import thornwolfUrl from './art/thornwolf/sprint.webp';
import thornwolfGif from './art/thornwolf/sprint.gif';
import briarPupUrl from './art/briar-pup/sprint.webp';
import briarPupGif from './art/briar-pup/sprint.gif';
import emergenceUrl from './art/briar-bud/emergence.webp';
import emergenceV2Url from './art/briar-bud/emergence-v2.webp';
import budUrl from './art/briar-bud/glow.webp';
import budGif from './art/briar-bud/glow.gif';
import { setupHatch } from './briar-hatch.js';
import laneUrl from '../src/art/battle/millbrook-lane.webp';
import crawlerUrl from './art/briar-crawler/slam.webp';
import crawlerGif from './art/briar-crawler/slam.gif';
import pounceUrl from './art/thornwolf/pounce.webp';
import pounceGif from './art/thornwolf/pounce.gif';
import briarQueenUrl from './art/briar-queen/awakening.webp';
import briarQueenV2Url from './art/briar-queen/awakening-v2.webp';

const milliseconds = seconds => Math.round(seconds * 1000);
const frameStarts = (frames, frameTime) => Array.from({ length: frames }, (_, frame) => milliseconds(frame * frameTime));
const runFrameTime = ALDRIC_RUN.tilesPerFrame / HERO_SPEED;

function loop(label, id, frames, frameTime, row = 0) {
  return { label, id, row, starts: frameStarts(frames, frameTime), duration: milliseconds(frames * frameTime), loop: true };
}

const aldricClips = [
  {
    ...loop('Idle · Legacy', 'idle', ALDRIC_IDLE.frames, ALDRIC_IDLE.frameTime),
    targetId: 'aldric-idle-game',
    note: `Frame ${ALDRIC_IDLE.braceFrame + 1} is also the held combat-ready pose.`,
  },
  {
    ...loop('Run · Legacy', 'run', ALDRIC_RUN.frames, runFrameTime, ALDRIC_RUN.row),
    targetId: 'aldric-run-game',
    note: `At normal hero speed. In battle, each frame advances after ${ALDRIC_RUN.tilesPerFrame} tiles of movement.`,
  },
  {
    label: 'Attack · Legacy', id: 'attack', row: 2, targetId: 'aldric-attack-game', starts: ALDRIC_ATTACK.starts.map(milliseconds),
    duration: milliseconds(HERO_SWING.duration), // The melee swing ends at .36 s in the battle engine.
    note: 'The sword connects at 150 ms, on frame 4.',
  },
  {
    label: 'Hit Reaction · Legacy', id: 'hit', row: 3, targetId: 'aldric-hit-game', starts: ALDRIC_HIT.starts.map(milliseconds),
    duration: milliseconds(ALDRIC_HIT.duration),
    note: 'Playback applies the in-game recoil and flash. The flash overlay is a separate cel.',
  },
];

const chibiIdle = {
  ...loop('Idle · Current game', 'chibi-idle', ALDRIC_V2.idle.frames, ALDRIC_V2.idle.frameTime),
  targetId: 'aldric-idle-chibi',
};

const chibiRun = {
  ...loop('Run · Current game', 'chibi-run', ALDRIC_V2.run.frames, runFrameTime),
  targetId: 'aldric-run-chibi',
};

const chibiAttack = {
  label: 'Attack · Current game',
  id: 'chibi-attack',
  row: 0,
  starts: ALDRIC_V2.attack.starts.map(milliseconds),
  duration: milliseconds(HERO_SWING.duration),
  targetId: 'aldric-attack-chibi',
  note: `Frame 5 lands at ${milliseconds(HERO_SWING.contact)} ms.`,
};

// No hit cels: the ready pose gets the game's recoil, and its white flash is made from the cel itself.
const chibiHit = {
  label: 'Hit Reaction · Current game (code)',
  id: 'chibi-hit',
  row: 0,
  starts: [0],
  duration: milliseconds(ALDRIC_HIT.duration),
  targetId: 'aldric-hit-chibi',
  codeFlash: true,
  note: 'Drawn in code from the ready cel, so it needs no extra art: a short recoil and a white flash that fades in 76 ms.',
};

for (const picker of document.querySelectorAll('.sprite-version-picker')) {
  const buttons = picker.querySelectorAll('button[aria-controls]');
  function selectVersion(selected) {
    for (const button of buttons) {
      const active = button === selected;
      button.setAttribute('aria-pressed', String(active));
      for (const id of button.getAttribute('aria-controls').split(' ')) {
        const panel = document.getElementById(id);
        if (!active && !panel.hidden) panel.dispatchEvent(new Event('pause-sprite'));
        panel.hidden = !active;
      }
    }
  }
  for (const button of buttons) {
    button.addEventListener('click', () => selectVersion(button));
  }
  // Older bookmarks can point directly to an image or clip in the hidden version.
  function revealTarget() {
    const target = document.querySelector(':target');
    if (!target) return;
    for (const button of buttons) {
      if (button.getAttribute('aria-controls').split(' ').some(id => document.getElementById(id).contains(target))) {
        selectVersion(button);
        target.scrollIntoView();
      }
    }
  }
  window.addEventListener('hashchange', revealTarget);
  window.addEventListener('load', revealTarget);
}

const flash = document.createElement('canvas'); // scratch canvas for code-made white flashes

async function loadUnit(id, name, art, clips) {
  const unit = document.getElementById(`${id}-sprites`);
  if (!unit) return; // this page doesn't show that unit
  const defaultContainer = unit.querySelector('.sprite-clips');
  const target = clip => clip.targetId ? document.getElementById(clip.targetId) : defaultContainer;
  const atlas = new Image();
  atlas.src = art.url;
  try {
    await atlas.decode();
  } catch {
    for (const container of new Set(clips.map(target))) container.textContent = `Could not load the ${name} sprite sheet.`;
    return;
  }
  for (const clip of clips) addClip(target(clip), id, name, atlas, art, clip);
}

function addClip(container, unitId, name, atlas, art, clip) {
  const { width, height, columns, baseline, rowOffsets } = art;
  const { label, id, row, starts, duration } = clip;
  const stageHeight = Math.min(height, 300);
  const stageWidth = Math.round(width * stageHeight / height);
  const thumbHeight = Math.min(height, 150);
  const thumbWidth = Math.round(width * thumbHeight / height);
  const clipId = `${unitId}-${id}`;
  const card = document.createElement('article');
  card.id = clipId;
  card.className = 'card sprite-clip';
  card.tabIndex = 0;
  card.addEventListener('click', event => {
    if (!event.target.closest('button, a')) card.focus({ preventScroll: true });
  });
  card.setAttribute('aria-labelledby', `${clipId}-label`);
  card.innerHTML = `
    <div class="sprite-preview">
      <div class="sprite-stage"><canvas width="${stageWidth + 8}" height="${stageHeight}" role="img" aria-label="${name} ${label} preview"></canvas></div>
      <div class="sprite-controls" role="group" aria-label="${label} playback">
        <button type="button" data-play>Play</button>
        <button type="button" data-prev aria-label="Previous ${label} frame">‹</button>
        <button type="button" data-next aria-label="Next ${label} frame">›</button>
      </div>
      <p class="sprite-status"></p>
    </div>
    <div class="sprite-sheet">
      <div>
        <h4 id="${clipId}-label">${label}</h4>
        <p>${starts.length} frame${starts.length === 1 ? "" : "s"} · ${width} × ${height} px per frame · ${duration} ms ${clip.loop ? 'loop' : 'one-shot'}${baseline === undefined ? '' : ` · baseline y = ${baseline} px`}</p>
      </div>
      <div class="sprite-frames" role="group" aria-label="${label} sprite sheet"></div>
      <div class="sprite-export">
        ${clip.sheetUrl ? `<a href="${clip.sheetUrl}" download>Download sheet PNG</a>` : '<button type="button" data-sheet>Download sheet PNG</button>'}
        ${clip.gifUrl ? `<a href="${clip.gifUrl}" download>Download loop GIF</a>` : ''}
        ${id === 'hit' ? '<button type="button" data-flash>Download flash overlay</button>' : ''}
      </div>
      ${clip.note ? `<p>${clip.note}</p>` : ''}
    </div>`;
  container.append(card);

  const stage = card.querySelector('.sprite-stage canvas');
  const preview = stage.getContext('2d');
  const status = card.querySelector('.sprite-status');
  const play = card.querySelector('[data-play]');
  const sheet = card.querySelector('.sprite-frames');
  sheet.style.setProperty('--sheet-columns', Math.min(columns, starts.length));

  function drawCel(context, frame, sourceRow, x = 0, drawWidth = width, drawHeight = height) {
    const atlasRow = sourceRow + Math.floor(frame / columns);
    context.drawImage(atlas, (frame % columns) * width, rowOffsets?.[atlasRow] ?? atlasRow * height,
      width, height, x, 0, drawWidth, drawHeight);
  }

  function saveSheet(filename, frames, sourceRow) {
    const canvas = document.createElement('canvas');
    canvas.width = frames * width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    for (let i = 0; i < frames; i++) drawCel(context, i, sourceRow, i * width);
    canvas.toBlob(blob => {
      if (!blob) {
        status.textContent = 'Could not export the PNG.';
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  }

  const buttons = starts.map((start, index) => {
    const hold = (starts[index + 1] ?? duration) - start;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sprite-frame';
    button.setAttribute('aria-label', `Frame ${index + 1}, ${hold} milliseconds`);
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `<canvas width="${thumbWidth}" height="${thumbHeight}" aria-hidden="true"></canvas><span>${index + 1} · ${hold} ms</span>`;
    drawCel(button.firstElementChild.getContext('2d'), index, row, 0, thumbWidth, thumbHeight);
    button.addEventListener('click', () => selectFrame(index));
    sheet.append(button);
    return button;
  });

  let frame = -1;
  let elapsed = 0;
  let request = 0;
  function render(time) {
    const reacts = id === 'hit' || clip.codeFlash;
    const nextFrame = starts.findLastIndex(start => start <= time);
    if (nextFrame === frame && !reacts) return;
    if (nextFrame !== frame) {
      buttons[frame]?.setAttribute('aria-pressed', 'false');
      frame = nextFrame;
      buttons[frame].setAttribute('aria-pressed', 'true');
      status.textContent = `Frame ${frame + 1} / ${starts.length} · ${starts[frame]} ms`;
    }
    preview.clearRect(0, 0, stage.width, stage.height);
    const hitPose = clip.codeFlash ? aldricPoseV2 : aldricPose;
    const hit = reacts ? hitPose(0, undefined, false, 0, time / 1000, false) : null;
    const x = 4 - (hit?.recoil ?? 0) * stageHeight / ALDRIC_ART.height; // the game's recoil, scaled to this stage
    drawCel(preview, frame, row, x, stageWidth, stageHeight);
    if (hit?.flash > 0 && clip.codeFlash) {
      flash.width = stageWidth; flash.height = stageHeight;
      const context = flash.getContext('2d');
      drawCel(context, frame, row, 0, stageWidth, stageHeight);
      context.globalCompositeOperation = 'source-atop';
      context.fillStyle = '#fff';
      context.fillRect(0, 0, stageWidth, stageHeight);
      preview.globalAlpha = hit.flash;
      preview.drawImage(flash, x, 0);
      preview.globalAlpha = 1;
    } else if (hit?.flash > 0) {
      preview.globalAlpha = hit.flash;
      drawCel(preview, 0, 4, x);
      preview.globalAlpha = 1;
    }
  }

  function pause() {
    cancelAnimationFrame(request);
    request = 0;
    play.textContent = 'Play';
  }

  function selectFrame(index) {
    pause();
    elapsed = starts[index];
    render(elapsed);
  }

  function togglePlayback() {
    if (request) {
      pause();
      return;
    }
    if (elapsed === duration) elapsed = 0;
    const start = performance.now() - elapsed;
    play.textContent = 'Pause';
    function tick(now) {
      const time = Math.max(0, now - start);
      elapsed = clip.loop ? time % duration : Math.min(time, duration);
      render(elapsed);
      if (elapsed === duration) {
        pause();
        play.textContent = 'Replay';
      } else {
        request = requestAnimationFrame(tick);
      }
    }
    request = requestAnimationFrame(tick);
  }

  play.addEventListener('click', togglePlayback);
  card.querySelector('[data-prev]').addEventListener('click', () => selectFrame((frame - 1 + starts.length) % starts.length));
  card.querySelector('[data-next]').addEventListener('click', () => selectFrame((frame + 1) % starts.length));
  card.querySelector('[data-sheet]')?.addEventListener('click', () => saveSheet(`${clipId}-sheet.png`, starts.length, row));
  card.querySelector('[data-flash]')?.addEventListener('click', () => saveSheet('aldric-hit-flash.png', 1, 4));
  if (clip.targetId) container.addEventListener('pause-sprite', pause);
  render(0);
}

const goblin = ENEMY_WALKS.runner;
const orc = ENEMY_WALKS.soldier;
const ogre = ENEMY_WALKS.brute;
const shaman = ENEMY_WALKS.shaman;
loadUnit('aldric', 'Aldric Vane', { ...ALDRIC_ART, url: aldricUrl, columns: 8 }, aldricClips);
loadUnit('aldric', 'Aldric Vane', { url: chibiSheetUrl, ...ALDRIC_V2.idle }, [chibiIdle]);
loadUnit('aldric', 'Aldric Vane', { url: chibiAttackSheetUrl, ...ALDRIC_V2.attack }, [chibiAttack, chibiHit]);
loadUnit('aldric', 'Aldric Vane', { url: chibiRunSheetUrl, ...ALDRIC_V2.run }, [chibiRun]);
Promise.all([
  setupHatch(document.getElementById('briar-hatch'), [laneUrl, budUrl, crawlerUrl, emergenceUrl, emergenceV2Url]),
  loadUnit('briar-bud', 'Briar Bud', { url: budUrl, width: 192, height: 192, columns: 8 }, [{
    id: 'glow', label: 'Incubation · Golden glow', row: 0, loop: false,
    starts: frameStarts(32, .12), duration: 4000, gifUrl: budGif,
    note: 'The glow spreads up the seams and pulses faster as the bud approaches hatching.',
  }]),
  loadUnit('briar-crawler', 'Briar Crawler', { url: crawlerUrl, width: 320, height: 180, columns: 4 }, [{
    id: 'slam', label: 'Attack · Crushing slam', row: 0, loop: false,
    starts: [0, 40, 80, 130, 180, 260, 300, 330, 380, 470, 530, 590], duration: 650, gifUrl: crawlerGif,
    note: 'Both claws land on frame 8 at 330 ms. The Crawler returns to its ready pose at 590 ms.',
  }]),
  loadUnit('briar-queen', 'Briar Queen', { url: briarQueenV2Url, width: 224, height: 288, columns: 8, baseline: 260 }, [{
    id: 'awakening-v2', label: 'V2 · Awakening', row: 0, targetId: 'briar-queen-v2-clips', loop: false,
    // Selected poses from the 25 fps battlefield animation, held until the next pose.
    starts: [0, 8, 16, 24, 28, 33, 38, 43, 48, 51, 52, 54, 56, 58, 61, 65, 70, 74, 75, 79, 83, 90, 103, 116].map(frame => frame * 40),
    duration: 5000,
    note: 'The mask cracks on frame 7, the jaws open on frame 14 and the eye wakes on frame 19. The battlefield GIF adds the petal burst and shockwave.',
  }]),
  loadUnit('briar-queen', 'Briar Queen', { url: briarQueenUrl, width: 320, height: 256, columns: 8, baseline: 200 }, [{
    id: 'awakening', label: 'V1 · Awakening', row: 0, targetId: 'briar-queen-v1-clips', loop: false,
    starts: [0, 260, 560, 840, 1030, 1150, 1230, 1370, 1490, 1570, 1630, 1700,
      1780, 1870, 2000, 2200, 2400, 2510, 2590, 2790, 2910, 3000, 3130, 3440],
    duration: 4000,
    note: 'The mask cracks on frame 7. The outer jaws open on frame 13, the eye wakes on frame 18 and the inner jaws snap forward on frame 22.',
  }]),
  loadUnit('briar-pup', 'Briar Pup', { url: briarPupUrl, width: 256, height: 144, columns: 8 }, [{
    ...loop('Sprint · Workshop preview', 'sprint', 8, .1),
    gifUrl: briarPupGif,
    note: 'One stride from frames 18–25 of the original GIF.',
  }]),
  loadUnit('thornwolf', 'Thornwolf', { url: thornwolfUrl, width: 256, height: 144, columns: 7 }, [{
    ...loop('Sprint · Workshop preview', 'sprint', 7, .1),
    gifUrl: thornwolfGif,
    note: 'One stride from frames 17–23 of the original GIF. Use ← and → to inspect the paw positions.',
  }]),
  loadUnit('thornwolf', 'Thornwolf', { url: pounceUrl, width: 256, height: 144, columns: 9 }, [{
    id: 'pounce', label: 'Pounce · Attack', row: 0, targetId: 'thornwolf-attack',
    starts: [0, 130, 250, 300, 350, 420, 540, 620, 710], duration: 800, loop: true,
    gifUrl: pounceGif,
    note: 'The jaws open on frame 5 and snap shut on frame 6 at 420 ms. Use ← and → to inspect the landing.',
  }]),
  loadUnit('goblin', 'Goblin Raider', goblin, [loop('Sprint', 'sprint', goblin.frames, goblin.frameTime)]),
  loadUnit('orc', 'Orc Spearman', orc, [loop('March', 'march', orc.frames, orc.frameTime)]),
  loadUnit('ogre', 'Ogre Brute', ogre, [loop('Walk', 'walk', ogre.frames, ogre.frameTime)]),
  loadUnit('shaman', 'Goblin Shaman', shaman, [{
    ...loop('Walk', 'walk', shaman.frames, shaman.frameTime),
    gifUrl: '../docs/art/shaman-walk-11-transparent.gif',
    note: '← and → step one frame at a time, including between frames 11 and 1.',
  }]),
]).then(() => {
  // The atlas images decode independently and move the section below them.
  const target = document.querySelector('.sprite-unit:target, .sprite-clip:target');
  if (target && document.activeElement === document.body) target.scrollIntoView();
});

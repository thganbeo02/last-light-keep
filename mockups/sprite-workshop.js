import aldricUrl from '../src/art/battle/aldric-animation.webp';
import chibiSheetUrl from './art/aldric-v2/idle.png';
import chibiGifUrl from './art/aldric-v2/idle.gif';
import chibiRunSheetUrl from './art/aldric-v2/run.png';
import chibiRunGifUrl from './art/aldric-v2/run.gif';
import chibiAttackSheetUrl from './art/aldric-v2/attack.png';
import chibiAttackGifUrl from './art/aldric-v2/attack.gif';
import { ALDRIC_ART, ALDRIC_ATTACK, ALDRIC_HIT, ALDRIC_IDLE, ALDRIC_RUN, aldricPose } from '../src/aldric-battle.ts';
import { HERO_SPEED } from '../src/content/heroes.ts';
import { ENEMY_WALKS } from '../src/enemy-walks.js';

const milliseconds = seconds => Math.round(seconds * 1000);
const frameStarts = (frames, frameTime) => Array.from({ length: frames }, (_, frame) => milliseconds(frame * frameTime));
const runFrameTime = ALDRIC_RUN.tilesPerFrame / HERO_SPEED;

function loop(label, id, frames, frameTime, row = 0) {
  return { label, id, row, starts: frameStarts(frames, frameTime), duration: milliseconds(frames * frameTime), loop: true };
}

const aldricClips = [
  {
    ...loop('Idle · Current game', 'idle', ALDRIC_IDLE.frames, ALDRIC_IDLE.frameTime),
    targetId: 'aldric-idle-game',
    note: `Frame ${ALDRIC_IDLE.braceFrame + 1} is also the held combat-ready pose.`,
  },
  {
    ...loop('Run · Current game', 'run', ALDRIC_RUN.frames, runFrameTime, ALDRIC_RUN.row),
    targetId: 'aldric-run-game',
    note: `At normal hero speed. In battle, each frame advances after ${ALDRIC_RUN.tilesPerFrame} tiles of movement.`,
  },
  {
    label: 'Attack · Current game', id: 'attack', row: 2, targetId: 'aldric-attack-game', starts: ALDRIC_ATTACK.starts.map(milliseconds),
    duration: 360, // The melee swing ends at .36 s in the battle engine.
    note: 'The sword connects at 150 ms, on frame 4.',
  },
  {
    label: 'Hit Reaction · Current game', id: 'hit', row: 3, targetId: 'aldric-hit-game', starts: ALDRIC_HIT.starts.map(milliseconds),
    duration: milliseconds(ALDRIC_HIT.duration),
    note: 'Playback applies the in-game recoil and flash. The flash overlay is a separate cel.',
  },
];

const chibiIdle = {
  ...loop('Idle · Chibi', 'chibi-idle', 12, .12),
  targetId: 'aldric-idle-chibi',
  sheetUrl: chibiSheetUrl,
  gifUrl: chibiGifUrl,
};

const chibiRun = {
  label: 'Run · Chibi',
  id: 'chibi-run',
  row: 0,
  starts: [0, 80, 170, 250, 340, 420, 510, 590],
  duration: 680,
  loop: true,
  targetId: 'aldric-run-chibi',
  sheetUrl: chibiRunSheetUrl,
  gifUrl: chibiRunGifUrl,
};

// The slower draft swing: frame 3 holds the wind-up and frame 5 holds the full slash, where the hit would land.
const chibiAttack = {
  label: 'Attack · Chibi slash',
  id: 'chibi-attack',
  row: 0,
  starts: [0, 50, 120, 220, 270, 390, 470, 540],
  duration: 600,
  targetId: 'aldric-attack-chibi',
  sheetUrl: chibiAttackSheetUrl,
  gifUrl: chibiAttackGifUrl,
  note: 'The full slash appears at 270 ms, on frame 5. The game swing is 360 ms with the hit at 150 ms, so wiring this in moves the hit to 270 ms.',
};

// No hit cels: the ready pose gets the game's recoil, and its white flash is made from the cel itself.
const chibiHit = {
  label: 'Hit Reaction · Chibi (code)',
  id: 'chibi-hit',
  row: 0,
  starts: [0],
  duration: milliseconds(ALDRIC_HIT.duration),
  targetId: 'aldric-hit-chibi',
  codeFlash: true,
  note: 'Drawn in code from whatever cel is showing, so it needs no extra art: a short recoil and a white flash that fades in 76 ms.',
};

const versionButtons = document.querySelectorAll('[data-select-aldric]');
const versionGroups = document.querySelectorAll('[data-aldric-version]');
for (const button of versionButtons) {
  button.addEventListener('click', () => {
    const version = button.dataset.selectAldric;
    for (const option of versionButtons) {
      option.setAttribute('aria-pressed', String(option === button));
    }
    for (const group of versionGroups) {
      const hide = group.dataset.aldricVersion !== version;
      if (!group.hidden && hide) {
        group.dispatchEvent(new Event('pause-sprite'));
      }
      group.hidden = hide;
    }
  });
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
    const hit = reacts ? aldricPose(0, undefined, false, 0, time / 1000, false) : null;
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
loadUnit('aldric', 'Aldric Vane', { ...ALDRIC_ART, url: aldricUrl, columns: 8 }, aldricClips);
loadUnit('aldric', 'Aldric Vane', { url: chibiSheetUrl, columns: 6, width: 1254, height: 1254, baseline: 1179 }, [chibiIdle]);
loadUnit('aldric', 'Aldric Vane', { url: chibiAttackSheetUrl, columns: 8, width: 540, height: 555, baseline: 525 }, [chibiAttack, chibiHit]);
loadUnit('aldric', 'Aldric Vane', { url: chibiRunSheetUrl, columns: 4, width: 512, height: 469, rowOffsets: [0, 470] }, [chibiRun]);
loadUnit('goblin', 'Goblin Raider', goblin, [loop('Sprint', 'sprint', goblin.frames, goblin.frameTime)]);
loadUnit('orc', 'Orc Spearman', orc, [loop('March', 'march', orc.frames, orc.frameTime)]);
loadUnit('ogre', 'Ogre Brute', ogre, [loop('Walk', 'walk', ogre.frames, ogre.frameTime)]);

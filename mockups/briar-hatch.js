// Workshop choreography. The final impact is a separate demonstration of the attack clip.
export const hatchDuration = 7000;
const clamp = n => Math.min(1, Math.max(0, n));
function ease(n) {
  const x = clamp(n);
  return x * x * (3 - 2 * x);
}

// Registration points keep the roots and then the planted claws on the lane.
const emergencePoses = [
  // start, centre x, ground y, displayed cell width and height
  [4850, 250, 441, 214, 214],
  [5050, 240, 441, 224, 218],
  [5220, 240, 441, 241, 217],
  [5370, 244, 431, 265, 220],
  [5520, 240, 419, 289, 220],
  [5740, 252, 413, 301, 216],
];
const attack = [0, 40, 80, 130, 180, 260, 300, 330, 380, 470, 530, 590];

const illustratedStarts = emergencePoses.map(([start]) => start);
// Claws, burst, mask, unfolding, landing. Times share the same clock as V1.
const geminiStarts = [
  4000, 4070, 4140, 4230, 4300,
  4350, 4410, 4470, 4530,
  4600, 4690, 4800, 4900,
  5000, 5090, 5180, 5270, 5360, 5460, 5560,
  5650, 5730, 5820, 5910,
];

export function drawHatch(ctx, [lane, bud, crawler, emergence, gemini], ms, v2 = false) {
  ctx.save();
  ctx.drawImage(lane, 0, 0, lane.width, lane.height, -4176, -1720, 7776, 4374);
  ctx.translate(414, 234);
  const warning = clamp((ms - (v2 ? 3000 : 4000)) / 1000);
  const rise = v2 ? ease((ms - 4000) / 700) : ease((ms - 5050) / 780);
  const burst = v2 ? 0 : Math.max(0, ms - 5260);
  ctx.fillStyle = '#461d1860';
  ctx.beginPath();
  ctx.ellipse(0, 0, 66 + 45 * rise, 11 + 3 * rise, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  const starts = v2 ? geminiStarts : illustratedStarts;
  const pose = starts.findLastIndex(start => ms >= start);
  if (pose < 0) {
    const k = v2 ? Math.floor(clamp((ms - 2000) / 2000) * 32) : Math.min(31, Math.floor(ms / 120));
    ctx.translate(3 * warning * Math.sin(ms * .067), 0);
    ctx.rotate(warning * .035 * Math.sin(ms * .05));
    ctx.scale(1.2, 1.2);
    ctx.drawImage(bud, k % 8 * 192, Math.floor(k / 8) * 192, 192, 192, -87, -157, 174, 174);
  } else if (v2 && ms < 6000) {
    ctx.drawImage(gemini, pose % 6 * 384, Math.floor(pose / 6) * 216, 384, 216, -192, -186, 384, 216);
  } else if (ms < 6000) {
    const [, x, y, w, h] = emergencePoses[pose];
    ctx.drawImage(emergence, pose % 3 * 512, Math.floor(pose / 3) * 512, 512, 512,
      -x * w / 512, -y * h / 512, w, h);
  } else {
    const frame = ms < 6100 ? 0 : attack.findLastIndex(t => ms >= 6100 + t);
    ctx.scale(.9, .9);
    ctx.drawImage(crawler, frame % 4 * 320, Math.floor(frame / 4) * 180, 320, 180, -160, -155, 320, 180);
  }
  ctx.restore();
  if (burst > 0 && burst < 980) {
    for (let i = 0; i < 24; i++) {
      const t = burst / 1000;
      const vx = (i % 2 ? -1 : 1) * (65 + i * 47 % 268);
      const vy = 100 + i * 113 % 278;
      ctx.save();
      ctx.translate(43 * Math.sin(i * 17) + vx * t, -71 + 38 * Math.cos(i * 7) - vy * t + 494 * t * t);
      ctx.globalAlpha = ease(t / .13) * (1 - ease((t - .47) / .49));
      ctx.rotate(i + t * (i % 2 ? 8 : -9));
      ctx.beginPath();
      if (i % 4 === 0) {
        ctx.moveTo(-12,0);
        ctx.bezierCurveTo(-2,-14,17,-8,11,4);
        ctx.quadraticCurveTo(1,11,-12,0);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#541a22';
        ctx.stroke();
        ctx.fillStyle = i % 2 ? '#e6374c' : '#b91340';
      } else {
        ctx.arc(0,0,1+i%4,0,Math.PI*2);
        ctx.fillStyle = '#fff599';
      }
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

export async function setupHatch(section, urls) {
  if (!section) return;
  const ctx = section.querySelector('canvas').getContext('2d');
  const controls = section.querySelector('[data-hatch-controls]');
  const toggle = controls.querySelector('[data-toggle]');
  const slider = controls.querySelector('input');
  const status = controls.querySelector('output');
  const images = urls.map(url => {
    const image = new Image();
    image.src = url;
    return image;
  });
  try {
    await Promise.all(images.map(image => image.decode()));
  } catch {
    status.value = 'Could not load the hatch preview.';
    controls.hidden = false;
    return;
  }
  let elapsed = 0;
  let request;
  const isV2 = () => !section.querySelector('#hatch-v2-note').hidden;
  function show(ms) {
    elapsed = Math.min(ms, hatchDuration);
    slider.value = elapsed;
    const v2 = isV2();
    const starts = v2 ? geminiStarts : illustratedStarts;
    const pose = starts.findLastIndex(start => elapsed >= start);
    const phase = elapsed >= 6000 ? (elapsed < 6100 || elapsed >= 6750 ? 'Ready' : 'Attack')
      : pose >= 0 ? `Hatching · ${pose + 1}/${starts.length}`
      : v2 ? (elapsed < 2000 ? 'Dormant' : 'Glowing')
      : elapsed < 4000 ? 'Incubating' : 'Warning';
    status.value = (elapsed / 1000).toFixed(2) + ' s · ' + phase;
    drawHatch(ctx, images, elapsed, v2);
  }
  function pause() {
    cancelAnimationFrame(request);
    request = null;
    toggle.textContent = elapsed === hatchDuration ? 'Replay' : 'Play';
  }
  function play(from) {
    pause();
    const start = performance.now() - from;
    toggle.textContent = 'Pause';
    function tick() {
      show(performance.now() - start);
      if (elapsed >= hatchDuration) pause();
      else request = requestAnimationFrame(tick);
    }
    tick();
  }
  slider.oninput = () => { show(slider.valueAsNumber); pause(); };
  toggle.onclick = () => request ? pause() : play(elapsed === hatchDuration ? 0 : elapsed);
  controls.querySelector('[data-start]').onclick = () => play(0);
  const jump = controls.querySelector('[data-warning]');
  jump.onclick = () => play(4000);
  function refreshVersion() {
    jump.textContent = isV2() ? 'Jump to hatch' : 'Jump to warning';
    show(elapsed);
  }
  section.querySelector('.sprite-version-picker').addEventListener('click', refreshVersion);
  function step(direction) {
    const starts = isV2() ? geminiStarts : illustratedStarts;
    const index = direction > 0 ? starts.findIndex(t => t > elapsed) : starts.findLastIndex(t => t < elapsed);
    show(starts[index < 0 ? (direction > 0 ? 0 : starts.length - 1) : index]);
    pause();
  }
  controls.querySelector('[data-prev-pose]').onclick = () => step(-1);
  controls.querySelector('[data-next-pose]').onclick = () => step(1);
  controls.hidden = false;
  refreshVersion();
}

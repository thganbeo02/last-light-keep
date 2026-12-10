// Coordinates are traced on a half-size copy of millbrook-fields-source.webp.
const WIDTH = 836;
const HEIGHT = 470.5;
export const SCARECROW_SHUFFLE_SECONDS = .64;

const reaches = [
  [[68, 2], [84, 16], [99, 36], [124, 46], [149, 57], [169, 69], [177, 86],
    [185, 106], [199, 121], [219, 130], [242, 134], [261, 142], [278, 158],
    [292, 171], [308, 179], [325, 183]],
  [[365, 194], [380, 203], [400, 211], [410, 223], [418, 240], [437, 252],
    [459, 259], [482, 263], [505, 269], [524, 276], [546, 286]],
  [[588, 330], [601, 342], [621, 351], [643, 359], [665, 370], [678, 383],
    [687, 401], [700, 411], [710, 419]],
  [[738, 422], [744, 425], [750, 429], [759, 432], [770, 435]],
].map(points => {
  let length = 0;
  return points.map(([x, y], i) => {
    if (i) length += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
    return { x, y, length };
  });
});

function downstreamPoint(reach, distance, offset) {
  const end = reach.findIndex(point => point.length >= distance);
  const a = reach[Math.max(0, end - 1)];
  const b = reach[Math.max(1, end)];
  const span = b.length - a.length;
  const t = (distance - a.length) / span;
  return [
    a.x + (b.x - a.x) * t - (b.y - a.y) / span * offset,
    a.y + (b.y - a.y) * t + (b.x - a.x) / span * offset,
  ];
}

const waterStrokes = [
  [0, .08, 17, 17, -2], [0, .35, 21, 19, 2], [0, .62, 16, 15, -2], [0, .87, 19, 14, 1],
  [1, .12, 18, 16, 0], [1, .37, 16, 14, 2], [1, .66, 17, 18, -1], [1, .91, 19, 15, 1],
  [2, .22, 15, 14, 1], [2, .57, 18, 16, -1], [2, .84, 16, 13, 2], [3, .3, 10, 7, 0],
];

function drawCurrent(ctx, seconds) {
  ctx.strokeStyle = '#d3f4fb';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [reachIndex, phase, speed, size, offset] of waterStrokes) {
    const reach = reaches[reachIndex];
    const end = reach.at(-1).length;
    const travel = end - size;
    const start = (travel * phase + seconds * speed) % travel;
    const fade = Math.min(1, start / 12, (travel - start) / 12);
    ctx.beginPath();
    ctx.moveTo(...downstreamPoint(reach, start, offset));
    ctx.lineTo(...downstreamPoint(reach, start + size / 2, offset + .5));
    ctx.lineTo(...downstreamPoint(reach, start + size, offset));
    ctx.globalAlpha = .18 * fade;
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.globalAlpha = .5 * fade;
    ctx.lineWidth = 1.65;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function makePatch(x, y, w, h) {
  const buffer = document.createElement('canvas');
  buffer.width = w * 2;
  buffer.height = h * 2;
  const ctx = buffer.getContext('2d');
  const mask = ctx.createRadialGradient(0, 0, .35, 0, 0, 1);
  mask.addColorStop(0, '#fff');
  mask.addColorStop(1, '#fff0');
  return { x, y, w, h, buffer, ctx, mask };
}

function sway(ctx, terrain, patch, shift) {
  const { x, y, w, h, buffer, ctx: layer, mask } = patch;
  const angle = shift / h;
  layer.clearRect(0, 0, buffer.width, buffer.height);
  layer.save();
  // Shear the painted pixels above the base, with a feather into the original plate.
  layer.setTransform(1, 0, -angle, 1, shift * 2, 0);
  layer.drawImage(terrain, (x - 4) * 2, y * 2, (w + 8) * 2, h * 2, -8, 0, (w + 8) * 2, h * 2);
  layer.restore();
  layer.save();
  layer.globalCompositeOperation = 'destination-in';
  layer.setTransform(w, 0, 0, h, w, h);
  layer.fillStyle = mask;
  layer.fillRect(-1, -1, 2, 2);
  layer.restore();
  ctx.drawImage(buffer, x, y, w, h);
}

// Draw immediately above the terrain using the same destination rectangle and a pause-aware clock.
export function createMillbrookFieldsMotion(terrain) {
  const westReeds = makePatch(155, 91, 28, 29);
  const eastReeds = makePatch(639, 326, 35, 32);
  const wheatWest = makePatch(409, 67, 47, 27);
  const wheatEast = makePatch(449, 84, 47, 23);
  const scarecrow = makePatch(450, 34, 57, 50);

  return (ctx, x, y, width, height, seconds, { water = true, wind = true, shuffleSeconds = Infinity } = {}) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / WIDTH, height / HEIGHT);
    if (water) drawCurrent(ctx, seconds);
    if (wind) {
      sway(ctx, terrain, westReeds, 3.3 * Math.sin(seconds * 1.55));
      sway(ctx, terrain, eastReeds, 3.1 * Math.sin(seconds * 1.3 + 1.8));
      const gust = seconds * 1.15;
      sway(ctx, terrain, wheatWest, 3.5 * Math.max(0, Math.sin(gust)) ** 2);
      sway(ctx, terrain, wheatEast, 3.2 * Math.max(0, Math.sin(gust - .65)) ** 2);
    }
    if (shuffleSeconds < SCARECROW_SHUFFLE_SECONDS) {
      const progress = shuffleSeconds / SCARECROW_SHUFFLE_SECONDS;
      const shift = 3.9 * Math.sin(4 * Math.PI * progress) * Math.sin(Math.PI * progress);
      sway(ctx, terrain, scarecrow, shift);
    }
    ctx.restore();
  };
}

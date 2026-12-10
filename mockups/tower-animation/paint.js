// The painted towers, shared by Tower Animation and the Battle Sandbox: loads each form's art and draws one frame.
// paintTower(ctx, tower, art, frame, layers[, robe]) draws on a 512 × 512 board with the tower's foot where the game puts it.
import { ARCHER_BOARD, ARCHER_CELL, ARCHER_SCALE, ARCHER_TIERS, ARCHER_WAIST } from '../../src/archer-battle.ts';
import archerCrewUrl from '../../src/art/battle/archer-crew.webp';
import archerTowersUrl from '../../src/art/battle/archer-animation.webp';
import { CANNON_ART, CANNON_BOARD, CANNON_CELL, CANNON_SCALE, CANNON_VIEWS, GUNNER_FOOT, GUNNER_SCALE, cannonRecoil } from '../../src/cannon-battle.ts';
import cannonCrewUrl from '../../src/art/battle/cannon-crew.webp';
import { FROST_SPIRE } from './forms.js';

export const size = 512;
/** The frame (0-based) of each family's cast that lets the shot go. */
export const RELEASE_FRAME = { Archer: 4, Cannon: 2, 'Frost Spire': 4 };
/** Where the tower stands on the 512 board and how many board pixels are one game art unit (a tile is 40 art units). */
export function towerScale(tower) {
  if (tower.archerRow !== undefined) return { u: 1 / ARCHER_SCALE, foot: [256, ARCHER_TIERS[tower.archerRow].foot] };
  if (tower.cannonRow !== undefined) return { u: .83 / CANNON_SCALE, foot: [70 + .83 * 256, 18 + .83 * CANNON_ART[tower.cannonRow].foot] };
  // ponytail: the Frost Spire art isn't in the game yet; it borrows the archer scale and a foot picked by eye (LLK-43)
  return { u: 1 / ARCHER_SCALE, foot: [256, 480] };
}
export const ALL_LAYERS = { base: { checked: true }, crew: { checked: true }, weapon: { checked: true }, rail: { checked: true } };
export const mageCell = 384;
export const mageWaist = 278;
export const mageSize = ARCHER_BOARD * ARCHER_TIERS[0].crew[0][2];
export const MAGE_TIP = [338, 222]; // the staff crystal in the burst frame (frame 4) of the 384px crew cell
export const mageSheet = '../../docs/art/ice-mage-crew-sheet.png';
export const [spireX, spireY, spireSize] = FROST_SPIRE.bounds;
const spireScale = spireSize / FROST_SPIRE.sourceSize;
async function loadImage(url, width, height) {
  const image = new Image();
  image.src = url;
  await image.decode();
  if (image.naturalWidth !== width || image.naturalHeight !== height) throw new Error('Invalid atlas dimensions');
  return image;
}
export const archerArt = Promise.all([
  loadImage(archerTowersUrl, 2 * ARCHER_CELL, ARCHER_TIERS.length * ARCHER_CELL),
  loadImage(archerCrewUrl, 6 * ARCHER_CELL, 2 * ARCHER_CELL),
]).then(([towers, crew]) => ({ towers, crew }));
const cannonUrls = import.meta.glob('../../src/art/battle/{cannon-1,cannon-2,twin-battery,siege-mortar,scattershot}-battle.webp', { eager: true, import: 'default' });
const cannonCrew = loadImage(cannonCrewUrl, 6 * CANNON_CELL, 4 * CANNON_CELL);
export const cannonArt = CANNON_ART.map(({ key }, row) => {
  const url = cannonUrls[`../../src/art/battle/${key}.webp`];
  return Promise.all([
    loadImage(url, 3 * CANNON_CELL, (row >= 3 ? 5 : 3) * CANNON_CELL),
    cannonCrew,
  ]).then(([mount, crew]) => ({ mount, crew, url }));
});
const mageCrew = loadImage(mageSheet, mageCell * 6, mageCell * 2);
export const spireArt = FROST_SPIRE.levels.map(({ file, mageY, rim }) => {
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

/** `fire` ({slots, sides}) is the game's split fire: the crew slots that released, and each slot's facing (-1 left, 1 right). */
export function paintArcher(ctx, tower, images, index, layers, fire = null) {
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
      const pose = (fire ? fire.slots.has(slot) : slot === 0 || (tower.id === 'arrow-b' && slot === 1 && index >= 4)) ? index : 0;
      ctx.save(); ctx.translate(x, 0); ctx.scale(fire?.sides[slot] ?? 1, 1);
      ctx.drawImage(images.crew, pose * ARCHER_CELL, tier.color * ARCHER_CELL, ARCHER_CELL, ARCHER_CELL,
        -ARCHER_BOARD * scale / 2, y - ARCHER_WAIST * scale, ARCHER_BOARD * scale, ARCHER_BOARD * scale);
      ctx.restore();
    });
    ctx.restore();
  }
  if (layers.rail.checked) layer(1);
}
/** `heading` is the barrel's 0-7 compass step (cannonHeading); 0 faces east. */
export function paintCannon(ctx, tower, images, index, layers, heading = 0) {
  const { crew, foot } = CANNON_ART[tower.cannonRow];
  const [barrel, side] = CANNON_VIEWS[heading];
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
  if (layers.weapon.checked) { // the mirrored views flip about the board's middle, as the game does
    ctx.save(); ctx.translate(CANNON_BOARD / 2 + rx, ry); ctx.scale(side, 1);
    layer(barrel, -CANNON_BOARD / 2, 0); ctx.restore();
  }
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
export function paintSpire(ctx, images, index, layers, robe = 0) {
  if (layers.base.checked) {
    ctx.save();
    if (!layers.rail.checked) ctx.clip(images.withoutRim, 'evenodd');
    ctx.drawImage(images.base, spireX, spireY, spireSize, spireSize);
    ctx.restore();
  }
  if (layers.crew.checked) {
    ctx.drawImage(images.crew, index * mageCell, robe * mageCell, mageCell, mageCell,
      FROST_SPIRE.mageX - mageSize / 2, images.mageY - mageWaist * mageSize / mageCell, mageSize, mageSize);
  }
  if (layers.rail.checked) {
    ctx.save();
    ctx.clip(images.front);
    ctx.drawImage(images.base, spireX, spireY, spireSize, spireSize);
    ctx.restore();
  }
}

/** The loaded art for one form (a promise): its painted layers and crew. */
export const towerArt = tower => tower.spireLevel !== undefined ? spireArt[tower.spireLevel] : tower.cannonRow !== undefined ? cannonArt[tower.cannonRow] : archerArt;
export function paintTower(ctx, tower, art, index, layers = ALL_LAYERS, robe = 0, heading = 0, fire = null) {
  if (tower.spireLevel !== undefined) paintSpire(ctx, art, index, layers, robe);
  else if (tower.cannonRow !== undefined) paintCannon(ctx, tower, art, index, layers, heading);
  else paintArcher(ctx, tower, art, index, layers, fire);
}
export { archerCrewUrl, archerTowersUrl, cannonCrewUrl };

export const BATTLE_ART_PIXELS_PER_TILE = 40;
export const UNIT_SCALE = 5 / 3.5;
export const HERO_ART_HEIGHT = 58;

/** The world's scale for lore and bios: one tile is 0.9 m, which makes Aldric 1.86 m (6'1"). */
export const METRES_PER_TILE = 0.9;
export const HERO_HEIGHT =
  (HERO_ART_HEIGHT * UNIT_SCALE) / BATTLE_ART_PIXELS_PER_TILE; // 2.07 tiles

/** Each enemy's height on the battlefield in tiles. Times METRES_PER_TILE gives its height in a bio. */
export const ENEMY_HEIGHT = {
  flyer: 1.125,
  sapper: 1.25,
  runner: 4 / 3,
  shaman: 1.375,
  wraith: 1.5,
  rider: 1.75, // goblins, bats and wraiths: under a man
  soldier: 2.2,
  knight: 2.125, // man-sized: the orc is a little taller than Aldric, the knight about his height in plate
  brute: 2.625,
  golem: 2.75,
  gruk: 3.25,
  boss: 3.5, // the big ones tower over him
};

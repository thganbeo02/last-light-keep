// The Frost Spire's painted art sits on the archer's 512 px board, so it shares the archer scale.
// Foot: the lowest opaque row of all three spire levels, measured on 2026-12-10 (470.2 on the board).
// Tip: the staff crystal in the mage's burst frame (frame 4) of the 384 px crew cell.
import { ARCHER_SCALE } from './archer-battle.ts';

export const FROST_SCALE = ARCHER_SCALE;
export const FROST_FOOT = 470;
export const FROST_TIP = [338, 222] as const;

// The battle atlas (src/art/battle/frost-spire.webp) is baked from the workshop's FROST_SPIRE levels
// (mockups/tower-animation/forms.js): one 512 board per level, the whole spire in column 0 and its front rim in column 1.
// The mage (frost-mage.webp: 6 cast frames, 2 robes) stands between them, waist hidden behind the rim.
export const FROST_MAGE_X = 256;
export const FROST_MAGE_SIZE = 512 * .43; // the archer crew's scale on the board
export const FROST_MAGE_WAIST = 278 / 384; // of a crew cell
export const FROST_MAGE_Y = [195.4, 179.3, 160.1]; // per level, on the board
/** Only the three base levels use the casting atlas. */
export const frostRow = (lvl: number) => Math.max(0, Math.min(2, lvl - 1));

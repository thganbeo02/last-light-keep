// The Frost Spire's painted art sits on the archer's 512 px board, so it shares the archer scale.
// Foot: the lowest opaque row of all three spire levels, measured on 2026-12-10 (470.2 on the board).
// Tip: the staff crystal in the mage's burst frame (frame 4) of the 384 px crew cell.
import { ARCHER_SCALE } from './archer-battle.ts';

export const FROST_SCALE = ARCHER_SCALE;
export const FROST_FOOT = 470;
export const FROST_TIP = [338, 222] as const;

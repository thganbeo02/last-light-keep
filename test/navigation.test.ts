import { expect, it } from 'vitest';
import { MAPS } from '../src/content/maps.ts';
import { makeGame } from '../src/engine/state.ts';
import { tick, DT } from '../src/engine/game.ts';
import { paintedPoint as point } from '../src/engine/map.ts';
import { heroMoveSpot, moveHero } from '../src/engine/heroes.ts';
import { decodeMask, encodeMask, findRoute, openGround, visible, COLS, ROWS } from '../src/engine/navigation.ts';
import { makeSoldier, updateSoldier } from '../src/engine/soldiers.ts';
import { MILITIA } from '../src/content/spells.ts';
import { spellSpot } from '../src/engine/spells.ts';

const fields = () => makeGame({ map: MAPS.findIndex(m => m.key === 'fields'), hero:'aldric', wideRoad:true });
it('rejects the brook and walks through both Fields bridges to exact clicks', () => {
  const g = fields(), h = g.hero!, mask = g.navigation!;
  const brook = point(25,17.4);
  expect(heroMoveSpot(g,brook)).toBeNull();
  expect(moveHero(g,brook)).toBe('route');
  expect(spellSpot(g,'militia',brook.x,brook.z)).toBeNull();
  for (const [dest,bridge] of [[point(21.26,21.04),point(34.9,21.65)], [point(13,5),point(17.25,12)]]) {
    expect(moveHero(g,dest)).toBeNull();
    let crossed = false;
    for (let k=0; k<600 && h.route.length; k++) {
      tick(g);
      expect(openGround(mask,h.unit)).toBe(true);
      if (Math.hypot(h.unit.x-bridge.x,h.unit.z-bridge.z)<1) crossed = true;
    }
    expect(crossed).toBe(true);
    expect(h.unit).toMatchObject(dest);
  }
});
it('routes soldiers around water while retaining open grass shortcuts', () => {
  const g = fields(), mask = g.navigation!;
  const from = point(41,18), dest = point(23,21);
  expect(visible(mask,from,dest)).toBe(false);
  const s = makeSoldier(g,{...from,rally:dest,bs:{...MILITIA,n:1},soldiers:[],resp:[]},0,false);
  for (let i=0; i<300; i++) {
    updateSoldier(g,s,DT);
    expect(openGround(mask,s)).toBe(true);
  }
  expect(s).toMatchObject(dest);
  const grass = point(34.14,12.21);
  expect(findRoute(mask,point(31,10),grass)).toEqual([grass]);
});
it('preserves masks, prevents diagonal corner cuts and reports disconnected ground', () => {
  const mask = new Uint8Array(COLS*ROWS);
  mask[1] = mask[COLS] = 1;
  mask[mask.length-1] = 1;
  expect(decodeMask(encodeMask(mask))).toEqual(mask);
  expect(findRoute(mask,point(.125,.125),point(1,1))).toBeNull();
});

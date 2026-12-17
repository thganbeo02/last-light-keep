import { laneColors, bridgeBand, roadSpread, roadTrace } from './road-trace.js';
import { previewKey } from './road-preview.js';
import worldMapArt from './art/ashen-march-switchbacks.webp';
import millbrookBriefingArt from './art/millbrook-lane-briefing.jpg';
import aldricSelectArt from './art/heroes/aldric-select.jpg';
import { pick, clamp, smooth } from './utils.js';
import PATCHES from './patches.json';
import { mergeSave as mergeSaves } from './save.ts';
import { enemyPips, enemyTraits, introducesEnemy, nagFor, needsAck, newEnemies, newTowers, nextStep, PAN_ROUTES, STEPS, TUTOR_TOWERS, TUTOR_PAN_SECONDS, easeTutorView, tutorPanView } from './tutorial.ts';
import { SCENES, SPEAKERS } from './content/dialogue.ts';
import { smoothPath as roadPoint, W, H } from './engine/map.ts';
import { makeFlat } from './flat.js';
import { makeGame as eMakeGame, has as hasSkill } from './engine/state.ts';
import { barrAsStat, rallyPick as engineRallyPick, rallyRadius, barrStat as eBarrStat } from './engine/soldiers.ts';
import { drumAsStat, drumStat as eDrumStat } from './engine/drum.ts';
import { rangeDist2, reach } from './engine/math.ts';
import { spellsFor, spellSpot as engineSpellSpot } from './engine/spells.ts';
import { ARCHER_SECOND_ARROW, rankCost, upCost, wideFormationNextCost, mortarPierce, overloadCap, tStat as eTStat, specStat as eSpecStat, skMod as eSkMod, mortarDead as eMortarDead, sellRate as eSellRate } from './engine/towers.ts';
import { stats as eTowerStats } from './engine/towers.ts';
import { tick as eTick, DT as EDT, roadBusy } from './engine/game.ts';
import { waveCounts as eWaveCounts } from './engine/waves.ts';
import { makeWatchGame } from './engine/ai.ts';
import { bannerHaste, heroMoveSpot, heroRoadSpot, isBurning } from './engine/heroes.ts';
import { MAPS, LIQ } from './content/maps.ts';
import { atkText, enemyGuide } from './enemy-guide.ts';
import { killReward } from './engine/enemies.ts';
import { ED } from './content/enemies.ts';
import { TT, DTYPE, DNAME, SPEC, UPC } from './content/towers.ts';
import { ABILITIES, WIDE_FORMATION, WIDE_FORMATION_DAMAGE } from './content/abilities.ts';
import { HEROES, HERO_ABILITIES, HERO_ABILITY_TEXT } from './content/heroes.ts';
import { BARR, SOL_INFO, SOL_REGEN, SOL_FIRST, SOL_LAST, DRUM } from './content/barracks.ts';
import { SPELLS } from './content/spells.ts';
import { AREAS, LEVELS, UNLOCKS, DIFFS, BOUNTY, campaignLevelState, previousPlayableLevel } from './content/campaign.ts';
import { SK as SK_DATA, SK_WHEN } from './content/skills.ts';

// utils: see utils.js

// ================================================================ battlefield canvas
// Every battle is drawn on a 2D canvas (src/flat.js). cvs takes the pointer input under the painted canvas.
const cvs = document.body.appendChild(document.createElement('canvas'));
const FLAT = makeFlat(cvs);

// ================================================================ map
let MAP = MAPS[0], mapIdx = 0;

const TYPES = Object.keys(TT);

const DCOL = { phys: '#e8c890', magic: '#b89aff', true: '#ff9a6a', sup: '#f0c860' };
// level 4: after level 3, each tower picks one of two specialisations
// each specialisation has 3 ranks: every rank adds 30% damage, 0.4 range and fires 8% faster, plus one extra per branch
const specStat = (type, k, rank = 1) => {
  if (type === 'barracks') return barrAsStat(barrStat(k, rank));
  if (type === 'drum') return drumAsStat(drumStat(k, rank));
  return eSpecStat(uiSkills(), type, k, rank);
};
const RANKX = {
  arrow: { a: () => '', b: (_rank, formation = 0) => formation
    ? `Wide Formation rank ${formation} adds a third archer who deals ${WIDE_FORMATION_DAMAGE[formation - 1]}% damage to a different enemy.`
    : 'Wide Formation recruits a third archer.' },
  cannon: { a: r => `Splash radius ${(2.8 + .2 * r).toFixed(1)}. Ignores ${Math.round(mortarPierce(r) * 100)}% of armor.`, b: r => '' },
  frost: { a: r => `Slow lasts ${2 + r} s.`, b: r => `Burst radius ${(1.3 + .3 * r).toFixed(1)} tiles.` },
  tesla: { a: r => `Chains to ${7 + r} enemies.`, b: r => `Beam builds up to ${overloadCap(r)}x.` },
  flame: { a: r => `Pools burn for ${3 + r} s.`, b: r => '' },
  barracks: { a: r => `Paladins have ${barrStat('a', r).hp} health.`, b: r => `Rangers hit for ${barrStat('b', r).dmg} every ${barrStat('b', r).rate}s.` },
  drum: { a: r => `Towers fire ${dpct(drumStat('a', r).haste)} faster with +${dpct(drumStat('a', r).rngB)} range.`, b: r => `Towers fire ${dpct(drumStat('b', r).haste)} faster; enemies take +${dpct(drumStat('b', r).hex)} damage.` },
};
const rankNote = (type, k, r) => `Rank ${r}: ${RANKX[type][k](r) || 'stronger shots.'}`;
const towerName = t => t.spec ? `${SPEC[t.type][t.spec].name} (${TT[t.type].name})` : TT[t.type].name;
const SHORT = { arrow: 'Archer', cannon: 'Cannon', frost: 'Frost', tesla: 'Tesla', flame: 'Flame', barracks: 'Barracks', drum: 'War Drum' };
const NOTE = {
  arrow: l => l >= 3 ? `Fires a second arrow for ${ARCHER_SECOND_ARROW * 100}% damage at a different enemy in range. Hits ground and air.` : 'One archer hits ground and air. A second joins at Level 3.',
  cannon: l => `Splash radius ${(1.8 + .25 * (l - 1)).toFixed(2)}. Ground only.${l >= 3 ? ' Twin barrels.' : ''}`,
  frost: l => `Slows to ${Math.round((.55 - .07 * l) * 100)}% speed for ${2 + .5 * l} s.${l >= 2 ? ' Also slows nearby enemies.' : ''}`,
  tesla: l => `Chains to ${2 + l} enemies, 28% less damage per jump.`,
  flame: l => 'Hits everything in its cone and sets enemies burning. Ground only.',
  barracks: l => `${BARR[l].n} soldiers with ${BARR[l].hp} health block the road and fight. Tap the flag button to move their rally point.`,
  drum: l => `Towers within ${reach(DRUM[l].rad).toFixed(1)} tiles fire ${dpct(DRUM[l].haste)} faster. Deals no damage itself.`,
};
let spots = [];
// ---- skill tree effects. SKILL_ACTIVE is set for battles you play; SKILL_VIEW while the almanac draws
let SKILL_ACTIVE = null, SKILL_VIEW = null;
const NO_SKILLS = { skills: new Set() };
const uiSkills = () => SKILL_VIEW || SKILL_ACTIVE || NO_SKILLS;
const skH = id => hasSkill(uiSkills(), id);
function skCompute(s) { const skills = new Set(), tr = (s && s.tree) || {}; for (const k in tr) for (const id in tr[k]) if (tr[k][id]) skills.add(k + '.' + id); return { skills }; }
const skMod = (type, stat, spec) => eSkMod(uiSkills(), type, stat, spec);
const sellRate = () => eSellRate(uiSkills());
const mortarDead = () => eMortarDead(uiSkills());
const tStat = (type, lvl) => {
  if (type === 'barracks') return barrAsStat(barrStat(Math.min(lvl, 3)));
  if (type === 'drum') return drumAsStat(drumStat(Math.min(lvl, 3)));
  return eTStat(uiSkills(), type, lvl);
};
const barrStat = (k, rank = 1) => eBarrStat(uiSkills(), k, rank);
const drumStat = (k, rank = 1) => eDrumStat(uiSkills(), k, rank);
const dpct = v => Math.round(v * 100) + '%';
// ================================================================ game state / waves
const game = { mode: 'auto', speed: 1, paused: false, earned: 0, built: 0, countdown: 25, clearPaid: true, time: 0, wave: 0, gold: 0, hp: 100, maxHp: 100, defeated: 0, state: 'play', stateT: 0, spawnQ: [], spawnT: 0, sinceSpawn: 0, waveGap: 0, diff: 1, dotMul: 1, aiT: 0, lastBuild: null, lastBuildT: -99 };
const hud = { w: document.getElementById('hw'), g: document.getElementById('hg'), h: document.getElementById('hh'), b: document.getElementById('hb'), bar: document.getElementById('hbar'), d: document.getElementById('hd'), road: document.getElementById('hroad'), m: document.getElementById('hm') };
let msgT = 0;
function msg(s) { hud.m.textContent = s; msgT = 5; }
const waveCounts = n => eWaveCounts(MAP, n);
function waveMsg(n, bosses) {
  const fresh1 = Object.entries(MAP.units).find(([, u]) => u[0] === n && n > 1);
  msg(n === MAP.waves ? `Final wave!${bosses ? ` ${bosses} Warlord${bosses > 1 ? 's' : ''} march` : ''}` : bosses ? `Wave ${n}: a Warlord approaches!` : fresh1 ? `Wave ${n}: new enemy, ${ED[fresh1[0]].title}` : `Wave ${n} incoming`);
}
function castleFalls() { game.state = 'fallen'; game.stateT = 0; msg('The castle has fallen!'); }
function victory() { game.state = 'victory'; game.stateT = 0; msg(`Victory! All ${MAP.waves} waves repelled`); }

// ================================================================ main update
function updateGame(dt) {
  game.time += dt;
  // Millbrook's tutor: after wave 1, wave 2 waits for the Cannon, then the upgrade (the engine sends it 3 s after that upgrade).
  // It only holds while the player can afford the next instruction, so it can't soft-lock.
  const wait = tutorOn() && G.wave === 1 && !G.spawnQ.length && tutorLessonOpen() && !G.towers.some(t => t.type === 'arrow' && t.lvl >= 2)
    && G.gold >= (G.towers.some(t => t.type === 'cannon') ? tutorSnap().upgradeCost : 100), cd = G.countdown;
  engineStep(dt);
  if (wait && !G.towers.some(t => t.type === 'arrow' && t.lvl >= 2)) game.countdown = G.countdown = cd;
  if (game.state === 'play') return;
  game.stateT += dt; // the endings: the end screen, or the next Watch map
  if (game.mode === 'play') { if (game.stateT > (game.state === 'fallen' ? 3.5 : 3) && !ui.endShown && !talk.id) endScene(); }
  else if (game.stateT > 8 && !game.fading) { game.fading = true; fadeEl.style.opacity = 1; setTimeout(() => { resetGame('auto', 0); fadeEl.style.opacity = 0; }, 950); }
}

// ================================================================ reset
const fadeEl = document.getElementById('fade');
function resetGame(mode, idx) {
  if (typeof tutReset === 'function') tutReset();
  if (mode) game.mode = mode;
  if (typeof closeMenus === 'function') { closeMenus(); hideEnd(); }
  ui.spell = null;
  if (idx !== undefined) { mapIdx = idx; MAP = MAPS[idx]; }
  game.gate = gateFor(mode);
  SKILL_ACTIVE = game.mode === 'play' ? skCompute(loadSave()) : null;
  Object.assign(game, { state: 'play', stateT: 0, fading: false, paused: false, speed: game.mode === 'play' ? (game.speed || 1) : 1 });
  $('hmap').textContent = (previewKey ? 'Preview · ' : '') + (game.mode === 'play' && camp.level != null && LEVELS[camp.level] ? LEVELS[camp.level].id + ' ' : '') + MAP.name; hudCache = '';
  game.spells = game.mode === 'play' ? spellsFor(camp.level ?? 0, !!loadSave().dev) : []; game.scd = {}; game.spellUsed = false; renderSpells();
  engineStart();
  tutorStart();
  camHome();
  if (document.body.classList.contains('fields-intro')) { hud.m.textContent = ''; msgT = 0; }
  else msg(game.mode === 'play' ? `${MAP.name}: build towers, then send wave 1` : 'Wave 1 — defend the castle!');
}

// ================================================================ engine bridge: battles run on src/engine
// G is the engine's battle. updateGame runs tick(G) at 30 steps a second; src/flat.js draws its records, events
// become messages, and game's battle fields are copied from G so the HUD and menus read them as before.
// towers, enemies and soldiers are the engine's own arrays.
let G = null, eAcc = 0, towers = [], enemies = [], soldiers = [];
const eIn = []; // inputs for the next step
function engineStart() {
  const ids = SKILL_ACTIVE?.skills, seed = (Math.random() * 2 ** 32) >>> 0;
  G = game.mode === 'play' ? eMakeGame({ map: mapIdx, mode: 'play', seed, diff: playDiff, dmgMul: playDmg, skills: ids, gate: UNLOCKS.indexOf(game.gate), spells: game.spells, hero: levelHeroes(camp.level ?? 0).length ? heroChoice : undefined, wideRoad: true })
    : makeWatchGame({ map: mapIdx, seed, wideRoad: true }); // Watch mode: the engine builds the opening and plays 3 s of it
  game.diff = G.diff;
  eAcc = 0; eIn.length = 0; FLAT.reset();
  spots = G.spots;
  engineSync();
}
function engineSync() {
  for (const k of ['gold', 'hp', 'maxHp', 'wave', 'countdown', 'defeated', 'earned', 'built', 'scd', 'clearPaid', 'standT', 'standUsed', 'soulHeal', 'dotMul']) game[k] = G[k];
  game.spawnQ = G.spawnQ;
  towers = G.towers; enemies = G.enemies; soldiers = G.hero ? [...G.soldiers, G.hero.unit] : G.soldiers;
}
function engineStep(dt) {
  eAcc += dt;
  while (eAcc >= EDT - 1e-9) {
    eAcc -= EDT;
    const hero = G.hero?.unit, heroHp = hero?.hp;
    for (const ev of eTick(G, eIn.splice(0))) engineEvent(ev);
    if (G.hero?.key === 'aldric' && hero === G.hero.unit && hero.hp < heroHp) FLAT.aldricHurt(hero, G.time);
  }
  engineSync();
}
function engineEvent(ev) {
  FLAT.event(ev, G.time);
  switch (ev.t) {
    case 'spawn': wantedSeen(ev.e.type); break;
    case 'kill': if (ev.e.type === 'boss') msg('The Warlord has fallen!'); break;
    case 'gate': game.hp = G.hp; if (G.hp > 0 && ev.e.type === 'boss') msg('The Warlord smashed the gate!'); break;
    case 'castleFalls': castleFalls(); break;
    case 'victory': victory(); break;
    case 'lastStand': msg('Last Stand! Every tower fires 30% faster for 10 s'); break;
    case 'wave': waveMsg(ev.n, ev.bosses); wantedWave(); break;
    case 'cleared': msg(`Wave ${ev.n} cleared  +${ev.bonus} gold`); break;
    case 'roar': msg('Gruk roars! Boar Riders charge ahead.'); break;
    case 'stomp': if (ev.towers.length) msg(`Gruk's stomp stunned ${ev.towers.length} tower${ev.towers.length > 1 ? 's' : ''}!`); break;
    case 'heroCast': msg(HERO_ABILITIES[ev.k].name); abToast(ev.k); break;
    case 'heroMoveBlocked': msg(ev.why === 'shield' ? 'Aldric holds still behind Shield Wall' : 'No walkable route there'); break;
    case 'build': msg(`Built ${TT[ev.tower.type].name}`); break;
    case 'wideFormation': msg(ev.tower.wideFormation === 1 ? 'Wide Formation recruited a third archer' : `Wide Formation reached rank ${ev.tower.wideFormation}`); break;
    case 'upgrade': case 'specialise': { const t = ev.tower;
      msg(ev.t === 'specialise' ? `${TT[t.type].name} became a ${SPEC[t.type][t.spec].name}` : t.spec ? `${SPEC[t.type][t.spec].name} reached rank ${t.rank}` : `${TT[t.type].name} upgraded to Lv ${t.lvl}`);
      if (ui.sel === t) { TR.cache = ''; renderRing(true); } break; }
    case 'sell': msg(`Sold ${TT[ev.tower.type].name} for ${ev.refund} gold`); break;
    case 'planted': msg(`A sapper knocked out your ${TT[ev.tower.type].name}!`); break;
    case 'cast': castMsg(ev.k, ev.at); break;
  }
}
function castMsg(k, q) {
  if (k === 'militia') msg('Militia called: two militiamen hold the road for 12 s');
  else if (k === 'catapult') msg('Catapults loading: boulders land in 3 s');
  else if (k === 'nova') { const r = SPELLS.nova.r, n = G.enemies.filter(e => e.alive && !e.def.air && rangeDist2(e, q) <= r * r).length;
    msg(n ? `Frost Nova froze ${n} ${n === 1 ? 'enemy' : 'enemies'}` : 'Frost Nova'); }
}
const towerStat = t => eTowerStats(G, t);

// ================================================================ player mode
const $ = id => document.getElementById(id);
const ui = { sel: null, spot: null, pick: null, ghost: null, endShown: false, ptrType: 'mouse', openT: 0 };
const fresh = () => performance.now() - ui.openT < 450; // ignore the click a touch-tap fires right after opening a menu

// --- rings flat.js draws on the ground: range, the mortar's dead zone, spell aim, the picked unit, the rally flag
const ring = color => ({ visible: false, x: 0, z: 0, r: 1, color });
const rangeG = ring('#fff6c8'), deadG = ring('#ff785b'), spellRing = ring('#ffffff'), eRing = ring('#ff5a4a'), rallyGhost = ring('#4ad05a');
const putRing = (o, x, z, r, color) => { o.visible = true; o.x = x; o.z = z; o.r = r; if (color) o.color = color; };
function showRange(x, z, r, dead = 0) { putRing(rangeG, x, z, r); deadG.visible = dead > 0; if (dead) putRing(deadG, x, z, dead); }

// --- the overhead view: a straight-down camera over the map, panned and zoomed
const flatView = { x: 0, z: 0, zoom: 1, half: 16 };
function camHome() { Object.assign(flatView, { x: 0, z: 0, zoom: 1 }); flatCam(); }
// The scale at zoom 1, in screen pixels a tile: the whole board fits the window, but never smaller than units can be
// clicked (a small window crops and pans) or larger than the painting's own detail (a big screen shows more scenery).
const TILE_PX_MIN = 17, TILE_PX_MAX = 53; // the painted plates are 42.5px a tile; allow 1.25× before it blurs
const baseTilePx = () => clamp(Math.min(innerHeight / H, innerWidth / W) / 1.02, TILE_PX_MIN, TILE_PX_MAX);
// How far the view may move from the map's centre at a zoom (it stops short of the edges).
function flatLimits(zoom) {
  const aspect = innerWidth / innerHeight, halfHeight = innerHeight / 2 / baseTilePx() / zoom;
  return { halfHeight, limitX: Math.max(4, W / 2 - halfHeight * aspect * .65), limitZ: Math.max(4, H / 2 - halfHeight * .65) };
}
function flatCam() {
  const { halfHeight, limitX, limitZ } = flatLimits(flatView.zoom);
  flatView.half = halfHeight;
  flatView.x = clamp(flatView.x, -limitX, limitX);
  flatView.z = clamp(flatView.z, -limitZ, limitZ);
}
// world (x, z) to screen pixels, and back
const pxPerTile = () => innerHeight / 2 / flatView.half;
const flatXY = (x, z) => { const k = pxPerTile(); return [innerWidth / 2 + (x - flatView.x) * k, innerHeight / 2 + (z - flatView.z) * k]; };
function groundAt(x, y, out = { x: 0, z: 0 }) { const k = pxPerTile(); out.x = flatView.x + (x - innerWidth / 2) / k; out.z = flatView.z + (y - innerHeight / 2) / k; return out; }
// drag moves the map so the ground under the finger stays under the finger
function grabPan(x0, y0, x1, y1) {
  const k = pxPerTile(), dx = (x0 - x1) / k, dz = (y0 - y1) / k;
  if (Math.hypot(dx, dz) > 20) return;
  flatView.x += dx; flatView.z += dz; flatCam();
}
function zoomFlat(factor, x, y) {
  const before = flatView.zoom;
  flatView.zoom = clamp(before * factor, 1, 1.8);
  const shift = (1 / before - 1 / flatView.zoom) / baseTilePx();
  flatView.x += (x - innerWidth / 2) * shift;
  flatView.z += (y - innerHeight / 2) * shift;
  flatCam();
}

// --- pointer input
const ptrs = new Map(); let gest = null;
cvs.addEventListener('contextmenu', e => e.preventDefault());
const pinchInfo = () => { const [a, b] = [...ptrs.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
cvs.addEventListener('pointerdown', e => {
  if (tutor.pan) return; // the tutorial owns the view through the return glide
  try { cvs.setPointerCapture(e.pointerId); } catch (_) {}
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), type: e.pointerType });
  if (ptrs.size === 1) gest = { tap: true };
  else if (gest) { gest.tap = false; if (ptrs.size === 2) gest.pinch = pinchInfo(); }
});
cvs.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const px = p.x, py = p.y; p.x = e.clientX; p.y = e.clientY;
  if (game.mode !== 'play' || !gest || tutor.pan) return;
  if (ptrs.size === 1) {
    if (gest.tap && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) { gest.tap = false; grabPan(p.sx, p.sy, e.clientX, e.clientY); return; }
    if (!gest.tap) grabPan(px, py, e.clientX, e.clientY);
  } else if (ptrs.size === 2 && gest.pinch) {
    const n = pinchInfo(), o = gest.pinch;
    zoomFlat(n.d / o.d, o.mx, o.my);
    grabPan(o.mx, o.my, n.mx, n.my);
    gest.pinch = n;
  }
});
function endPtr(e) {
  const p = ptrs.get(e.pointerId); if (!p) return;
  ptrs.delete(e.pointerId);
  if (ptrs.size === 1 && gest) gest.pinch = null;
  if (e.type === 'pointerup' && !tutor.pan && gest && gest.tap && ptrs.size === 0 && performance.now() - p.t < 600) handleTap(e.clientX, e.clientY, p.type);
  if (!ptrs.size) gest = null;
}
cvs.addEventListener('pointerup', endPtr); cvs.addEventListener('pointercancel', endPtr);
// scroll zooms toward the point under the cursor
cvs.addEventListener('wheel', e => {
  if (game.mode !== 'play') return; e.preventDefault();
  if (!tutor.pan) zoomFlat(Math.exp(-e.deltaY * .0012), e.clientX, e.clientY);
}, { passive: false });
addEventListener('keydown', e => {
  if (!$('book').hidden) { if (e.code === 'Escape') closeBook(); return; }
  if (!$('brief').hidden) { if (e.code === 'Escape') $('brief').hidden = true; return; }
  if (game.mode !== 'play') return;
  if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); togglePause(); }
  // Esc first closes an open menu or selection, otherwise it opens (or closes) the pause menu
  if (e.code === 'Escape') { if (!game.paused && (ui.sel || ui.spot || ui.spell || ui.heroAim || ui.rally || ui.enemy || ui.soldier)) closeMenus(); else togglePause(); }
});

// ================================================================ spells: Militia Call and Catapult Barrage (from 1-2), Frost Nova (from 3-1)
// painted spell art (src/art/spells/<key>.webp)
const SPELL_ART = Object.fromEntries(Object.entries(import.meta.glob('./art/spells/*.webp', { eager: true, import: 'default' })).map(([p, url]) => [p.split('/').pop().slice(0, -5), url]));
// where a spell lands: militia snaps to the nearest road, the others hit any ground on the map
function spellSpot(k, x, y) {
  const p = groundAt(x, y);
  return engineSpellSpot(G, k, p.x, p.z);
}
function spellHover(x, y) {
  const k = ui.spell; if (!k) { spellRing.visible = false; return; }
  const q = spellSpot(k, x, y); if (!q) { spellRing.visible = false; return; }
  putRing(spellRing, q.x, q.z, SPELLS[k].r, hx(SPELLS[k].col));
}
function castSpell(k, q) { eIn.push({ do: 'cast', k, x: q.x, z: q.z }); } // the engine casts it next step
function renderSpells() {
  const ks = game.spells || [];
  $('spells').innerHTML = ks.map((k, i) => `<button type="button" id="sp-${k}" class="sp${ui.spell === k ? ' on' : ''}" data-k="${k}" aria-label="${SPELLS[k].name}: ${SPELLS[k].desc} Key ${i + 1}"><img src="${SPELL_ART[k]}" alt="" draggable="false"><span class="sp-n">${SPELLS[k].name}</span><span class="sp-t"></span><kbd>${i + 1}</kbd></button>`).join('');
}
// the bar shows in a played battle, except Millbrook, which teaches no spells; each button's dial sweeps away as it recharges (none before wave 1)
function updateSpellBar() {
  const bar = $('spells');
  bar.hidden = !(game.spells && game.spells.length) || tutorOn() || document.body.classList.contains('fields-intro') || $('ctrl').hidden || game.mode !== 'play' || game.state !== 'play';
  if (bar.hidden) return;
  for (const k of game.spells) {
    const b = $('sp-' + k); if (!b) continue;
    const left = game.scd[k] || 0, wait = game.wave < 1;
    b.style.setProperty('--p', wait ? '100%' : (left / SPELLS[k].cd * 100).toFixed(1) + '%');
    b.classList.toggle('cool', left > 0 || wait);
    b.querySelector('.sp-t').textContent = wait || left <= 0 ? '' : Math.ceil(left);
  }
}
// hovering a spell shows what it does (mouse only; touch taps cast)
function spellTip(b) {
  const k = b.dataset.k, S = SPELLS[k], left = game.scd[k] || 0;
  const sub = game.wave < 1 ? 'Ready once the first wave is called' : left > 0 ? `Ready in ${Math.ceil(left)} s` : 'Ready';
  tipEl.innerHTML = tipHTML({ title: S.name, col: hx(S.col), sub, body: S.desc, foot: `Recharges in ${S.cd} s · key ${(game.spells || []).indexOf(k) + 1}` }); tipEl.hidden = false;
  const r = b.getBoundingClientRect(); placeTip(r.left + r.width / 2, r.top, 10);
}
$('spells').addEventListener('pointerover', e => { const b = e.target.closest('.sp'); if (b && e.pointerType === 'mouse' && !ui.spot && !ui.sel) spellTip(b); });
$('spells').addEventListener('pointerout', e => { if (!e.relatedTarget?.closest?.('.sp') && !ui.spot && !ui.sel) tipEl.hidden = true; });
function pickSpell(k) {
  if (game.mode !== 'play' || game.state !== 'play' || tutorOn() || document.body.classList.contains('fields-intro') || talk.id || notice.open || wanted.open || !(game.spells || []).includes(k)) return;
  if (game.wave < 1) { msg('Spells are ready once you call the first wave'); return; }
  if ((game.scd[k] || 0) > 0) { msg(`${SPELLS[k].name} is ready in ${Math.ceil(game.scd[k])} s`); return; }
  if (ui.spell === k) { ui.spell = null; spellRing.visible = false; renderSpells(); return; }
  closeMenus(); ui.spell = k; renderSpells();
  msg(k === 'militia' ? 'Tap the road to call the militia' : `Tap the map to cast ${SPELLS[k].name}`);
}
$('spells').addEventListener('click', e => { const b = e.target.closest('.sp'); if (b) pickSpell(b.dataset.k); });
cvs.addEventListener('pointermove', e => { if (ui.spell && e.pointerType === 'mouse') spellHover(e.clientX, e.clientY); });
addEventListener('keydown', e => { if (game.mode !== 'play' || !$('book').hidden || !$('skills').hidden) return; const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (n >= 0 && game.spells && game.spells[n]) pickSpell(game.spells[n]); });

// --- tapping the world
function rallyPick(t, x, y) {
  const p = groundAt(x, y);
  return { p, best: engineRallyPick(G, t, p.x, p.z) };
}
function rallyHover(x, y) {
  const t = ui.rally; if (!t) { rallyGhost.visible = false; return; }
  const { p, best } = rallyPick(t, x, y), q = best || p;
  putRing(rallyGhost, q.x, q.z, .42, best ? (best.over ? '#4aa8ff' : '#4ad05a') : '#e04a3a');
}
cvs.addEventListener('pointermove', e => { if (ui.rally && e.pointerType === 'mouse') rallyHover(e.clientX, e.clientY); });
function handleTap(x, y, type) {
  if (game.mode !== 'play' || game.state !== 'play') return;
  ui.ptrType = type;
  if (ui.heroAim) { finishHeroAim(x, y); return; }
  if (ui.spell) { const k = ui.spell, q = spellSpot(k, x, y); ui.spell = null; spellRing.visible = false; if (q) castSpell(k, q); else { msg(k === 'militia' ? 'Militia need a spot on or near the road' : 'Tap the map to aim'); renderSpells(); } return; }
  if (ui.rally) {
    const t = ui.rally, { best } = rallyPick(t, x, y);
    closeMenus();
    if (best) { eIn.push({ do: 'rally', tower: t.id, x: best.x, z: best.z }); return; }
    else msg('Pick a spot on the road within 3 tiles of the barracks');
    return;
  }
  const r = FLAT.pick(x, y);
  if (r && G.hero && r === G.hero.unit) { pickHeroAction('move'); return; }
  if (r && towers.includes(r)) { if (tutorBlocksBuild(spots[r.plot], tutor.step?.build)) return; selectTower(r); return; } // the tutor locks towers too
  if (r && soldiers.includes(r)) { selectSoldier(r); return; }
  if (r && enemies.includes(r)) { selectEnemy(r); return; }
  const p = groundAt(x, y);
  const s = spots.find(s => Math.abs(p.x - s.x) <= 1 && Math.abs(p.z - s.z) <= .9);
  if (s) {
    if (tutorBlocksBuild(s, tutor.step?.build)) return;
    const t2 = towers.find(t => spots[t.plot] === s);
    if (t2) { selectTower(t2); return; }
    if (ui.spot === s) closeMenus(); else openBuild(s);
    return;
  }
  closeMenus();
}

// --- icons and the parchment tooltip shared by both ring menus
const IC = {
  bow: '<path d="M6 3c7 3 7 15 0 18"/><path d="M6 3v18"/><path d="M3 12h16M16 9l3 3-3 3"/>',
  volley: '<path d="M3 6h14M14 3l3 3-3 3M3 12h16M16 9l3 3-3 3M3 18h14M14 15l3 3-3 3"/>',
  bomb: '<circle cx="11" cy="14" r="7"/><path d="M15 8l3-3M18 2v2M22 6h-2"/>',
  mortar: '<circle cx="12" cy="15" r="5"/><path d="M12 10V3M8 6l4-4 4 4M4 22h16"/>',
  scatter: '<path d="M3 12h6M9 12l12-7M9 12h12M9 12l12 7"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  field: '<path d="M12 4v12M7 7l10 6M7 13l10-6"/><ellipse cx="12" cy="18" rx="10" ry="3.5"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  storm: '<path d="M10 2 4 12h5l-1 7 6-9H9zM19 7l-3 5h3l-1 4"/>',
  beam: '<circle cx="7" cy="12" r="4"/><path d="M11 12h11M11 9l9-3M11 15l9 3"/>',
  flame: '<path d="M12 22c-4 0-7-3-7-7 0-5 5-7 5-12 3 2 4 5 3 8 2-1 3-3 3-4 2 2 3 5 3 8 0 4-3 7-7 7z"/>',
  fireline: '<path d="M8 15c-2 0-3-1.5-3-3 0-2.5 2-3.5 2-6 2 1.5 3 3.5 2.5 5M3 21h18M15 17c-1.5 0-2.5-1-2.5-2.5 0-2 1.5-3 1.5-5 1.5 1 2.5 3 2 4.5"/>',
  inferno: '<path d="M12 22c-4 0-7-3-7-7 0-5 5-7 5-12 3 2 4 5 3 8 2-1 3-3 3-4 2 2 3 5 3 8 0 4-3 7-7 7z"/><path d="M1 7l3 2M23 7l-3 2"/>',
  up: '<path d="M12 19V6M6 12l6-6 6 6"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.5h-3a1.8 1.8 0 0 0 0 3.5h4"/>',
  aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  dmg: '<path d="M20 4 9 15M14 4h6v6M7 13l4 4M5 19l2-2"/>',
  rng: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>',
  spd: '<path d="M6 3h12M6 21h12M7 3v2a5 5 0 0 0 10 0V3M7 21v-2a5 5 0 0 1 10 0v2"/>',
  max: '<path d="M12 2l3 6.6 7.1.7-5.4 4.8 1.6 7L12 17.5 5.7 21.1l1.6-7L2 9.3l7.1-.7z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  helm: '<path d="M5 20v-8a7 7 0 0 1 14 0v8"/><path d="M5 14h14M12 5v15M9 17h6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  flag: '<path d="M5 22V3M5 4h12l-3 4 3 4H5"/>',
  drum: '<ellipse cx="12" cy="9" rx="8" ry="3.2"/><path d="M4 9v7c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V9M4 12l4 6M20 12l-4 6M12 12.2v7M9 3l3 5M15 3l-3 5"/>',
  horn: '<path d="M3 8c3 0 5 3 8 3h6l3-4v10l-3-4h-6c-3 0-5 3-8 3z"/><path d="M20 7c1 1.5 1 8.5 0 10"/>',
  hex: '<path d="M12 2l8.5 5v10L12 22l-8.5-5V7z"/><circle cx="12" cy="12" r="3"/><path d="M12 6v3M12 15v3"/>',
};
// painted round badges (src/art/badges): actions by key, specialisations by their name ("Siege Mortar" → siege-mortar)
const BADGE = Object.fromEntries(Object.entries(import.meta.glob(['./art/badges/*.webp', '!./art/badges/hero-aldric.webp'], { eager: true, import: 'default' })).map(([p, url]) => [p.split('/').pop().slice(0, -5), url]));
const badge = n => `<img src="${BADGE[n]}" alt="" draggable="false">`;
const specBadge = name => badge(name.toLowerCase().replace(/ /g, '-'));
const hx = c => '#' + c.toString(16).padStart(6, '0');
const TCOL = { arrow: '#2f5a22', cannon: '#3a3f4a', frost: '#1f6a8a', tesla: '#5a3aa0', flame: '#a8401a', barracks: '#2a4a8a', drum: '#a8341a' };
const svg = (n, s = 28, w = 2.4) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const MODES = ['first', 'last', 'strong', 'close'], MODEN = { first: 'First', last: 'Last', strong: 'Strongest', close: 'Closest' };
const MODED = { first: 'the enemy furthest along the road', last: 'the enemy furthest back', strong: 'the enemy with the most health', close: 'the nearest enemy' };
const starRow = (n, c) => [0, 1, 2].map(i => `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC.max.match(/d="([^"]+)"/)[1]}" fill="${i < n ? c : '#4a3a2a'}" stroke="#2e1b0d" stroke-width="1.8"/></svg>`).join('');
const tipEl = $('ttip');
// stats as three parchment tiles: current value, and the next value in green when an upgrade is hovered
/** Rally the Line's banner speeds up an attacking tower within its radius: the share it adds, or 0. */
const rallyBoost = t => t && G?.hero && t.type !== 'barracks' && t.type !== 'drum' ? bannerHaste(G, t, HERO_ABILITIES['rally-the-line'].boost) - 1 : 0;
function statTiles(type, a, b, bo) {
  const hs = !b && bo && type !== 'drum' ? bo.haste || 0 : 0, rb = !b && bo && type !== 'barracks' && type !== 'drum' ? bo.rngB || 0 : 0;
  const ry = !b ? rallyBoost(bo) : 0; // the War Drum speeds the tower's clock and Rally its cooldown, so they multiply
  if (hs || ry) a = Object.assign({}, a, { rate: a.rate / (1 + hs) / (1 + ry) });
  const x = b || a, f = type === 'drum' ? [['Fire rate', 'spd', v => '+' + dpct(v.haste)], ['Radius', 'rng', v => reach(v.range).toFixed(1)], ...(x.rngB ? [['Tower range', 'rng', v => '+' + dpct(v.rngB || 0)]] : x.hex ? [['Damage taken', 'dmg', v => '+' + dpct(v.hex || 0)]] : [])] : type === 'barracks' ? [['Health', 'max', v => Math.round(v.hp)], ['Damage', 'dmg', v => r1(v.dmg)], ['Radius', 'rng', v => reach(v.range).toFixed(1)]] : [[type === 'flame' ? 'Dmg / tick' : 'Damage', 'dmg', v => r1(v.dmg)], ['Range', 'rng', v => reach(v.range).toFixed(1)], ['Fires every', 'spd', v => v.rate.toFixed(2) + 's']];
  const worse = (ic, x, y) => { const p = v => parseFloat(String(v).replace('+', '')), d = p(y) - p(x); return ic === 'spd' && type !== 'drum' ? d > 0 : d < 0; }; // fire interval: lower is better
  return `<div class="tst">${f.map(([lab, ic, fn]) => `<div${(ic === 'spd' && (hs || ry)) || (ic === 'rng' && rb) ? ` class="bst" title="Boosted by ${ic === 'spd' && ry ? (hs ? 'a War Drum and Rally the Line' : 'Rally the Line') : 'a War Drum'}"` : ''}><span class="ti">${svg(ic, 20)}</span><b>${fn(a)}</b>${b ? `<em${worse(ic, fn(a), fn(b)) ? ' class="dn"' : ''}>&rarr; ${fn(b)}</em>` : ''}<small>${lab}</small></div>`).join('')}</div>`;
}
function tipHTML({ title, col = '#3b2412', price, poor, sub, body, stats, foot }) {
  return `<div class="th"><b style="color:${col}">${title}</b>${price != null ? `<span class="tag${poor ? ' poor' : ''}">${price}</span>` : ''}</div>${sub ? `<div class="tsub">${sub}</div>` : ''}${stats || ''}${body ? `<p>${body}</p>` : ''}${foot ? `<div class="tft">${foot}</div>` : ''}`;
}
const dtFoot = type => type === 'drum' ? `<span class="dt" style="background:${DCOL.sup}">Support</span> Boosts towers in its radius` : `<span class="dt" style="background:${DCOL[DTYPE[type]]}">${DNAME[DTYPE[type]]}</span> ${TT[type].air ? 'Hits ground and air' : 'Ground only'}`;
function placeTip(cx, cy, above, below = 120) {
  const w = innerWidth, h = innerHeight, th = tipEl.offsetHeight, tw = tipEl.offsetWidth;
  let top = cy - above - th; if (top < 8) top = Math.min(h - th - 8, cy + below);
  tipEl.style.left = clamp(cx - tw / 2, 8, w - tw - 8) + 'px'; tipEl.style.top = top + 'px';
}

// --- build ring: round buttons around an empty plot
const ringEl = $('ring');
ringEl.innerHTML = TYPES.map(t => `<button class="rb bd" data-t="${t}" style="--c:${hx(TT[t].col)}" aria-label="${TT[t].name}, ${TT[t].cost} gold">${badge('tower-' + t)}</button><span class="tag" data-tag="${t}">${TT[t].cost}</span>`).join('') + `<button class="rb x" aria-label="Close">${svg('x', 18, 3)}</button>`;
const ringBtns = [...ringEl.querySelectorAll('button[data-t]')];
ringBtns.forEach((b, i) => {
  const a = -Math.PI / 2 + i * Math.PI * 2 / TYPES.length, x = Math.cos(a) * 96, y = Math.sin(a) * 96;
  b.style.left = x + 'px'; b.style.top = y + 'px';
  const tg = ringEl.querySelector(`[data-tag="${b.dataset.t}"]`); tg.style.left = x + 'px'; tg.style.top = (y + 30) + 'px';
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') preview(b.dataset.t); });
  b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && ui.pick === b.dataset.t) preview(null); });
  b.addEventListener('pointerdown', e => { ui.ptrType = e.pointerType; });
  b.addEventListener('click', () => {
    if (fresh()) return;
    const t = b.dataset.t;
    if (ui.ptrType === 'mouse' || ui.pick === t) buildHere(t); else preview(t);
  });
});
ringEl.querySelector('.x').addEventListener('click', () => { if (!fresh()) closeMenus(); });
function layoutRing() {
  const ok = (game.gate || UNLOCKS[4]).towers.filter(t => !tutorOn() || t === 'arrow' || (t === 'cannon' && tutorKnows('mill.cannon'))), vis = ringBtns.filter(b => ok.includes(b.dataset.t));
  ringBtns.forEach(b => { const on = ok.includes(b.dataset.t); b.hidden = !on; ringEl.querySelector(`[data-tag="${b.dataset.t}"]`).hidden = !on; });
  vis.forEach((b, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / vis.length, x = Math.cos(a) * 96, y = Math.sin(a) * 96; b.style.left = x + 'px'; b.style.top = y + 'px'; const tg = ringEl.querySelector(`[data-tag="${b.dataset.t}"]`); tg.style.left = x + 'px'; tg.style.top = (y + 30) + 'px'; });
}
function openBuild(s) {
  layoutRing();
  closeMenus(); ui.spot = s; ringEl.hidden = false; ui.openT = performance.now();
  if (ui.ptrType !== 'mouse') preview(null);
}
function preview(type) {
  ui.pick = type;
  ringBtns.forEach(b => b.classList.toggle('sel', b.dataset.t === type));
  if (!type || !ui.spot) { rangeG.visible = deadG.visible = false; tipEl.hidden = true; return; }
  showRange(ui.spot.x, ui.spot.z, tStat(type, 1).range);
  const d = TT[type];
  tipEl.innerHTML = tipHTML({ title: d.name, col: TCOL[type], price: d.cost, poor: game.gold < d.cost, stats: statTiles(type, tStat(type, 1)), body: TINFO[type].desc + (ui.ptrType !== 'mouse' ? ' <b>Tap again to build.</b>' : ''), foot: dtFoot(type) });
  tipEl.hidden = false;
}
function buildHere(type) {
  const s = ui.spot; if (!s) return;
  if (tutorBlocksBuild(s, type)) return;
  const cost = TT[type].cost;
  if (game.gold < cost) { msg(`Not enough gold for ${TT[type].name} (${cost})`); return; }
  eIn.push({ do: 'build', type, plot: spots.indexOf(s) }); closeMenus(); // the tower appears on the engine's next step
}

// --- tower ring: upgrade / specialisations on top, aim left, sell right, rank stars below
const tringEl = $('tring');
const RPOS = { specA: [-84, -100], specB: [84, -100], up: [0, -116], wide: [84, -100], aim: [-112, 6], sell: [112, 6] };
tringEl.innerHTML = Object.entries(RPOS).map(([k, [x, y]]) => `<button class="rb ${k}" data-k="${k}" style="left:${x}px;top:${y}px"></button><span class="tag ${k === 'aim' || k === 'sell' ? 'dark' : ''}" data-tag="${k}" style="left:${x}px;top:${y + (k === 'aim' || k === 'sell' ? 26 : 33)}px"></span>`).join('') + '<div class="rstars" id="rstars"></div>';
const TR = { hover: null, armed: null, cache: '' };
const trBtn = k => tringEl.querySelector(`[data-k="${k}"]`), trTag = k => tringEl.querySelector(`[data-tag="${k}"]`);
function towerActs(t) {
  const g = game.gate || UNLOCKS[2], choose = t.lvl === 3 && !t.spec && g.spec, max = !choose && (t.spec ? t.rank >= 3 : t.lvl >= g.max);
  const upCostNow = choose || max ? 0 : t.spec ? rankCost(t.type, t.spec, t.rank + 1) : upCost(t);
  return { choose, max, upCostNow, refund: Math.round(t.spend * sellRate()) };
}
function selectTower(t) {
  closeMenus(); ui.sel = t; tringEl.hidden = false; ui.openT = performance.now();
  TR.hover = TR.armed = null; renderRing(true);
}
function renderRing(force) {
  const t = ui.sel; if (!t) return;
  const A = towerActs(t), focus = TR.armed || TR.hover;
  const volley = t.type === 'arrow' && t.spec === 'b', wideCost = wideFormationNextCost(t);
  const key = `${tutorKnows('mill.cannon')}${tutorUpgradeOpen(t)}|${t.haste}|${rallyBoost(t)}|${t.rngB}|${t.lvl}|${t.spec}|${t.rank}|${t.mode}|${focus}|${TR.armed}|${game.gold >= A.upCostNow}|${game.gold >= SPEC[t.type].a.cost}|${game.gold >= SPEC[t.type].b.cost}|${t.wideFormation}|${game.gold >= wideCost}|${A.refund}`;
  // range ring previews the next range while an upgrade is focused
  let nextSt = null;
  if (focus === 'up' && !A.max) nextSt = t.spec ? specStat(t.type, t.spec, t.rank + 1) : tStat(t.type, t.lvl + 1);
  if (focus === 'specA' || focus === 'specB') nextSt = specStat(t.type, focus === 'specA' ? 'a' : 'b', 1);
  const deadNow = t.type === 'cannon' && (focus === 'specA' || (t.spec === 'a' && focus !== 'specB')) ? mortarDead() : 0;
  const st = towerStat(t);
  if (t.type === 'barracks') showRange(t.rally.x, t.rally.z, (nextSt || st).range); else showRange(t.x, t.z, (nextSt || st).range, deadNow);
  if (!force && key === TR.cache) return; TR.cache = key;
  // buttons
  for (const k of ['specA', 'specB']) {
    const sk = k === 'specA' ? 'a' : 'b', d = SPEC[t.type][sk], b = trBtn(k), tg = trTag(k);
    b.hidden = tg.hidden = !A.choose;
    b.innerHTML = specBadge(d.name); b.classList.add('bd'); b.setAttribute('aria-label', `${d.name}, ${d.cost} gold`);
    b.classList.toggle('poor', game.gold < d.cost); b.classList.toggle('sel', TR.armed === k);
    tg.textContent = d.cost; tg.classList.toggle('poor', game.gold < d.cost);
  }
  const ub = trBtn('up'), ut = trTag('up');
  ub.hidden = ut.hidden = A.choose || !tutorUpgradeOpen(t);
  ub.innerHTML = A.max ? svg('max', 34, 2.8) : badge('action-upgrade'); ub.classList.toggle('bd', !A.max); ub.disabled = A.max;
  ub.classList.toggle('poor', !A.max && game.gold < A.upCostNow); ub.classList.toggle('sel', TR.armed === 'up');
  ub.setAttribute('aria-label', A.max ? 'Fully upgraded' : `Upgrade for ${A.upCostNow} gold`);
  ut.textContent = A.max ? 'MAX' : A.upCostNow; ut.classList.toggle('poor', !A.max && game.gold < A.upCostNow);
  const wb = trBtn('wide'), wt = trTag('wide');
  wb.hidden = wt.hidden = !volley;
  if (volley) {
    wb.innerHTML = specBadge('Volley');
    wb.classList.add('bd');
    wb.classList.toggle('poor', game.gold < wideCost); wb.classList.toggle('sel', TR.armed === 'wide');
    wb.setAttribute('aria-label', wideCost === undefined ? 'Wide Formation, max rank' : `Wide Formation rank ${t.wideFormation + 1}, ${wideCost} gold`);
    wt.textContent = wideCost === undefined ? 'Wide Formation · MAX' : `Wide Formation · ${wideCost}g`;
    wt.classList.toggle('poor', game.gold < wideCost);
  }
  const ab = trBtn('aim'); ab.innerHTML = badge('action-targeting'); ab.classList.add('bd'); ab.setAttribute('aria-label', `Aim: ${MODEN[t.mode]}`); trTag('aim').textContent = MODEN[t.mode];
  ab.hidden = trTag('aim').hidden = t.type === 'drum';
  if (t.type === 'barracks') { ab.innerHTML = badge('action-rally'); ab.setAttribute('aria-label', 'Move the rally point'); trTag('aim').textContent = 'Rally'; }
  const sb = trBtn('sell'); sb.innerHTML = badge('action-sell'); sb.classList.add('bd'); sb.classList.toggle('sel', TR.armed === 'sell'); sb.setAttribute('aria-label', `Sell for ${A.refund} gold`); trTag('sell').textContent = '+' + A.refund;
  $('rstars').innerHTML = t.spec ? starRow(t.rank, '#d07aff') : starRow(t.lvl, '#f2c14e');
  $('rstars').setAttribute('aria-label', t.spec ? `Rank ${t.rank} of 3` : `Level ${t.lvl} of 3`);
  // tooltip
  const sname = t.spec ? SPEC[t.type][t.spec].name : TT[t.type].name, col = t.spec ? '#7a3aa0' : TCOL[t.type];
  let o;
  if (focus === 'up' && !A.max) o = { title: t.spec ? `Rank ${t.rank + 1}` : `Level ${t.lvl + 1}`, col: '#2f7a2a', price: A.upCostNow, poor: game.gold < A.upCostNow, stats: statTiles(t.type, st, nextSt), body: t.spec ? (RANKX[t.type][t.spec](t.rank + 1) || 'Stronger shots.') : NOTE[t.type](t.lvl + 1) };
  else if (focus === 'specA' || focus === 'specB') { const sk = focus === 'specA' ? 'a' : 'b', d = SPEC[t.type][sk]; o = { title: d.name, col: sk === 'a' ? '#2f5a22' : '#6a3a8a', price: d.cost, poor: game.gold < d.cost, stats: statTiles(t.type, st, nextSt), body: `${d.desc} Ranks 2 and 3 come after.` }; }
  else if (focus === 'wide' && volley) {
    const r = Math.min(t.wideFormation + 1, WIDE_FORMATION_DAMAGE.length);
    o = { title: WIDE_FORMATION.name, col, sub: `Rank ${r} of 3`, price: wideCost, poor: game.gold < wideCost,
      body: `${WIDE_FORMATION.text} Their arrow deals ${WIDE_FORMATION_DAMAGE[r - 1]}% of regular arrow damage.` };
  }
  else if (focus === 'sell') o = { title: 'Sell', col: '#8a2a22', price: '+' + A.refund, body: `Get back ${A.refund} gold, 70% of what you spent on it.` };
  else if (focus === 'aim' && t.type === 'barracks') o = t.spec === 'b' ? { title: 'Rally point', body: `Click, then tap within 3 tiles. On the road (green flag) the Rangers block; off the road (blue flag) they take Overwatch: shoot only, never block. Now: ${t.rally && t.rally.over ? 'Overwatch' : 'Blocking'}.` } : { title: 'Rally point', body: 'Click, then tap the road within 3 tiles of the barracks to move where your soldiers stand.' };
  else if (focus === 'aim') o = { title: `Aim: ${MODEN[t.mode]}`, body: `Shoots ${MODED[t.mode]} in range. Click to switch.` };
  else o = { title: sname, col, sub: t.spec ? `${TT[t.type].name} · rank ${t.rank} of 3` : `Level ${t.lvl} of 3`, stats: statTiles(t.type, st, null, t), body: (t.spec ? `${SPEC[t.type][t.spec].now} ${RANKX[t.type][t.spec](t.rank, t.wideFormation)}`.trim() : NOTE[t.type](t.lvl)) + (t.haste ? ` <b style="color:#2f7a2a">War Drum: ${t.type === 'barracks' ? 'soldiers return' : 'fires'} ${dpct(t.haste)} faster${t.rngB && t.type !== 'barracks' ? `, ${dpct(t.rngB)} more range` : ''}.</b>` : '') + (rallyBoost(t) ? ` <b style="color:#2f7a2a">Rally the Line: fires ${dpct(rallyBoost(t))} faster.</b>` : '') + (A.max && t.lvl < 3 || (t.lvl === 3 && !A.choose && !t.spec) ? ' <b>Further upgrades unlock as the campaign goes on.</b>' : ''), foot: dtFoot(t.type) };
  if (TR.armed && TR.armed !== 'aim' && !(focus === 'wide' && wideCost === undefined) && ui.ptrType !== 'mouse') o.body = (o.body || '') + ' <b>Tap again to confirm.</b>';
  tipEl.innerHTML = tipHTML(o); tipEl.hidden = false;
}
function ringAct(k) {
  const t = ui.sel; if (!t) return;
  if ((k === 'aim' || k === 'sell') && tutorBasicRing()) return;
  const A = towerActs(t);
  if (k === 'aim' && t.type === 'barracks') { closeMenus(); ui.rally = t; showRange(t.x, t.z, rallyRadius(t)); msg('Tap the road to set the rally point: green flag = a valid spot'); return; }
  // the action is an input; the engine updates the tower on its next step
  const id = t.id;
  if (k === 'aim') { eIn.push({ do: 'aim', tower: id }); t.mode = MODES[(MODES.indexOf(t.mode) + 1) % MODES.length]; }
  else if (k === 'sell') { eIn.push({ do: 'sell', tower: id }); closeMenus(); return; }
  else if (k === 'up') { if (!tutorUpgradeOpen(t)) return; if (A.max || game.gold < A.upCostNow) { if (!A.max) msg(`Not enough gold (${A.upCostNow})`); return; } eIn.push({ do: 'upgrade', tower: id }); }
  else if (k === 'wide') {
    const cost = wideFormationNextCost(t);
    if (cost !== undefined && game.gold < cost) { msg(`Not enough gold (${cost})`); return; }
    if (cost !== undefined) eIn.push({ do: 'wideFormation', tower: id });
  }
  else { const sk = k === 'specA' ? 'a' : 'b', d = SPEC[t.type][sk]; if (!A.choose || game.gold < d.cost) { msg(`Not enough gold for ${d.name} (${d.cost})`); return; } eIn.push({ do: 'specialise', tower: id, k: sk }); }
  TR.armed = null; renderRing(true);
}
tringEl.querySelectorAll('button[data-k]').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { TR.hover = k; renderRing(true); } });
  b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && TR.hover === k) { TR.hover = null; renderRing(true); } });
  b.addEventListener('pointerdown', e => { ui.ptrType = e.pointerType; });
  b.addEventListener('click', () => {
    if (fresh()) return;
    if (ui.ptrType !== 'mouse' && k !== 'aim' && TR.armed !== k) { TR.armed = k; renderRing(true); return; } // first tap explains, second tap buys
    ringAct(k);
  });
});

function closeMenus() {
  if (ui.heroAim) { ui.heroAim = null; spellRing.visible = false; }
  if (ui.spell) { ui.spell = null; spellRing.visible = false; renderSpells(); }
  rallyGhost.visible = false; ui.rally = null;
  ui.sel = ui.spot = ui.pick = null; TR.hover = TR.armed = null; TR.cache = '';
  ringEl.hidden = true; tringEl.hidden = true; tipEl.hidden = true; document.body.classList.remove('sel');
  if (typeof einfoEl !== 'undefined') { einfoEl.hidden = true; ui.enemy = null; ui.soldier = null; eRing.visible = false; } rangeG.visible = deadG.visible = false;
  ringBtns.forEach(b => b.classList.remove('sel'));
}

// --- wave controls
const DOT = { runner: '#6cbf4a', soldier: '#8a8f99', knight: '#dde0e6', shaman: '#4aaa6a', brute: '#a99bb4', golem: '#3ae0ff', flyer: '#7a3aa0', wraith: '#a8d8ff', boss: '#ffc830', rider: '#a0643a', gruk: '#6f9a4a', sapper: '#c8302a' };
const NAMES = { runner: ['goblin', 'goblins'], soldier: ['orc', 'orcs'], knight: ['knight', 'knights'], shaman: ['shaman', 'shamans'], brute: ['ogre', 'ogres'], golem: ['golem', 'golems'], flyer: ['bat', 'bats'], wraith: ['wraith', 'wraiths'], boss: ['Warlord', 'Warlords'], rider: ['boar rider', 'boar riders'], gruk: ['Gruk', 'Gruk'], sapper: ['sapper', 'sappers'] };
// One chip per enemy type in a wave: its art and how many, for the Send wave card and the lane icons' preview.
const waveChips = wc => Object.entries(wc).filter(([, c]) => c).map(([k, c]) => `<span title="${c} ${NAMES[k][c > 1 ? 1 : 0]}">${ALM_ART['e:' + k] ? `<img src="${ALM_ART['e:' + k]}" alt="">` : `<i style="background:${DOT[k]}"></i>`}×${c}</span>`).join('');
function sendWave(early) {
  if (game.mode !== 'play' || game.state !== 'play' || game.spawnQ.length || game.wave >= MAP.waves) return;
  if (roadBusy(G) || talk.id || notice.open || document.body.classList.contains('fields-intro')) return;
  const bonus = early && game.wave > 0 ? Math.max(0, Math.round(game.countdown * 2 * (skH('kingdom.early') ? 1.25 : 1))) : 0; // the engine pays it
  const skip = early && game.wave > 0 ? Math.max(0, game.countdown) : 0, cooling = skip >= 1 && Object.values(game.scd).some(v => v > 0);
  eIn.push({ do: 'callWave' });
  if (bonus) msg(`Wave ${game.wave + 1} sent early  +${bonus} gold${cooling ? `, spells ${Math.round(skip)} s closer` : ''}`);
}
function togglePause() {
  if (game.mode !== 'play' || game.state !== 'play') return;
  game.paused = !game.paused;
  if (game.paused) closeMenus();
}
// sync the pause card when a battle or overlay changes
const pauseEl = $('pausec');
function updatePauseCard() {
  const show = game.mode === 'play' && game.state === 'play' && game.paused && !$('ctrl').hidden && bookEl.hidden && $('skills').hidden;
  if (pauseEl.hidden === !show) return;
  pauseEl.hidden = !show;
  if (!show) return;
  $('pzName').textContent = MAP.name;
  $('pzDev').hidden = !loadSave().dev;
  $('dvWave').max = MAP.waves; $('dvWave').value = Math.min(MAP.waves, game.wave + 2);
  $('bresume').focus({ preventScroll: true });
}
// Testing tools in the pause menu (testing mode only): each queues an engine input and resumes the battle.
const devDo = input => { eIn.push(input); togglePause(); };
$('dvJump').addEventListener('click', () => devDo({ do: 'devWave', n: +$('dvWave').value || 1 }));
$('dvGold').addEventListener('click', () => devDo({ do: 'devGold', n: 1000 }));
$('dvWin').addEventListener('click', () => devDo({ do: 'devEnd', win: true }));
$('dvLose').addEventListener('click', () => devDo({ do: 'devEnd', win: false }));
$('bresume').addEventListener('click', togglePause);
$('brestart').addEventListener('click', () => startPlay(mapIdx));
$('bsend').addEventListener('click', () => sendWave(true));
$('bspeed').addEventListener('click', () => { game.speed = game.speed % 3 + 1; });
$('bpause').addEventListener('click', togglePause);
$('bview').addEventListener('click', () => { if (!tutor.pan) camHome(false); });
$('bquit').addEventListener('click', () => fadeTo(() => { resetGame('auto', 0); showWorld(); }));
let ctrlCache = '';
function updateCtrl() {
  const n = game.wave + 1, spawning = game.spawnQ.length > 0, done = game.wave >= MAP.waves;
  const cd = Math.ceil(Math.max(0, game.countdown)), bonus = Math.round(Math.max(0, game.countdown) * 2);
  const busy = !!G && roadBusy(G); // too many on the road to call the next wave (src/engine/game.ts)
  const noSpeed = game.mode === 'play' && MAP.key === 'mill' && !PN_DEV; // Millbrook has no speed button: it's taught later (localhost keeps it, for testing)
  if (noSpeed) game.speed = 1;
  const key = `${n}|${spawning}|${done}|${cd}|${game.speed}|${game.paused}|${game.state}|${busy}|${noSpeed}`;
  if (key === ctrlCache) return; ctrlCache = key;
  const send = $('bsend');
  send.classList.toggle('gone', spawning || busy); // shows only when a wave can be called
  if (spawning || busy) peek.flow = null;
  send.disabled = spawning || done || game.state !== 'play';
  if (done) { $('bsendl').textContent = 'Final wave'; $('bsends').textContent = 'Defeat every enemy to win'; $('bprev').innerHTML = ''; }
  else if (spawning) { $('bsendl').textContent = `Wave ${game.wave} marching`; $('bsends').textContent = `${game.spawnQ.length} still to come`; $('bprev').innerHTML = ''; }
  else {
    $('bsendl').textContent = n === 1 ? 'Start wave 1' : `Send wave ${n}`;
    $('bsends').textContent = n === 1 ? 'Build your defences, then start' : `+${bonus} gold early · starts in ${cd} s`;
    const wc = waveCounts(n);
    $('bprev').innerHTML = waveChips(wc);
  }
  $('bspeed').textContent = `${game.speed}×`; $('bspeed').hidden = noSpeed;
  $('bpause').innerHTML = game.paused ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>' : '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
  $('bpause').setAttribute('aria-label', game.paused ? 'Resume' : 'Pause');
}

// --- screens
const fadeTo = fn => { fadeEl.style.opacity = 1; setTimeout(() => { fn(); fadeEl.style.opacity = 0; }, 900); };
let playDiff = 1, playDmg = 1;
// Keep preview progress in this tab, including resets and tutorial acknowledgements.
const progressStore = () => previewKey ? sessionStorage : localStorage;
const PROG_KEY = 'voxelSiege.stars.v1';
function loadStars() { try { return JSON.parse(progressStore().getItem(PROG_KEY) || '{}') || {}; } catch (_) { return {}; } }
function saveStars(key, n) { try { const p = loadStars(); if ((p[key] || 0) < n) { p[key] = n; progressStore().setItem(PROG_KEY, JSON.stringify(p)); } } catch (_) {} if (SAVE_MEM && (SAVE_MEM.stars[key] || 0) < n) SAVE_MEM.stars[key] = n; cloudPush(); }
function showTitle() { $('titleHint').hidden = !Object.values(loadSave().stars || {}).some(Boolean); $('title').hidden = false; $('ctrl').hidden = true; hideEnd(); }
function startPlay(i = mapIdx) { fadeTo(() => { hideWorld(); $('brief').hidden = true; $('title').hidden = true; $('ctrl').hidden = false; resetGame('play', i); }); }
$('bplay').addEventListener('click', showWorld);
if (import.meta.env.DEV) {
  const workshop = document.createElement('a');
  workshop.href = '/mockups/';
  workshop.className = 't-workshop';
  workshop.textContent = 'Asset Workshop';
  $('tnotes').after(workshop);
}
$('bretry').addEventListener('click', () => startPlay(mapIdx));
$('bnext').addEventListener('click', () => fadeTo(() => { resetGame('auto', 0); showWorld(); }));
$('btitle').addEventListener('click', () => fadeTo(() => { resetGame('auto', 0); showWorld(); }));
function showEnd() {
  ui.endShown = true; closeMenus();
  const won = game.state === 'victory';
  $('etitle').textContent = won ? 'Victory' : 'Defeat';
  $('etitle').classList.toggle('lost', !won);
  const hf = game.hp / (game.maxHp || 100), stars = won ? (hf > .8 ? 3 : hf > .4 ? 2 : 1) : 0;
  let rec = null;
  if (won) { saveStars(MAP.key, stars); if (game.mode === 'play') rec = recordWin(MAP.key, game.diffI ?? 1, stars); }
  const dI = game.diffI ?? 1;
  // stars are red wax seals stamped one by one; an unearned one is an empty ink outline
  $('estars').innerHTML = won ? [0, 1, 2].map(k => `<span class="seal${k < stars ? '' : ' off'}" role="img" aria-label="${k < stars ? 'star' : 'no star'}">${k < stars ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.2L12 18l-6.4 3.5 1.4-7.2-5.3-5 7.2-.9z"/></svg>' : ''}</span>`).join('') : '';
  $('ekick').textContent = `${MAP.name} · ${DIFFS[dI].name}`;
  const eb = $('ebonus');
  eb.innerHTML = rec ? `${rec.gained ? ` <b>+${rec.gained} star${rec.gained > 1 ? 's' : ''}</b>` : ' <span class="eb-m">No new stars: your best here is ' + rec.best + '</span>'}${rec.bounty ? ` <span class="eb-new">First clear</span> <b>+${rec.bounty} skill point${rec.bounty > 1 ? 's' : ''}</b>` : ''}` : '';
  eb.hidden = !rec;
  const outcome = game.mode === 'play' && LEVELS[camp.level]?.map === MAP.key ? LEVELS[camp.level].victory : null;
  $('ecampaign').textContent = won ? outcome || '' : '';
  $('ecampaign').hidden = !won || !outcome;
  $('esub').textContent = won ? `All ${MAP.waves} waves repelled with ${Math.ceil(game.hp)} castle health left.` : `The castle fell on wave ${game.wave} of ${MAP.waves}.`;
  $('bnext').hidden = !won; $('bnext').textContent = 'Continue';
  $('btitle').hidden = won; $('btitle').textContent = 'World map';
  $('bretry').textContent = won ? 'Replay' : 'Retry';
  $('bretry').classList.toggle('primary', !won);
  const st = [['Waves reached', `${game.wave} / ${MAP.waves}`], ['Enemies defeated', game.defeated], ['Towers built', game.built], ['Gold earned', game.earned]];
  $('estats').innerHTML = st.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('');
  renderHeroPicker('retryHeroes'); if (won) $('retryHeroes').hidden = true; // swap heroes for a retry; after a win the next briefing has its own picker
  $('end').hidden = false; $('ctrl').hidden = true;
}
function recordWin(key, dI, stars) {
  const s = loadSave(), t = trackOf(s, key).slice(), prev = t[dI], first = !t[dI];
  t[dI] = Math.max(t[dI], stars); s.sd[key] = t;
  let bounty = 0; if (first && BOUNTY[dI]) { const c = (s.claims[key] || [0, 0, 0]).slice(); if (!c[dI]) { c[dI] = 1; s.claims[key] = c; bounty = BOUNTY[dI]; } }
  writeSave(s);
  return { gained: Math.max(0, stars - prev), best: t[dI], bounty };
}
function hideEnd() { ui.endShown = false; $('end').hidden = true; $('report').hidden = true; }
// ---------------------------------------------------------------- battle details: the engine's report (src/engine/report.ts)
const rN = n => Math.round(n).toLocaleString('en-US');
const rT = s => { s = Math.round(s); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`; };
const rTile = (v, l, c = '') => `<div class="${c}"><b>${v}</b><small>${l}</small></div>`;
const rBars = (rows, col) => { const top = Math.max(1, ...rows.map(r => r[1])); return `<div class="rp-rows">${rows.map(([n, v, c]) => `<b>${n}</b><div class="rp-bar"><i style="width:${v / top * 100}%;background:${c || col}"></i></div><b>${rN(v)}</b>`).join('')}</div>`; };
const rCols = (vals, colOf) => { const top = Math.max(1e-9, ...vals); return `<div class="rp-cols">${vals.map((v, i) => `<i style="height:${v / top * 100}%;background:${colOf(i, v)}" title="Wave ${i + 1}"></i>`).join('')}</div>`; };
function reportHTML(g) {
  const r = g.report, h = r.hero, won = g.state === 'victory', st = won ? (g.hp / g.maxHp > .8 ? 3 : g.hp / g.maxHp > .4 ? 2 : 1) : 0;
  const waves = r.waves, early = waves.filter(w => w.early).length, end = g.time;
  const P = [];
  // hero
  if (h) {
    const def = HEROES[h.key], pv = h.prevented, ald = h.key === 'aldric', prev = pv.armor + pv.shield + pv.gate;
    const res = {
      'rally-the-line': `${h.revived} soldier${h.revived === 1 ? '' : 's'} back · +${rN(r.extraAttacks)} attacks`,
      'shield-wall': `${rN(pv.shield)} prevented`, 'the-gate-holds': `${rN(h.parts.gate)} reflected`,
      kindle: `${rN(h.parts.kindle)} burn damage`, 'ashen-ward': `${h.pushes} pushed back · ${rN(h.parts.ward)} burn`,
      'undying-coal': `${rN(h.parts.coal)} damage · +${h.coalGold} gold`,
    };
    const fw = {}; for (const w of h.fallWaves) fw[w] = (fw[w] || 0) + 1;
    const kv = [['Time spent holding', rT(h.holdT)], ...(ald ? [['Enemies held', h.held]] : []), ['Healed', rN(h.healed)], ['Distance walked', `${rN(h.walked)} tiles`], ['Move orders', h.moves],
      ['Prevented by armor', rN(pv.armor)], ...(ald ? [['Prevented by Shield Wall', rN(pv.shield)], ['Prevented by The Gate Holds', rN(pv.gate)], ['Soldiers spared by his guard', rN(pv.aura)]] : [])];
    P.push(`<div class="rp-p w2"><h3>${def.name}</h3><div class="sub">Hero · fought for ${rT(end - h.down)}, down for ${rT(h.down)}</div>
      <div class="rp-t">${rTile(h.falls, 'Falls', h.falls ? 'bad' : '')}${rTile(rT(h.down), 'Time down', h.down ? 'bad' : '')}${rTile(rN(h.dealt), 'Damage dealt')}${rTile(rN(h.taken), 'Damage taken')}${rTile(rN(prev), 'Damage prevented', prev ? 'good' : '')}${rTile(h.kills, 'Kills')}</div>
      <div class="rp-2"><div class="rp-kv">${kv.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('')}</div>
      <div class="rp-sk"><span class="rp-h">Skill</span><span class="rp-h">Casts</span><span class="rp-h">Result</span>${abilitiesFor(h.key).map(([k, a]) => `<span>${a.name}</span><b>${h.casts[k] || 0}</b><b>${res[k]}</b>`).join('')}</div></div>
      <div class="rp-note">${h.falls ? 'Falls by wave: ' + Object.entries(fw).map(([w, n]) => `${n} on wave ${w}`).join(', ') + '.' : `${def.name} never fell.`}</div></div>`);
  }
  // the Keep
  const lost = Object.entries(r.castle.byType).sort((a, b) => b[1] - a[1]), lostAll = lost.reduce((a, b) => a + b[1], 0);
  const worst = waves.reduce((b, w, i) => w.castle > (waves[b]?.castle ?? 0) ? i : b, 0);
  P.push(`<div class="rp-p"><h3>The Keep</h3><div class="sub">Damage to the castle, by wave</div>
    ${lostAll ? rCols(waves.map(w => w.castle), i => i === worst ? '#b8552e' : '#c98a3a') + `<div class="rp-ax"><span>Wave 1</span><span>Wave ${worst + 1}: −${waves[worst].castle}</span><span>${waves.length}</span></div>` + rBars(lost.map(([k, v]) => [ED[k]?.name || k, v]), '#b8552e') + `<div class="rp-note">Castle damage by enemy type. ${r.castle.leaked} enem${r.castle.leaked === 1 ? 'y' : 'ies'} got through; health bottomed out at ${Math.ceil(r.castle.low)} on wave ${r.castle.lowWave}.</div>` : '<div class="rp-note">Nothing reached the Keep.</div>'}</div>`);
  // towers
  const lines = Object.values(r.towers).filter(t => t.type !== 'barracks' && t.type !== 'drum').sort((a, b) => b.dmg - a.dmg), top = Math.max(1, ...lines.map(t => t.dmg));
  const kinds = r.kinds, kAll = kinds.phys + kinds.magic + kinds.true || 1, shots = lines.reduce((a, t) => a + t.shots, 0);
  const tname = t => t.spec ? SPEC[t.type][t.spec].name : `${TT[t.type].name} <span class="dim">Lv ${t.lvl}</span>`;
  P.push(`<div class="rp-p w2"><h3>Towers</h3><div class="sub">Damage by tower, with kills, damage per gold and time spent idle</div>
    ${lines.length ? `<div class="rp-tw"><table><tr><th>Tower</th><th>Damage</th><th></th><th>Kills</th><th>Per gold</th><th>Idle</th><th>Boosted</th></tr>${lines.map(t => {
      const life = Math.max(1e-9, (t.gone ?? end) - t.born), bst = [t.drum > 0.5 && `Drum ${rT(t.drum)}`, t.rally > 0.5 && `Rally ${rT(t.rally)}`].filter(Boolean).join(' · ');
      return `<tr><td>${tname(t)}${t.sold ? ' <span class="dim">(sold)</span>' : ''}</td><td class="bc"><div class="rp-bar"><i style="width:${t.dmg / top * 100}%;background:${TCOL[t.type]}"></i></div></td><td>${rN(t.dmg)}</td><td>${t.kills}</td><td>${(t.dmg / Math.max(1, t.spend)).toFixed(1)}</td><td class="dim">${Math.round(t.idle / life * 100)}%</td><td class="${bst ? 'bst' : 'dim'}">${bst || '—'}</td></tr>`;
    }).join('')}</table></div>` : '<div class="rp-note">No attacking towers this battle.</div>'}
    <div class="rp-2"><div class="rp-kv"><span>Shots fired</span><b>${rN(shots)}</b><span>Overkill (damage past a kill)</span><b>${rN(r.overkill)} · ${Math.round(r.overkill / kAll * 100)}%</b></div>
    <div><div class="rp-h" style="margin-bottom:5px">All damage by type</div><div class="rp-kind"><i style="width:${kinds.phys / kAll * 100}%;background:#8a5a2a"></i><i style="width:${kinds.magic / kAll * 100}%;background:#5a3a9a"></i><i style="width:${kinds.true / kAll * 100}%;background:#c9a227"></i></div>
    <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;margin-top:5px"><span><b style="color:#8a5a2a">■</b> Physical ${Math.round(kinds.phys / kAll * 100)}%</span><span><b style="color:#5a3a9a">■</b> Magic ${Math.round(kinds.magic / kAll * 100)}%</span><span><b style="color:#c9a227">■</b> True ${Math.round(kinds.true / kAll * 100)}%</span></div></div></div></div>`);
  // gold
  const G0 = r.gold;
  P.push(`<div class="rp-p"><h3>Gold</h3><div class="sub">Where it came from and where it went</div>
    ${rBars([['Kills', G0.kills], ['Wave clears', G0.clear], ['Starting gold', G0.start], ['Early calls', G0.early], ...(G0.coal ? [['Undying Coal', G0.coal]] : [])].filter(r => r[1] > 0), '#c9a227')}
    <div class="rp-kv" style="border-top:1px dashed #b89a68;padding-top:8px"><span>Built</span><b>${rN(G0.built)}</b><span>Upgraded</span><b>${rN(G0.upgraded)}</b>${G0.refunds ? `<span>Sold for</span><b style="color:#2f7a2a">+${rN(G0.refunds)}</b>` : ''}<span>Left unspent</span><b>${rN(g.gold)}</b></div>
    <div class="rp-note">${early ? `${early} wave${early === 1 ? '' : 's'} called early, ${Math.round(r.skipped)} s skipped.` : 'No waves called early.'}</div></div>`);
  // soldiers
  const so = r.soldiers, taken = Object.entries(so.taken).filter(([k]) => k !== 'militia');
  if (so.deaths || so.kills || so.holdT || taken.length) P.push(`<div class="rp-p"><h3>Soldiers</h3><div class="sub">Barracks units</div>
    <div class="rp-t">${rTile(so.deaths, 'Deaths', so.deaths ? 'bad' : '')}${rTile(so.kills, 'Kills')}${rTile(rT(so.holdT), 'Time holding')}</div>
    <div class="rp-kv"><span>Damage dealt</span><b>${rN(so.dmg)}</b>${taken.map(([k, v]) => `<span>${SOL_INFO[k]?.[0] || k}: damage taken</span><b>${rN(v)}</b>`).join('')}</div></div>`);
  // spells
  const sp = Object.entries(r.spells);
  if (sp.length) {
    const res = (k, l) => k === 'militia' ? `${l.kills} kills · ${rT(l.holdT)} held` : k === 'nova' ? `${l.hit} frozen · ${l.kills} kills` : `${rN(l.dmg)} dmg · ${l.kills} kills`;
    P.push(`<div class="rp-p"><h3>Spells</h3><div class="rp-sk"><span class="rp-h">Spell</span><span class="rp-h">Casts</span><span class="rp-h">Result</span>${sp.map(([k, l]) => `<span>${SPELLS[k].name}</span><b>${l.casts}</b><b>${res(k, l)}</b>`).join('')}</div></div>`);
  }
  // pacing
  const dur = waves.map((w, i) => (w.end ?? waves[i + 1]?.start ?? end) - w.start), slow = dur.indexOf(Math.max(...dur));
  if (waves.length) P.push(`<div class="rp-p"><h3>Pacing</h3><div class="sub">Time to clear each wave</div>
    ${rCols(dur, i => i === slow ? '#b8552e' : waves[i].early ? '#6aa83a' : '#8a6a3a')}<div class="rp-ax"><span>Wave 1</span><span>Wave ${slow + 1}: ${rT(dur[slow])}</span><span>${waves.length}</span></div>
    <div class="rp-note"><b style="color:#2f7a2a">Green</b>: called early. <b style="color:#9a3214">Red</b>: the longest wave.</div></div>`);
  const dI = game.diffI ?? 1;
  return `<div class="rp-top"><div><button id="rpback" type="button">&lsaquo; Back</button>
      <div class="k" style="margin-top:12px">Battle details · ${MAP.name} · ${DIFFS[dI].name}</div><h2 class="${won ? '' : 'lost'}">${won ? 'Victory' : 'Defeat'}</h2>
      <div class="s">${won ? `${g.def.waves} waves held` : `Fell on wave ${g.wave} of ${g.def.waves}`} in ${rT(end)}${h ? ` · ${HEROES[h.key].name} led the defence` : ''}</div></div>
    ${won ? `<div class="rp-stars">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></div>` : ''}</div>
    <div class="rp-t">${rTile(`${Math.ceil(g.hp)} / ${g.maxHp}`, 'Castle health left')}${rTile(Math.ceil(r.castle.low), `Lowest health${r.castle.lowWave ? ` (wave ${r.castle.lowWave})` : ''}`, r.castle.low < g.maxHp ? 'bad' : '')}${rTile(rN(g.defeated), 'Enemies slain')}${rTile(r.castle.leaked, 'Leaked through')}${rTile(early, 'Waves called early', early ? 'good' : '')}${rTile(rN(g.earned), 'Gold earned')}</div>
    <div class="rp-grid">${P.join('')}</div>`;
}
function showReport() {
  if (!G?.report) return;
  $('rpbody').innerHTML = reportHTML(G);
  $('report').hidden = false; $('report').scrollTop = 0; $('end').hidden = true;
  $('rpback').addEventListener('click', () => { $('report').hidden = true; $('end').hidden = false; $('bdetails').focus(); });
  $('rpback').focus();
}
$('bdetails').addEventListener('click', showReport);
// ================================================================ campaign: world map, briefing, unlocks (Phase 4)
function gateTier(s = loadSave()) {
  return LEVELS.reduce((tier, _, i) => {
    const state = levelState(s, i);
    return state === 'open' || state === 'done' ? Math.max(tier, levelTier(i)) : tier;
  }, 0);
}
const levelTier = i => i >= 8 ? 4 : i >= 3 ? 3 : i >= 2 ? 2 : i >= 1 ? 1 : 0;
const levelUnlocks = (i, save) => UNLOCKS[save.dev ? 4 : i == null ? gateTier(save) : levelTier(i)];
const gateFor = mode => mode === 'play' ? levelUnlocks(camp.level, loadSave()) : UNLOCKS[4];
const SAVE_KEY = 'voxelSiege.save.v2';
let SAVE_MEM = null;
function loadSave() {
  let s = null; try { s = JSON.parse(progressStore().getItem(SAVE_KEY) || 'null'); } catch (_) {}
  if (!s) s = { stars: {}, diff: 'normal', seen: {} };
  if (s.diff && !DIFFS.some(d => d.k === s.diff)) s.diff = 'normal'; // old Veteran is the new Normal
  s.sd = s.sd || {}; s.claims = s.claims || {};
  for (const k in s.stars) if (!s.sd[k] && s.stars[k]) s.sd[k] = [s.stars[k], 0, 0]; // wins from before star tracks count as Casual
  s.stars = s.stars || {};
  const won = loadStars(); for (const k in won) s.stars[k] = Math.max(s.stars[k] || 0, won[k]); // wins are recorded by the battle screen; keep the best
  if (SAVE_MEM) mergeSave(s, SAVE_MEM); // progress loaded from the cloud save
  s.seen = s.seen || {}; s.diff = s.diff || 'normal';
  return s;
}
function writeSave(s) { try { progressStore().setItem(SAVE_KEY, JSON.stringify(s)); } catch (_) {} SAVE_MEM = JSON.parse(JSON.stringify(s)); cloudPush(); }
// ---- cloud save: each player's progress is kept in the artifact's own database, so it survives new versions of the page.
// The browser copy above is only a fast local cache; on load the two are merged (best stars win) and written back to both.
function mergeSave(s, o) { // a newer epoch means progress was reset: drop this browser's copy too
  if ((o.epoch || 0) > (s.epoch || 0)) try { progressStore().removeItem(PROG_KEY); progressStore().removeItem(SAVE_KEY); } catch (_) {}
  return mergeSaves(s, o);
}
const cloud = { ref: null, t: 0, last: '' };
function cloudPush() {
  if (!cloud.ref) return; clearTimeout(cloud.t);
  cloud.t = setTimeout(async () => {
    try { // merge with what is stored first, so an older open tab never wipes progress made elsewhere
      const snap = await cloud.ref.get(), s = snap.exists ? mergeSave(loadSave(), snap.data()) : loadSave(), j = JSON.stringify(s);
      SAVE_MEM = JSON.parse(j); if (j === cloud.last) return; cloud.last = j; await cloud.ref.set(JSON.parse(j));
    } catch (_) { cloud.last = ''; }
  }, 600);
}
(async () => {
  try {
    if (previewKey || !window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.doc('data/users/' + id + '/save'), snap = await ref.get();
    const local = loadSave(), merged = snap.exists ? mergeSave(JSON.parse(JSON.stringify(local)), snap.data()) : local;
    SAVE_MEM = JSON.parse(JSON.stringify(merged));
    try { progressStore().setItem(SAVE_KEY, JSON.stringify(merged)); } catch (_) {}
    cloud.ref = ref; cloud.last = snap.exists ? JSON.stringify(snap.data()) : ''; cloudPush();
    if (typeof wmRefresh === 'function' && !wmapEl.hidden) wmRefresh();
  } catch (_) {}
})();
const levelStars = (s, L) => L.map ? (s.stars[L.map] || 0) : 0; // best stars on any difficulty: decides what is unlocked
const DCOLS = [{ f: '#c87a3a', e: '#7a3e14' }, { f: '#a4b4cc', e: '#38445a' }, { f: '#f2c230', e: '#9a6a08' }]; // copper, silver, gold
const trackOf = (s, key) => (s.sd && s.sd[key]) || [0, 0, 0];
const bountyPts = s => Object.values(s.claims || {}).reduce((n, c) => n + c.reduce((a, v, i) => a + (v ? BOUNTY[i] : 0), 0), 0);
const skillPts = s => totalStars(s) + bountyPts(s);
function crestSVG(i, px = 16) {
  const { f, e } = DCOLS[i];
  return i === 2 ? `<svg class="crest" width="${px}" height="${px}" viewBox="0 0 24 26" aria-hidden="true"><path d="M3 9l4.5 4L12 5l4.5 8L21 9l-2 11H5z" fill="${f}" stroke="${e}" stroke-width="1.8" stroke-linejoin="round"/><rect x="5" y="20" width="14" height="3.5" rx="1" fill="${f}" stroke="${e}" stroke-width="1.5"/></svg>`
    : `<svg class="crest" width="${px}" height="${px}" viewBox="0 0 24 26" aria-hidden="true"><path d="M12 2l8.5 3v7.5c0 5.5-4 9.5-8.5 11.5-4.5-2-8.5-6-8.5-11.5V5z" fill="${f}" stroke="${e}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 7v11M7.5 11.5h9" stroke="${e}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
}
const starsHTML = (n, i) => [0, 1, 2].map(k => k < n ? `<span class="sk" style="color:${DCOLS[i].f};-webkit-text-stroke:.6px ${DCOLS[i].e}">★</span>` : '<span class="sk off">★</span>').join('');
const bestTrack = t => t[2] ? 2 : t[1] ? 1 : t[0] ? 0 : -1;
const levelState = (s, i) => campaignLevelState(i, s.stars, !!s.dev);
const areaOpen = (s, a) => LEVELS.some((L, i) => L.area === a && levelState(s, i) !== 'locked');
const camp = { level: null, justWon: null };
const totalStars = s => LEVELS.reduce((n, L) => n + (L.map ? trackOf(s, L.map).reduce((a, v) => a + v, 0) : 0), 0);
const mapIndexOf = key => MAPS.findIndex(m => m.key === key);
// enemy types a level throws, and whether each is new at that point of the campaign
function levelEnemies(i) {
  const L = LEVELS[i], m = MAPS[mapIndexOf(L.map)]; if (!m) return [];
  const types = [...Object.keys(m.units), ...(Object.keys(m.bosses).length ? ['boss'] : [])];
  const before = new Set();
  for (let j = 0; j < i; j++) { const q = LEVELS[j]; if (!q.map) continue; const mm = MAPS[mapIndexOf(q.map)]; Object.keys(mm.units).forEach(t => before.add(t)); if (Object.keys(mm.bosses).length) before.add('boss'); }
  return types.map(t => ({ t, isNew: !before.has(t) }));
}

const wmapEl = $('wmap');
let wToastT = 0;
function wToast(t) { const el = $('wtoast'); el.textContent = t; el.hidden = false; clearTimeout(wToastT); wToastT = setTimeout(() => el.hidden = true, 2200); }
// The terrain and all labels share a coordinate system in image percentages.
const wlab = $('wlabels'), wsurf = $('wsurf'), wterrain = $('wterrain');
wterrain.src = worldMapArt;
const AREA_C = [[12, 68], [32, 26], [67, 14], [86, 66]];
const worldView = { x: 50, y: 50, zoom: 1 };
function placeWorldLabel(label, x, y, anchor) {
  label.style.left = x + '%';
  label.style.top = y + '%';
  label.style.transform = anchor;
}
function wmRefresh() {
  const s = loadSave();
  wlab.replaceChildren(wterrain);
  LEVELS.forEach((L, i) => {
    const st = levelState(s, i), n = levelStars(s, L), open = st !== 'locked', fresh = open && !s.seen[L.id];
    if (fresh) s.seen[L.id] = 1;
    const b = document.createElement('button'); b.type = 'button'; b.className = `wl wl-${st}${fresh && i > 0 ? ' wl-new' : ''}`; b.hidden = !open;
    b.setAttribute('aria-label', `${L.id} ${L.name}` + (st === 'soon' ? ', coming soon' : st === 'locked' ? ', locked' : `, ${n} of 3 stars`));
    if (L.map && (st === 'done' || st === 'open')) { const tk2 = trackOf(s, L.map); b.setAttribute('aria-label', `${L.id} ${L.name}, stars: Casual ${tk2[0]}, Normal ${tk2[1]}, Impossible ${tk2[2]} of 3`); }
    const tk = L.map ? trackOf(s, L.map) : [0, 0, 0], bi = bestTrack(tk), tot = tk[0] + tk[1] + tk[2];
    b.innerHTML = `<b>${L.id}</b><span>${L.name}</span>${st === 'done' || st === 'open' ? `<em class="wl-st">${bi >= 0 ? crestSVG(bi, 15) : ''}${starsHTML(bi >= 0 ? tk[bi] : 0, Math.max(0, bi))}</em>${tot ? `<small class="wl-n">${tot} / 9</small>` : ''}` : `<small>${st === 'soon' ? 'Soon' : 'Locked'}</small>`}`;
    b.addEventListener('click', () => { if (st === 'open' || st === 'done') openBrief(i); else wToast(st === 'soon' ? `${L.name} is still being built.` : 'Win the previous level to unlock this one.'); });
    placeWorldLabel(b, L.x, L.y, 'translate(-50%, -100%)');
    b.addEventListener('focus', () => {
      const bounds = b.getBoundingClientRect(), viewport = wsurf.getBoundingClientRect();
      if (bounds.left < viewport.left || bounds.right > viewport.right || bounds.top < viewport.top || bounds.bottom > viewport.bottom) {
        worldView.x = L.x;
        worldView.y = L.y;
        positionWorldMap();
      }
    });
    wlab.appendChild(b);
  });
  AREAS.forEach((A, a) => {
    const d = document.createElement('div'), open = areaOpen(s, a);
    d.className = 'wa' + (open ? '' : ' wa-locked');
    d.innerHTML = `${A.name}${open ? '' : '<small>Locked</small>'}`;
    placeWorldLabel(d, ...AREA_C[a], 'translate(-50%, -50%)');
    wlab.appendChild(d);
  });
  writeSave(s);
  $('wstars').textContent = `${totalStars(s)} / ${LEVELS.filter(L => L.map).length * 9}`;
  { const left = skLeft(s); $('wup').innerHTML = 'Upgrades' + (left > 0 ? `<small>${left}</small>` : ''); $('wup').setAttribute('aria-label', `Upgrades, ${left} skill points to spend`); }
}
function positionWorldMap() {
  const { clientWidth: w, clientHeight: h } = wsurf;
  const width = Math.max(Math.min(w, h * 1.5), 900) * worldView.zoom, height = width / 1.5;
  const dx = Math.max(0, (width - w) / 2), dy = Math.max(0, (height - h) / 2);
  const x = (w - width) / 2 + clamp((50 - worldView.x) * width / 100, -dx, dx);
  const y = (h - height) / 2 + clamp((50 - worldView.y) * height / 100, -dy, dy);
  wlab.style.width = width + 'px';
  wlab.style.height = height + 'px';
  wlab.style.transform = `translate(${x}px, ${y}px)`;
  worldView.x = (w / 2 - x) * 100 / width;
  worldView.y = (h / 2 - y) * 100 / height;
}
function zoomWorldMap(factor) {
  worldView.zoom = clamp(worldView.zoom * factor, 1, 2.4);
  positionWorldMap();
}
const wmPointers = new Map();
const worldPinchDistance = () => {
  const [a, b] = wmPointers.values();
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
};
wsurf.addEventListener('pointerdown', e => {
  if (e.target.closest('button') || wmPointers.size === 2 || e.button !== 0) return;
  wsurf.setPointerCapture(e.pointerId);
  wmPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
wsurf.addEventListener('pointermove', e => {
  const previous = wmPointers.get(e.pointerId);
  if (!previous) return;
  const pinching = wmPointers.size === 2;
  const distance = pinching ? worldPinchDistance() : 0;
  wmPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinching) { zoomWorldMap(worldPinchDistance() / distance); return; }
  worldView.x -= (e.clientX - previous.x) * 100 / wlab.clientWidth;
  worldView.y -= (e.clientY - previous.y) * 100 / wlab.clientHeight;
  positionWorldMap();
});
wsurf.addEventListener('lostpointercapture', e => wmPointers.delete(e.pointerId));
wsurf.addEventListener('wheel', e => { e.preventDefault(); zoomWorldMap(Math.exp(-e.deltaY * .0012)); }, { passive: false });
addEventListener('resize', () => { if (!wmapEl.hidden) positionWorldMap(); });
addEventListener('keydown', e => {
  if (!$('setc').hidden) { if (e.key === 'Escape') $('setc').hidden = true; return; }
  if (wmapEl.hidden || !$('brief').hidden || !$('book').hidden) return;
  const direction = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
  if (direction) { e.preventDefault(); worldView.x += direction[0]; worldView.y += direction[1]; positionWorldMap(); }
  if (e.key === '+' || e.key === '=') zoomWorldMap(1.18);
  if (e.key === '-') zoomWorldMap(1 / 1.18);
});
function hideWorld() { wmapEl.hidden = true; document.body.classList.remove('wm'); }
function showWorld() {
  $('title').hidden = true; hideEnd(); $('brief').hidden = true; $('ctrl').hidden = true;
  $('heroHud').hidden = true; $('spells').hidden = true; // the battle loop that hides them pauses while the map is open
  updatePauseCard();
  wmRefresh(); wmapEl.hidden = false; document.body.classList.add('wm');
  { const s = loadSave(), g = gateTier(s); if (s.tierSeen == null) { s.tierSeen = g; writeSave(s); } else if (g > s.tierSeen) { s.tierSeen = g; writeSave(s); setTimeout(() => { wToast(UNLOCKS[g].note); clearTimeout(wToastT); wToastT = setTimeout(() => $('wtoast').hidden = true, 5000); }, 600); } }
  const s = loadSave(), i = Math.max(0, LEVELS.findIndex((_, k) => levelState(s, k) === 'open'));
  Object.assign(worldView, { x: LEVELS[i].x, y: LEVELS[i].y, zoom: 1 });
  positionWorldMap();
}

// ---- level briefing
function openBrief(i) {
  const L = LEVELS[i], s = loadSave(), m = MAPS[mapIndexOf(L.map)], n = levelStars(s, L);
  camp.level = i;
  const en = levelEnemies(i);
  $('bArea').textContent = `${AREAS[L.area].name} · Level ${L.id}`;
  $('bName').textContent = L.name;
  const art = $('bArt');
  art.hidden = L.map !== 'mill';
  if (!art.hidden) art.src = millbrookBriefingArt;
  $('bStory').textContent = L.story + (L.tut ? ' Tips will guide you through your first battle.' : '');
  $('bFacts').innerHTML = [[m.waves, 'waves'], ...(n => [[n, n > 1 ? 'roads' : 'road']])(m.painted ? m.painted.lanes.length : m.paths.length), [m.gold, 'gold to start']].map(([a, b]) => `<span><b>${a}</b> ${b}</span>`).join('');
  { const previous = previousPlayableLevel(i), g = levelUnlocks(i, s), pg = previous >= 0 ? UNLOCKS[levelTier(previous)] : null, newUp = !pg || g.max > pg.max || (g.spec && !pg.spec);
    $('bFacts').innerHTML += `<span>${g.spec ? 'All upgrades and specialisations' : 'Upgrades up to level ' + g.max}${newUp ? '<i class="b-newp">New</i>' : ''}</span>`;
    { const sp = spellsFor(i, false), ps = previous >= 0 ? spellsFor(previous, false) : []; if (sp.length) $('bFacts').innerHTML += `<span>Spells: ${sp.map(k => SPELLS[k].name).join(', ')}${sp.some(k => !ps.includes(k)) ? '<i class="b-newp">New</i>' : ''}</span>`; }
    const shown = L.map === 'mill' ? TUTOR_TOWERS : g.towers;
    $('bTowers').innerHTML = shown.map(k => `<span class="b-en" title="${TT[k].name}"><img alt="" src="${almArt(k, 1)}">${!pg || !pg.towers.includes(k) || (L.map === 'fields' && k === 'frost') ? '<i>New</i>' : ''}<small>${TT[k].name}</small></span>`).join(''); }
  $('bEnemies').innerHTML = en.map(({ t, isNew }) => `<span class="b-en" title="${ED[t].title}"><img alt="" src="${almEArt(t)}">${isNew ? '<i>New</i>' : ''}<small>${ED[t].title}</small></span>`).join('');
  { const tk = trackOf(s, L.map), cl = s.claims[L.map] || [0, 0, 0];
    $('bBest').innerHTML = `<span class="b-trk">${DIFFS.map((D, di) => `<span class="b-tr${tk[di] ? '' : ' off'}" title="${D.name}: ${tk[di]} of 3 stars${BOUNTY[di] ? (cl[di] ? ', first-clear bounty claimed' : `, first clear gives +${BOUNTY[di]} skill point${BOUNTY[di] > 1 ? 's' : ''}`) : ''}">${crestSVG(di, 15)}${starsHTML(tk[di], di)}</span>`).join('')}</span>`; }
  renderDiff(casualOnly(camp.level) ? 'casual' : s.diff);
  // A first visit to the tutorial battle asks no questions: it plays on Normal until it has been won once.
  for (const id of ['bDiffSect', 'bDiff', 'bDiffNote']) $(id).hidden = firstVisit(i);
  renderHeroPicker('briefHeroes');
  $('brief').hidden = false;
  $('bClose').closest('.b-card').scrollTop = 0;
  $('bClose').focus({ preventScroll: true });
}
const firstVisit = i => !!LEVELS[i]?.tut && !levelStars(loadSave(), LEVELS[i]);
// Millbrook Lane is Casual only for now: Normal and Impossible are shown but closed.
const casualOnly = i => LEVELS[i]?.map === 'mill';
function renderDiff(k) {
  const locked = casualOnly(camp.level);
  $('bDiff').innerHTML = DIFFS.map(d => `<button type="button" data-k="${d.k}" aria-pressed="${d.k === k}" class="${d.k === k ? 'on' : ''}"${locked && d.k !== 'casual' ? ' disabled title="Not open on this battle yet"' : ''}>${d.name}</button>`).join('');
  $('bDiffNote').textContent = locked ? 'Casual only for now. Normal and Impossible open later.' : (DIFFS.find(d => d.k === k) || DIFFS[1]).note;
}
$('bDiff').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const s = loadSave(); s.diff = b.dataset.k; writeSave(s); renderDiff(s.diff); });
$('bClose').addEventListener('click', () => { $('brief').hidden = true; });
$('brief').addEventListener('click', e => { if (e.target === $('brief')) $('brief').hidden = true; });
$('bStart').addEventListener('click', () => {
  const L = LEVELS[camp.level], s = loadSave();
  { const D = casualOnly(camp.level) ? DIFFS[0] : firstVisit(camp.level) ? DIFFS[1] : DIFFS.find(d => d.k === s.diff) || DIFFS[1]; playDiff = D.mul; playDmg = D.dmg; game.diffI = DIFFS.indexOf(D); }
  startPlay(mapIndexOf(L.map));
});
$('wback').addEventListener('click', () => { hideWorld(); showTitle(); });
$('wbook').addEventListener('click', () => openBook());
// hidden testing switch: tap the star counter five times to open every level (and again to turn it off)
{ let taps = 0, tapT = 0; document.querySelector('.w-total').addEventListener('click', () => {
  const now = performance.now(); taps = now - tapT < 800 ? taps + 1 : 1; tapT = now; if (taps < 5) return; taps = 0;
  setTesting(!loadSave().dev); }); }
function setTesting(on) {
  const s = loadSave(); s.dev = on; writeSave(s); wmRefresh(); game.gate = gateFor(game.mode);
  wToast(on ? 'Testing mode on: every level is open, with every tower and upgrade.' : 'Testing mode off: normal progression.');
  setRender();
}
// ---- Settings (world map): build info for everyone; the Testing section only in testing mode (LLK-7)
const REPLAY_KEY = 'lastLight.replayOpening';
const replayFirstTime = $('setFirstTime');
try { replayFirstTime.checked = localStorage.getItem(REPLAY_KEY) === '1'; } catch {}
replayFirstTime.addEventListener('change', () => {
  try { localStorage.setItem(REPLAY_KEY, replayFirstTime.checked ? '1' : '0'); } catch {}
});
function setRender() {
  const dev = !!loadSave().dev;
  $('setDev').hidden = !dev; $('setTesting').checked = dev;
  $('setReplay').textContent = tutor.replay ? 'Tutorial replay is set' : 'Replay tutorial';
  $('setReset').textContent = reset.armed ? 'Click again to erase everything' : 'Reset all progress';
  $('setBuild').textContent = `Version ${PATCHES[0].v} · build ${__COMMIT__}`;
}
$('wset').addEventListener('click', () => { setRender(); $('setc').hidden = false; $('setClose').focus(); });
$('setClose').addEventListener('click', () => { $('setc').hidden = true; });
$('setc').addEventListener('click', e => { if (e.target === $('setc')) $('setc').hidden = true; });
$('setTesting').addEventListener('change', e => setTesting(e.target.checked));
$('setReplay').addEventListener('click', () => { tutor.replay = true; setRender(); wToast('The next Millbrook battle replays the whole tutorial.'); });
// Reset all progress: a fresh save with a newer epoch, so mergeSave() drops the older copies here and in the cloud.
// It takes two clicks within 4 s.
const reset = { armed: false, t: 0 };
$('setReset').addEventListener('click', () => {
  if (!reset.armed) { reset.armed = true; setRender(); clearTimeout(reset.t); reset.t = setTimeout(() => { reset.armed = false; setRender(); }, 4000); return; }
  reset.armed = false; clearTimeout(reset.t);
  const epoch = (loadSave().epoch || 0) + 1;
  try { progressStore().removeItem(PROG_KEY); } catch (_) {}
  writeSave({ stars: {}, diff: 'normal', seen: {}, epoch });
  tutor.replay = false; game.gate = gateFor(game.mode); wmRefresh(); setRender();
  wToast('Progress reset. Millbrook Lane starts fresh.');
});
$('wup').addEventListener('click', () => openSkills());
// ================================================================ War Council: the skill tree (screen, points and saving; effects are wired through skH())
const SKI = {
  dmg: '<path d="M20 4 9 15M14 4h6v6M7 13l4 4M5 19l2-2"/>',
  rng: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  spd: '<path d="M6 2h12M6 22h12M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 6-10 6-10 10s10 4 10 10"/>',
  arm: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>',
  hp: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  gold: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.5h-3a1.8 1.8 0 0 0 0 3.5h4"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  fire: '<path d="M12 22c-4 0-7-3-7-7 0-5 5-7 5-12 3 2 4 5 3 8 2-1 3-3 3-4 2 2 3 5 3 8 0 4-3 7-7 7z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  star: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.5 6.6-.8z"/>',
  wall: '<path d="M3 21V9h3v3h3V9h3v3h3V9h3v3h3V9v12zM3 15h18"/>',
  bow: '<path d="M6 3c7 3 7 15 0 18"/><path d="M6 3v18"/><path d="M3 12h16M16 9l3 3-3 3"/>',
  volley: '<path d="M3 6h14M14 3l3 3-3 3M3 12h16M16 9l3 3-3 3M3 18h14M14 15l3 3-3 3"/>',
  bomb: '<circle cx="11" cy="14" r="7"/><path d="M15 8l3-3M18 2v2M22 6h-2"/>',
  stun: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  drum: '<ellipse cx="12" cy="9" rx="8" ry="3.2"/><path d="M4 9v7c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V9M12 12.2v7"/>',
  hex: '<path d="M12 2l8.5 5v10L12 22l-8.5-5V7z"/><circle cx="12" cy="12" r="3"/>',
  horn: '<path d="M3 8c3 0 5 3 8 3h6l3-4v10l-3-4h-6c-3 0-5 3-8 3z"/>',
  bird: '<path d="M2 12c4-1 6-5 10-5 2 0 3 1 4 2l5-1-3 3c0 5-4 8-9 8-3 0-5-1-7-3 3 0 5-1 6-2-3 0-5-1-6-2z"/>',
  dodge: '<path d="M5 19c4-2 6-7 6-14M13 5c0 7 2 12 6 14M8 9l3-4 3 4"/>',
  up: '<path d="M12 19V6M6 12l6-6 6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
};
const skI = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SKI[k] || SKI.star}</svg>`;
const SK_CASTLE = '<svg class="sk-k" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 58V26h8v6h6v-6h8v6h6v-6h8v6h6v-6h2v32z" fill="#d8c8a8" stroke="#4a2f14" stroke-width="3" stroke-linejoin="round"/><path d="M26 58V44a6 6 0 0 1 12 0v14" fill="#4a2f14"/><path d="M32 6v18M32 6h14l-4 5 4 5H32" fill="#c8302a" stroke="#4a2f14" stroke-width="2.5" stroke-linejoin="round"/></svg>';
const SK_ORDER = ['kingdom', 'arrow', 'cannon', 'frost', 'tesla', 'flame', 'barracks', 'drum'];
const SK_DEV_BONUS = 150; // testing mode gives extra points so the whole tree can be tried
const SK = Object.fromEntries(SK_ORDER.map(k => {
  const tree = SK_DATA[k], by = {};
  for (const [id, r, c, cost, name, fx, ic, par, grp] of tree.nodes) by[id] = { id, r, c, cost, name, fx, ic, par, grp, sig: ic === 'star' || grp === 'K' };
  return [k, { ...tree, by }];
}));
const skTree = s => { s.tree = s.tree || {}; for (const k of SK_ORDER) s.tree[k] = s.tree[k] || {}; return s.tree; };
const skSpentIn = (s, k) => Object.keys(skTree(s)[k]).reduce((n, id) => n + (SK[k].by[id] ? SK[k].by[id].cost : 0), 0);
const skSpent = s => SK_ORDER.reduce((n, k) => n + skSpentIn(s, k), 0);
const skHave = s => skillPts(s) + (s.dev ? SK_DEV_BONUS : 0);
const skLeft = s => skHave(s) - skSpent(s);
// which trees are open: Kingdom always; a tower's tree once that tower is unlocked; specialisation nodes once specialisations are
const skGate = s => UNLOCKS[Math.max(gateTier(s), s.dev ? 4 : 0)];
const skOpen = (s, k) => k === 'kingdom' || skGate(s).towers.includes(k);
function skState(s, k, x, left) {
  const o = skTree(s)[k];
  if (o[x.id]) return 'owned';
  if (x.grp && Object.keys(o).some(id => id !== x.id && SK[k].by[id] && SK[k].by[id].grp === x.grp)) return 'lock';
  if (x.par.length && x.par.every(p => skState(s, k, SK[k].by[p], left) === 'lock')) return 'lock';
  if (x.grp && x.grp !== 'K' && !skGate(s).spec) return 'gated';
  const open = !x.par.length || x.par.some(p => o[p]);
  return open && x.cost <= left ? 'avail' : 'cant';
}
function skRefund(s, k, id) {
  const o = skTree(s)[k]; delete o[id];
  let ch = true; while (ch) { ch = false; for (const b of Object.keys(o)) { const x = SK[k].by[b]; if (!x || (x.par.length && !x.par.some(p => o[p]))) { delete o[b]; ch = true; } } }
}
const sk = { cur: 'kingdom', sel: null };
const skEl = $('skills');
const skPic = k => k === 'kingdom' ? SK_CASTLE : `<img alt="" src="${almArt(k, 3)}">`;
function skRender() {
  const s = loadSave(), left = skLeft(s), b = bountyPts(s);
  $('skPts').innerHTML = `<b>${left}</b> of ${skHave(s)} points left`;
  $('skSrc').textContent = `${totalStars(s)} from stars${b ? `, ${b} from first-clear bounties` : ''}${s.dev ? `, ${SK_DEV_BONUS} testing bonus` : ''}`;
  $('skTabs').innerHTML = SK_ORDER.map(k => { const open = skOpen(s, k); return `<button type="button" role="tab" id="skt-${k}" class="sk-tab${open ? '' : ' shut'}" data-k="${k}" aria-selected="${k === sk.cur}">${skPic(k)}<b>${SK[k].name}</b><small>${open ? skSpentIn(s, k) + ' pts' : 'Unlocks at ' + SK_WHEN[k]}</small></button>`; }).join('');
  const t = SK[sk.cur], xs = Object.values(t.by), rows = Math.max(...xs.map(x => x.r)) + 1, open = skOpen(s, sk.cur);
  const CW = 118, RH = 128, PX = 66, PY = 56, W = PX * 2 + CW * 4, H = PY + RH * (rows - 1) + 104;
  const px = x => PX + x.c * CW, py = x => PY + x.r * RH;
  const st = {}; for (const x of xs) st[x.id] = open ? skState(s, sk.cur, x, left) : 'shut';
  let w = '';
  for (const x of xs) for (const p of x.par) {
    const a = t.by[p], on = st[p] === 'owned' && st[x.id] === 'owned', live = st[p] === 'owned' && (st[x.id] === 'avail' || st[x.id] === 'cant');
    const y1 = py(a) + (a.sig ? 70 : 60) + (a.name.length > 13 ? 14 : 0), y2 = py(x) - (x.sig ? 38 : 32), ym = (y1 + y2) / 2;
    w += `<path d="M${px(a)} ${y1} C${px(a)} ${ym} ${px(x)} ${ym} ${px(x)} ${y2}" fill="none" stroke="${on ? '#8fe06a' : live ? '#f2c230' : '#6b4a22'}" stroke-width="${on ? 5 : 4}" stroke-linecap="round"/>`;
  }
  const gs = {}; for (const x of xs) if (x.grp) (gs[x.grp] = gs[x.grp] || []).push(x);
  for (const g of Object.values(gs)) if (g.length === 2) { const [a, c] = g.sort((p, q) => p.c - q.c), y = py(a); w += `<line x1="${px(a) + 40}" y1="${y}" x2="${px(c) - 40}" y2="${y}" stroke="#ff9a7a" stroke-width="2.5" stroke-dasharray="5 5"/><text x="${(px(a) + px(c)) / 2}" y="${y - 7}" text-anchor="middle" class="sk-xl">1 OF 2</text>`; }
  $('skStage').style.width = W + 'px'; $('skStage').style.height = H + 'px';
  $('skStage').innerHTML = `<svg class="sk-w" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${w}</svg>` + xs.map(x => `<button type="button" id="skn-${x.id}" class="sk-nd ${st[x.id]}${x.sig ? ' sig' : ''}${sk.sel === x.id ? ' sel' : ''}" style="left:${px(x)}px;top:${py(x) - (x.sig ? 37 : 31)}px" data-id="${x.id}" aria-label="${x.name}, costs ${x.cost}. ${x.fx}."><span class="orb">${skI(st[x.id] === 'shut' ? 'lock' : x.ic)}<span class="c">${x.cost}</span></span><span class="nm">${x.name}</span></button>`).join('');
  // side card
  const head = `<div class="sk-hd">${skPic(sk.cur)}<div><h3>${t.name}</h3><small>${t.shape} · ${skSpentIn(s, sk.cur)} points spent</small></div></div><p class="sk-bl">${t.blurb}</p>`;
  if (!open) { $('skSide').innerHTML = head + `<p class="sk-req">This tree opens when the ${t.name} unlocks at ${SK_WHEN[sk.cur]}.</p>`; return; }
  const x = sk.sel && t.by[sk.sel];
  if (!x) { $('skSide').innerHTML = head + `<p class="sk-req">Tap a node to see what it does. Tap it again to buy it.</p>`; return; }
  const sx = st[x.id], partner = x.grp && xs.find(y => y.grp === x.grp && y.id !== x.id);
  const lbl = { owned: 'Bought', avail: 'Ready to buy', cant: x.par.length && !x.par.some(p => st[p] === 'owned') ? 'Needs a node above it' : 'Not enough points', lock: 'Locked by ' + (partner && st[partner.id] === 'owned' ? partner.name : 'a choice above'), gated: 'Opens with specialisations at 1-3' }[sx];
  $('skSide').innerHTML = head + `<div class="sk-card"><span class="sk-cost">${x.sig ? 'Capstone · ' : ''}${x.cost} point${x.cost > 1 ? 's' : ''}</span><h4>${x.name}</h4><p class="sk-fx">${x.fx}</p><p class="sk-req">${x.par.length ? 'Needs ' + x.par.map(p => t.by[p].name).join(' or ') : 'The root of this tree'}.${partner ? ` <b>1 of 2 with ${partner.name}:</b> buying one locks the other.` : ''}</p><span class="sk-st ${sx}">${lbl}</span>${sx === 'owned' ? '<button type="button" class="sk-go ref" id="skAct" data-a="ref">Refund</button>' : `<button type="button" class="sk-go" id="skAct" data-a="buy"${sx === 'avail' ? '' : ' disabled'}>Buy for ${x.cost}</button>`}</div>`;
}
function skBuy(id) {
  const s = loadSave(), x = SK[sk.cur].by[id]; if (skState(s, sk.cur, x, skLeft(s)) !== 'avail') return false;
  skTree(s)[sk.cur][id] = 1; s.treeT = Date.now(); writeSave(s); return true;
}
function openSkills() {
  const s = loadSave(); if (!skOpen(s, sk.cur)) sk.cur = 'kingdom';
  skEl.hidden = false; skRender(); $('skt-' + sk.cur)?.focus();
}
$('skTabs').addEventListener('click', e => { const b = e.target.closest('.sk-tab'); if (!b) return; sk.cur = b.dataset.k; sk.sel = null; skRender(); $('skt-' + sk.cur)?.focus(); });
$('skStage').addEventListener('click', e => {
  const b = e.target.closest('.sk-nd'); if (!b || b.classList.contains('shut')) return;
  const id = b.dataset.id;
  if (sk.sel === id && b.classList.contains('avail')) skBuy(id);
  sk.sel = id; skRender(); $('skn-' + id)?.focus();
});
$('skSide').addEventListener('click', e => {
  const b = e.target.closest('#skAct'); if (!b || !sk.sel) return;
  if (b.dataset.a === 'buy') skBuy(sk.sel);
  else { const s = loadSave(); skRefund(s, sk.cur, sk.sel); s.treeT = Date.now(); writeSave(s); }
  skRender(); $('skAct')?.focus();
});
$('skReset').addEventListener('click', () => {
  const s = loadSave(), btn = $('skReset');
  if (btn.dataset.armed !== '1') { btn.dataset.armed = '1'; btn.textContent = 'Tap again to refund all'; setTimeout(() => { btn.dataset.armed = ''; btn.textContent = 'Refund all'; }, 2500); return; }
  btn.dataset.armed = ''; btn.textContent = 'Refund all'; s.tree = {}; s.treeT = Date.now(); writeSave(s); sk.sel = null; skRender();
});
$('skClose').addEventListener('click', () => { skEl.hidden = true; wmRefresh(); });
skEl.addEventListener('click', e => { if (e.target === skEl) { skEl.hidden = true; wmRefresh(); } });


// ================================================================ in-game patch notes (League of Legends style). Colours are from the player's side: green helps you, red makes it harder.
// item: [name, icon, tag, summary, lines]; line: [stat, old, new, kind] or [text, kind]; kind b = buff (green), n = nerf (red), c = change, new = new
// PATCHES: see patches.json (item: [name, icon, tag, summary, lines])
const PN_TAG = { new: ['New', '#f2c230', '#3b2412'], buff: ['Buff', '#4cc04a', '#0c2a08'], nerf: ['Nerf', '#e5483a', '#fff'], change: ['Change', '#5aa0e8', '#08203a'], fix: ['Fix', '#a0a0a0', '#1a1a1a'] };
const PN_GLYPH = { snow: SKI.snow, skill: SKI.up, star: SKI.star, map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>', cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', brush: '<path d="M14 4l6 6-9 9H5v-6z"/><path d="M12 6l6 6"/>', book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7"/>', bug: '<path d="M9 6a3 3 0 0 1 6 0M7 9h10v6a5 5 0 0 1-10 0zM3 13h4M17 13h4M4 7l3 3M20 7l-3 3M5 20l3-3M19 20l-3-3"/>' };
function pnIcon(k) {
  if (k.startsWith('tw:')) { const [t, l] = k.slice(3).split('-'); return `<img alt="" src="${almArt(t, l || 3)}">`; }
  if (k.startsWith('en:')) return `<img alt="" src="${almEArt(k.slice(3))}">`;
  if (k.startsWith('he:')) return `<img alt="" src="${heroPortrait(k.slice(3))}">`;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PN_GLYPH[k] || SKI.star}</svg>`;
}
const pnEsc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
function pnLine(l) {
  if (l.length === 4) { const [stat, a, b, k] = l; return `<li class="pl-${k}"><b>${pnEsc(stat)}:</b> ${a ? `<span class="pn-old">${pnEsc(a)}</span> <span class="pn-arr">⇒</span> ` : ''}<span class="pn-new">${pnEsc(b)}</span></li>`; }
  const [t, k] = l; return `<li class="pl-${k}">${k === 'new' ? '<i class="pn-nt">New</i> ' : ''}${pnEsc(t)}</li>`;
}
// Players see the patch note (`sec`); on localhost a Dev notes tab also shows each patch's `dev` sections.
const PN_DEV = ['localhost', '127.0.0.1'].includes(location.hostname);
const pn = { v: PATCHES[0].v, tab: 'play' };
function pnRender() {
  const P = PATCHES.find(p => p.v === pn.v), dev = PN_DEV && pn.tab === 'dev', sec = dev ? P.dev || [] : P.sec;
  $('pnSide').innerHTML = PATCHES.map(p => `<button type="button" id="pnv-${p.v.replace('.', '-')}" class="pn-ver${p.v === pn.v ? ' on' : ''}" data-v="${p.v}" aria-pressed="${p.v === pn.v}"><b>Patch ${p.v}</b><small>${pnEsc(p.title)}</small></button>`).join('');
  const item = ([name, icon, tag, sum, lines]) => { const [tl, bg, fg] = PN_TAG[tag]; return `<article class="pn-it"><div class="pn-ic">${pnIcon(icon)}</div><div class="pn-bd"><h4>${pnEsc(name)} <span class="pn-tag" style="background:${bg};color:${fg}">${tl}</span></h4><p class="pn-sum">${pnEsc(sum)}</p>${lines.length ? `<ul>${lines.map(pnLine).join('')}</ul>` : ''}</div></article>`; };
  const tabs = PN_DEV ? `<nav class="pn-tabs" role="tablist">${[['play', 'Players'], ['dev', 'Dev notes']].map(([k, l]) => `<button type="button" role="tab" class="pn-tab${pn.tab === k ? ' on' : ''}" data-tab="${k}" aria-selected="${pn.tab === k}">${l}</button>`).join('')}</nav>` : '';
  $('pnMain').innerHTML = `${tabs}<header class="pn-ban"><span class="pn-k">Patch</span><h2>${P.v}</h2><h3>${pnEsc(P.title)}</h3><p>${pnEsc(P.blurb)}</p></header>
    ${!dev && P.hi.length ? `<section><h3 class="pn-h">Patch highlights</h3><div class="pn-hi">${P.hi.map(([n, ic, t]) => `<div class="pn-hc"><div class="pn-ic">${pnIcon(ic)}</div><b>${pnEsc(n)}</b><span>${pnEsc(t)}</span></div>`).join('')}</div></section>` : ''}
    ${sec.map(([h, items]) => `<section><h3 class="pn-h">${pnEsc(h)}</h3>${items.map(item).join('')}</section>`).join('')}
    ${dev && !sec.length ? '<p class="pn-key">No dev notes for this patch.</p>' : `<p class="pn-key"><span class="pl-b">Green</span> makes things easier for you · <span class="pl-n">red</span> makes them harder · old ⇒ new</p>`}`;
  $('pnMain').scrollTop = 0;
}
function openNotes() {
  $('notes').hidden = false; pn.v = PATCHES[0].v; pnRender(); $('pnClose').focus();
  const s = loadSave(); if (s.seenPatch !== PATCHES[0].v) { s.seenPatch = PATCHES[0].v; writeSave(s); }
  pnDots();
}
function pnDots() { const fresh = loadSave().seenPatch !== PATCHES[0].v; for (const id of ['tnotes', 'wnotes']) { const b = $(id); if (b) b.classList.toggle('pn-dot', fresh); } }
$('pnSide').addEventListener('click', e => { const b = e.target.closest('.pn-ver'); if (!b) return; pn.v = b.dataset.v; pnRender(); $('pnv-' + pn.v.replace('.', '-'))?.focus(); });
$('pnMain').addEventListener('click', e => { const b = e.target.closest('.pn-tab'); if (b) { pn.tab = b.dataset.tab; pnRender(); } });
$('pnClose').addEventListener('click', () => { $('notes').hidden = true; });
$('notes').addEventListener('click', e => { if (e.target === $('notes')) $('notes').hidden = true; });
$('tnotes').addEventListener('click', openNotes);
$('tnotes').querySelector('small').textContent = PATCHES[0].v;
$('wnotes').addEventListener('click', openNotes);
pnDots();

// --- enemy info card
const hex = c => '#' + c.toString(16).padStart(6, '0');
const ECOL = { runner: 0x6cbf4a, soldier: 0x8a8f99, knight: 0xdde0e6, shaman: 0x4aaa6a, brute: 0xa99bb4, golem: 0x3ae0ff, flyer: 0x7a3aa0, wraith: 0xa8d8ff, boss: 0xffc830, rider: 0xa0643a, gruk: 0x6f9a4a, sapper: 0xc8302a };
const pct = v => v ? Math.round(v * 100) + '%' : 'None';
const speedWord = v => v >= 2.5 ? 'Fast' : v >= 1.5 ? 'Medium' : v >= .9 ? 'Slow' : 'Very slow';
const einfoEl = $('einfo');
function selectEnemy(e) {
  closeMenus(); ui.enemy = e; ui.enemyGone = 0; einfoEl.hidden = false; ui.openT = performance.now(); document.body.classList.add('sel');
  const d = e.def;
  $('edot').style.background = hex(ECOL[e.type]);
  $('ename').textContent = d.title;
  $('edesc').textContent = d.desc;
  updateEnemyCard(0, true);
}
let ecache = '';
function updateEnemyCard(dt, force) {
  const e = ui.enemy; if (!e) return;
  if (!e.alive) {
    if (!ui.enemyGone) { ui.enemyGone = performance.now(); $('ehp').style.width = '0%'; $('ekv').innerHTML = `<span>Status</span><div>${e.hp <= 0 ? 'Defeated' : 'Reached the castle'}</div>`; eRing.visible = false; }
    else if (performance.now() - ui.enemyGone > 1300) closeMenus();
    return;
  }
  const s = e.type === 'boss' ? 2.4 : e.type === 'brute' ? 1.5 : e.type === 'soldier' ? 1.05 : .85;
  putRing(eRing, e.x, e.z, s, '#ff5a4a');
  const f = Math.max(0, e.hp / e.maxHp), slowed = e.slow > 0, burning = isBurning(G, e);
  const key = `${Math.ceil(e.hp)}|${slowed}|${burning}`;
  if (!force && key === ecache) return; ecache = key;
  $('ehp').style.width = f * 100 + '%';
  $('ehp').style.background = f > .6 ? 'var(--go)' : f > .3 ? '#f2c94c' : 'var(--bad)';
  const d = e.def, rew = killReward(G, e);
  const st = [slowed && 'slowed', burning && 'burning'].filter(Boolean).join(', ');
  $('ekv').innerHTML = [
    ['Health', `${Math.ceil(e.hp)} / ${Math.ceil(e.maxHp)}`],
    ['Speed', `${speedWord(d.speed)} (${d.speed} tiles/s)${st ? ' · ' + st : ''}`],
    ['Moves', d.air ? 'Flying' : 'On the ground'],
    ['Reward', `${rew} gold`],
    ['Castle damage', d.dmg],
    ['Attack', atkText(e.type)],
    ['Armor', pct(d.armor) + (d.armor ? ' less physical damage' : '')],
    ['Magic resist', pct(d.mr) + (d.mr ? ' less magic damage' : '')],
    ['Weak to', d.weak],
  ].map(([a, b]) => `<span>${a}</span><div>${b}</div>`).join('');
}
$('eclose').addEventListener('click', () => { if (!fresh()) closeMenus(); });
// --- soldier info card (same card as enemies, blue ring)
const tw0 = so => !towers.includes(so.host); // Militia Call's soldiers have no barracks
function selectSoldier(so) {
  closeMenus(); ui.soldier = so; ui.enemyGone = 0; einfoEl.hidden = false; ui.openT = performance.now(); document.body.classList.add('sel');
  $('edot').style.background = '#2a52c8'; $('ename').textContent = so.name;
  const tw = so.host, lvl = tw.spec ? `${SPEC.barracks[tw.spec].name} barracks, rank ${tw.rank}` : `level ${Math.min(tw.lvl, 3)} Barracks`;
  $('edesc').textContent = HEROES[so.type]?.lore || SOL_INFO[so.type][1] + (tw0(so) ? ' Called by Militia Call; heads home after 12 s.' : ' Serves at a ' + lvl + '.');
  updateSoldierCard(0, true);
}
let scache = '';
function updateSoldierCard(dt, force) {
  const so = ui.soldier; if (!so) return;
  if (!so.alive) {
    if (!ui.enemyGone) { ui.enemyGone = performance.now(); $('ehp').style.width = '0%'; $('ekv').innerHTML = `<span>Status</span><div>Fell in battle. A new soldier comes out in ${so.st.resp}s.</div>`; eRing.visible = false; }
    else if (performance.now() - ui.enemyGone > 1800) closeMenus();
    return;
  }
  putRing(eRing, so.x, so.z, .75, '#4aa8ff');
  const st = so.st, f = Math.max(0, so.hp / so.maxHp), e = so.target && so.target.alive ? so.target : null;
  const hero = HEROES[so.type], RL = HERO_ABILITIES['rally-the-line'];
  const ry = G?.hero ? bannerHaste(G, so, hero ? RL.boost : RL.haste) - 1 : 0; // Rally: soldiers 30%, Aldric 20%
  const doing = e ? ((so.type === 'corwin' || st.ranged && (e.def.air || Math.hypot(so.x - e.x, so.z - e.z) > 1.2)) ? 'Attacking ' : 'Fighting ') + e.def.title : hero ? 'Ready' : 'Guarding the rally point';
  const key = `${Math.ceil(so.hp)}|${doing}|${ry}`; if (!force && key === scache) return; scache = key;
  $('ehp').style.width = f * 100 + '%'; $('ehp').style.background = f > .6 ? 'var(--go)' : f > .3 ? '#f2c94c' : 'var(--bad)';
  $('ekv').innerHTML = [
    ['Unit', hero?.title || SOL_INFO[so.type][0]],
    ['Health', `${Math.ceil(so.hp)} / ${so.maxHp}`],
    ['Damage', `${+st.dmg.toFixed(1)} per hit, every ${ry ? `<b class="rly">${+(st.rate / (1 + ry)).toFixed(2)}s</b>` : st.rate + 's'}`],
    ...(st.ranged ? [['Range', `Arrows up to ${reach(st.ranged).toFixed(1)} tiles, ground and air`]] : []),
    ...(st.holy ? [['Holy strike', `${st.holy} true damage every ${st.holyN === 3 ? '3rd' : '4th'} hit`]] : []),
    ['Armor', pct(st.armor) + (st.armor ? ' less physical damage' : '')],
    ['Magic resist', pct(st.mr) + (st.mr ? ' less magic damage' : '')],
    ...(hero ? [] : [['Heals', `${Math.round((st.heal || st.regen || SOL_REGEN) * 100)}% health per second out of combat`]]),
    tw0(so) ? ['Leaves in', `${Math.ceil(so.ttl || 0)} s`] : ['Respawn', `${st.resp}s after falling`],
    ['Now', doing],
  ].map(([a, b]) => `<span>${a}</span><div>${b}</div>`).join('') + (ry ? `<div class="rly kv-wide">Rally the Line: attacks ${dpct(ry)} faster.</div>` : '');
}

// --- almanac: towers, enemies and heroes, with painted art
const TINFO = {
  arrow: { kind: 'phys', desc: 'A wooden lookout with a sharp-eyed archer. Cheap and quick to fire, and one of the few towers that can shoot down bats.', tip: 'Build a couple early. Set one to Strongest when ogres arrive.' },
  cannon: { kind: 'phys', desc: 'A stone tower with a turning cannon. Its shells arc over the battlefield and burst among packed enemies.', tip: 'Place it where the path bends back on itself so each blast catches more enemies.' },
  frost: { kind: 'magic', desc: 'A floating crystal that fires ice shards. Enemies it hits slow down and freeze over.', tip: 'Pair it with Cannons and Flame Towers: slowed enemies stay in their range longer.' },
  tesla: { kind: 'magic', desc: 'A copper coil that throws lightning from enemy to enemy, hitting several at once.', tip: 'Strong against crowds and bats. Expensive, so upgrade one before building a second.' },
  flame: { kind: 'true', desc: 'A brick furnace with a nozzle that sprays a cone of fire and leaves enemies burning.', tip: 'Short range: put it right next to the path, ideally at a corner.' },
  barracks: { kind: 'phys', desc: 'A barracks that sends soldiers to block the road and fight enemies hand to hand.', tip: 'Put the rally point inside your towers\u2019 range, so enemies held by soldiers are shot while they fight.' },
  drum: { kind: 'sup', desc: 'A war drum that makes the towers around it fire faster. It deals no damage itself.', tip: 'Build it in the middle of your strongest towers. A tower near two drums gets only the stronger boost, so spread drums out.' },
};
const bookEl = $('book'), bkB = $('bkb');
const bk = { tab: 'towers', id: 'arrow', lvl: 1, rank: 1, filter: 'All', wasPaused: false, titleWas: false };
// level helpers: 1, 2, 3, then 'a' or 'b' (level 4)
const lvStat = (t, l) => typeof l === 'number' ? tStat(t, l) : specStat(t, l);
const lvCost = (t, l) => l === 1 ? TT[t].cost : l === 2 ? UPC[t][0] : l === 3 ? UPC[t][1] : SPEC[t][l].cost;
const lvName = (t, l) => typeof l === 'number' ? 'Level ' + l : SPEC[t][l].name;
const lvPrev = l => l === 1 ? null : typeof l === 'number' ? l - 1 : 3;
const lvTotal = (t, l) => { let s = 0; for (let k = l; k != null; k = lvPrev(k)) s += lvCost(t, k); return s; };
const MX = { dmg: 0, range: 0, spd: 0, dps: 0 };
for (const t of TYPES) for (const l of [1, 2, 3, 'a', 'b']) { const s = lvStat(t, l); MX.dmg = Math.max(MX.dmg, s.dmg); MX.range = Math.max(MX.range, reach(s.range)); MX.spd = Math.max(MX.spd, 1 / s.rate); MX.dps = Math.max(MX.dps, s.dps); }
// share of a tower's damage that gets through an enemy's defences; null = cannot reach it
const effOf = (t, d) => d.air && !TT[t].air ? null : DTYPE[t] === 'phys' ? 1 - d.armor : DTYPE[t] === 'magic' ? 1 - d.mr : 1;
const effCol = v => `hsl(${Math.round(v * 125)} 62% ${48 + v * 8}%)`;
const r1 = v => Math.round(v * 10) / 10;
const dl = (a, b, low) => { if (b == null) return ''; const d = a - b; if (Math.abs(d) < .005) return ''; const good = low ? d < 0 : d > 0; return `<span class="${good ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${Math.abs(d) < 1 ? d.toFixed(2) : r1(d)}</span>`; };
const ringH = (lab, v, col, big) => `<span class="ring${big ? ' big' : ''}"><i style="--p:${Math.round(v * 100)};--rc:${col}"><span>${Math.round(v * 100)}%</span></i>${lab}</span>`;
const EFILT = { All: () => true, Flying: d => d.air, Armoured: d => d.armor >= .5, 'Magic resist': d => d.mr >= .5, Fast: d => d.speed >= 2, Boss: (d, k) => k === 'boss' };
const KIND = { phys: 'Reduced by armour', magic: 'Reduced by magic resist', true: 'Ignores armour and magic resist' };
const ALM_ART = Object.fromEntries(Object.entries(import.meta.glob('./art/almanac/*.webp', { eager: true, import: 'default' })).map(([p, url]) => [p.split('/').pop().slice(0, -5).replace('_', ':'), url]));
// ---- almanac: art, one-sentence descriptions and per-form mechanics
const ALM_DESC = {
  arrow: { 1: 'A wooden lookout whose archer fires quick, cheap arrows at ground and air.', 2: 'Sturdier timbers and a sharper eye make every arrow hit harder.', 3: NOTE.arrow(3), a: 'One master marksman fires huge, slow shots at the strongest enemy.', b: SPEC.arrow.b.desc },
  cannon: { 1: 'A turning cannon lobs shells that burst among packed enemies.', 2: 'A reinforced barrel hits harder with a wider blast.', 3: 'Twin barrels take turns firing for twice the pressure.', a: 'A huge mortar shells the far road and punches through armor, but cannot hit anything close.', b: 'A flared barrel blasts a short cone of shot at everything in front.' },
  frost: { 1: 'A floating crystal fires ice shards that slow whatever they hit.', 2: 'Its shards now chill nearby enemies too.', 3: 'Colder, faster shards slow crowds for longer.', a: 'Heavy shards nearly stop the strongest enemy in its tracks.', b: 'Shards shatter on impact and slow every enemy around them.' },
  tesla: { 1: 'A copper coil throws lightning that jumps from enemy to enemy.', 2: 'More coils mean stronger bolts and one more jump.', 3: 'A reinforced coil chains through five enemies at once.', a: 'Lightning arcs through eight enemies and barely weakens as it jumps.', b: 'A constant beam grows stronger the longer it holds one target.' },
  flame: { 1: 'A brick furnace sprays a cone of fire that leaves enemies burning.', 2: 'Hotter flames reach further and burn harder.', 3: 'A reinforced furnace scorches everything in a long cone.', a: 'Leaves pools of burning napalm on the road for enemies to walk through.', b: 'A white-hot jet melts the strongest enemy in front of it.' },
  barracks: { 1: 'Three footmen guard a rally point on the road and fight anything that comes close.', 2: 'Shieldbearers in mail hold the line longer.', 3: 'Armored knights block the road and hit hard.', a: 'Holy Paladins heal between fights and smite with every fourth blow.', b: 'Three Rangers shoot ground and air. On the road they block; off it they stand on Overwatch.' },
  drum: { 1: 'A battle drum on a draped stage. Towers nearby fire faster.', 2: 'Two drums and braziers: a bigger, stronger beat.', 3: 'A sun drum atop a stone tower, heard across the field.', a: 'A great war horn. Boosted towers fire faster and shoot further.', b: 'A cursed totem. Enemies near it take extra damage from everything.' },
};
// extra stats that used to live in the description (values from the game's own formulas)
function almExtra(t, l, r = 1) {
  const n = typeof l === 'number' ? l : 0, N = (k, v, u = '', dp = 0) => ({ k, n: v, u, dp }), S = (k, v) => ({ k, s: v });
  if (t === 'arrow') return l === 'a' ? [N('Arrows per attack', 1), S('Targets', 'Strongest')]
    : [N('Max arrows per attack', l === 'b' || n === 3 ? 2 : 1), ...(n === 3 ? [N('Second arrow damage', ARCHER_SECOND_ARROW * 100, '%')] : [])];
  if (t === 'cannon') return l === 'a' ? [N('Splash radius', 2.8 + .2 * r, ' tiles', 1), N('Armor ignored', Math.round(mortarPierce(r) * 100), '%'), N('Blind spot', mortarDead(), ' tiles')]
    : l === 'b' ? [S('Blast cone', '70°')] : [N('Splash radius', 1.8 + .25 * (n - 1), ' tiles', 2)];
  if (t === 'frost') return l === 'a' ? [N('Slow', 75, '%'), N('Slow time', 2 + r, 's'), S('Targets', 'Strongest')]
    : l === 'b' ? [N('Slow', 55, '%'), N('Slow time', 2.5, 's', 1), N('Slow area', 1.3 + .3 * r, ' tiles', 1)]
    : [N('Slow', 100 - Math.round((.55 - .07 * n) * 100), '%'), N('Slow time', 2 + .5 * n, 's', 1), ...(n >= 2 ? [S('Slow area', 'Nearby enemies')] : [])];
  if (t === 'tesla') return l === 'a' ? [N('Enemies chained', 7 + r)] : l === 'b' ? [N('Beam build-up', overloadCap(r), 'x', 2)] : [N('Enemies chained', 2 + n)];
  return l === 'a' ? [N('Napalm pools', 3 + r, 's')] : l === 'b' ? [S('Targets', 'Strongest')] : [S('Area', 'Cone')];
}
// every number on a tower card, so the previous level or rank can be compared against it
function almStats(t, l, r = 1) {
  if (t === 'drum') { const b = drumStat(l, typeof l === 'number' ? 1 : r);
    return [{ k: 'Fire rate boost', pre: '+', n: Math.round(b.haste * 100), u: '%' }, { k: 'Radius', n: reach(b.rad), u: ' tiles', dp: 1 },
      ...(b.rngB ? [{ k: 'Tower range boost', pre: '+', n: Math.round(b.rngB * 100), u: '%' }] : []), ...(b.hex ? [{ k: 'Enemy damage taken', pre: '+', n: Math.round(b.hex * 100), u: '%' }] : []),
      { k: 'Stacking', s: 'Strongest drum only' }, { k: 'Damage', s: 'None' }, { k: 'Type', s: 'Support' }]; }
  if (t === 'barracks') { const b = barrStat(l, typeof l === 'number' ? 1 : r);
    return [{ k: 'Soldiers', n: b.n }, { k: 'Soldier health', n: b.hp, dp: 0 }, { k: 'Damage', n: b.dmg, u: ' per hit', dp: 1 }, { k: 'Attack speed', pre: 'every ', n: b.rate, u: 's', dp: 1, low: true },
      { k: 'Armor', n: Math.round(b.armor * 100), u: '%' }, ...(b.mr ? [{ k: 'Magic resist', n: Math.round(b.mr * 100), u: '%' }] : []), { k: 'Respawn', n: b.resp, u: 's', low: true }, { k: 'Detection radius', n: reach(b.rad), u: ' tiles', dp: 1 },
      ...(b.ranged ? [{ k: 'Arrow range', n: reach(b.ranged), u: ' tiles', dp: 1 }] : []), { k: 'Heals', s: Math.round((b.heal || b.regen || SOL_REGEN) * 100) + '% health/s out of combat' }, ...(b.holy ? [{ k: 'Holy strike', n: b.holy, u: ` true damage, every ${b.holyN === 3 ? '3rd' : '4th'} hit` }] : []),
      { k: 'Hits', s: b.ranged ? 'Ground and air' : 'Ground only, blocks' }, { k: 'Type', s: 'Physical' }]; }
  const s = typeof l === 'number' ? tStat(t, l) : specStat(t, l, r), sk = typeof l === 'number' ? null : l, tg = v => v ? `+${Math.round(v * 100)}%` : '';
  const dps = t === 'arrow' ? [{ k: 'Single-target DPS', n: s.dmg / s.rate, dp: 1 }] : [{ k: 'Damage per sec', n: s.dps, dp: 0 }];
  if (t === 'arrow' && (l === 3 || l === 'b')) dps.push({ k: 'DPS with two targets', n: l === 3 ? s.dmg / s.rate * (1 + ARCHER_SECOND_ARROW) : s.dps, dp: 1 });
  return [{ k: 'Damage', n: s.dmg, u: ' per hit', dp: s.dmg < 10 || (s.dmg < 100 && Math.abs(s.dmg - Math.round(s.dmg)) > .05) ? 1 : 0, sk: tg(skMod(t, 'dmg', sk)) }, { k: 'Attack speed', pre: 'every ', n: s.rate, u: ' s', dp: 2, low: true, sk: tg(skMod(t, 'rate', sk)) },
    { k: 'Range', n: reach(s.range), u: ' tiles', dp: 1, sk: tg(skMod(t, 'rng', sk)) }, ...dps, ...almExtra(t, l, r),
    { k: 'Hits', s: TT[t].air ? 'Ground and air' : 'Ground only' }, { k: 'Type', s: DNAME[DTYPE[t]] }];
}
const almFmt = (v, dp) => (+v.toFixed(dp)).toString();
// a specialisation's ability cards: Rank I / II / III side by side (a one-value stat is the same at every rank)
function almAbilities(t, l) {
  const list = ABILITIES[t]?.[l]; if (!list) return '';
  const cell = (vs, u = '') => vs.length === 1 ? `<b style="grid-column:span 3">${almNum(vs[0])}${u}</b>` : vs.map(v => `<b>${almNum(v)}${u}</b>`).join('');
  const card = a => `<div class="al-ab${a.reserve ? ' rsv' : ''}"><div class="al-abh"><b>${a.name}</b>${a.reserve ? '<span class="al-rsv">War Council</span>' : ''}</div>
    <div class="al-abc"><span>${coinI}${a.gold.join(' / ')}</span>${a.cd ? `<span>${[].concat(a.cd).join(' / ')} s cooldown</span>` : ''}</div><p>${a.text}</p>
    <div class="al-abs"><i></i><u>I</u><u>II</u><u>III</u>${a.stats.map(([k, vs, u]) => `<span>${k}${u && !/^[%°×]/.test(u) ? ` <small>${u.trim()}</small>` : ''}</span>${cell(vs, u && /^[%°×]/.test(u) ? u : '')}`).join('')}</div></div>`;
  return `<div class="al-abl"><div class="al-cmp">Abilities · a tower buys any two</div>${list.map(card).join('')}</div>`;
}
function almStatHTML(cur, prev) {
  return cur.map(c => {
    if (c.s) return `<div><em>${c.k}:</em> ${c.s}</div>`;
    const p = prev && prev.find(q => q.k === c.k && q.n != null);
    let d = '';
    if (p) { const v = +(+c.n.toFixed(c.dp) - +p.n.toFixed(c.dp)).toFixed(c.dp); if (v) { const good = c.low ? v < 0 : v > 0; d = ` <span class="${good ? 'al-up' : 'al-dn'}">(${v > 0 ? '+' : ''}${almFmt(v, c.dp)})</span>`; } }
    return `<div><em>${c.k}:</em> ${c.pre || ''}${almFmt(c.n, c.dp)}${c.u || ''}${d}${c.sk ? ` <span class="al-sk" title="From your skill tree">${c.sk} tree</span>` : ''}</div>`;
  }).join('');
}
const almArt = (t, l) => ALM_ART[t + '-' + l];
const almEArt = k => ALM_ART['e:' + k];
const ALM_SHORT = { 'Siege Mortar': 'Mortar', Scattergun: 'Scatter', 'Deep Freeze': 'Freeze', 'Glacier Field': 'Glacier' };
const KCOL = { phys: '#8f561a', magic: '#6a3fc6', true: '#b4380e', sup: '#a8701a' };
const almNum = v => v < 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v));
const coinI = '<i class="al-coin" aria-hidden="true"></i>';
function renderBook() { SKILL_VIEW = skCompute(loadSave()); try { renderBook0(); } finally { SKILL_VIEW = null; } }
function renderBook0() {
  bookEl.querySelectorAll('.tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === bk.tab); b.setAttribute('aria-pressed', b.dataset.tab === bk.tab); });
  if (bk.tab === 'towers') {
    const t = bk.id, l = bk.lvl, dk = DTYPE[t], spec = typeof l !== 'number', rk = spec ? bk.rank || 1 : 1;
    const cur = almStats(t, l, rk), prev = spec ? (rk > 1 ? almStats(t, l, rk - 1) : null) : (l > 1 ? almStats(t, l - 1) : null);
    const rcost = r => r === 1 ? lvCost(t, l) : rankCost(t, l, r);
    const pk = (k, lv) => { const on = k === t && lv === l, sp = typeof lv !== 'number';
      return `<button class="pk${on ? ' on' : ''}" data-id="${k}" data-lv="${lv}" aria-pressed="${on}" aria-label="${lvName(k, lv)}, ${lvCost(k, lv)} gold">
        <span class="st${sp ? ' sp' : ''}"><b>${lvName(k, lv)}</b><b>${sp ? ALM_SHORT[SPEC[k][lv].name] || SPEC[k][lv].name : 'Lv ' + lv}</b></span><img alt="" src="${almArt(k, lv)}"><span class="cs">${coinI}${lvCost(k, lv)}</span></button>`; };
    const cmp = spec ? (rk > 1 ? `Compared with rank ${rk - 1}` : 'Rank 1 is the baseline') : l > 1 ? `Compared with level ${l - 1}` : '';
    bkB.innerHTML = `<div class="al-l">${TYPES.map(k => `<div class="al-row"><div class="al-rn"><b>${TT[k].name}</b><span class="al-kd" style="background:${KCOL[DTYPE[k]]}">${DNAME[DTYPE[k]]}</span></div>${[1, 2, 3, 'a', 'b'].map(lv => pk(k, lv)).join('')}</div>`).join('')}</div>
      <section class="al-r" aria-live="polite"><div class="al-stage"><img alt="${lvName(t, l)}" src="${almArt(t, l)}">${t === 'barracks' && ALM_ART['u:' + BARR[l].unit] ? `<img class="al-unit" alt="${BARR[l].unit}" src="${ALM_ART['u:' + BARR[l].unit]}">` : ''}
        <div class="al-ban"><span>${spec ? SPEC[t][l].name + ' · Rank ' + rk : TT[t].name + ' · Level ' + l}</span><span class="al-cost">${coinI}${spec ? rcost(rk) : lvCost(t, l)}</span></div></div>
        <div class="al-body"><p>${ALM_DESC[t][l]}</p>
          ${spec ? `<div class="al-ranks" role="group" aria-label="Rank">${[1, 2, 3].map(r => `<button data-rank="${r}" class="${r === rk ? 'on' : ''}" aria-pressed="${r === rk}"><span class="al-stars">${'★'.repeat(r)}${'☆'.repeat(3 - r)}</span>Rank ${r}<small>${r === 1 ? '' : '+'}${rcost(r)} gold</small></button>`).join('')}</div>` : ''}
          ${cmp ? `<div class="al-cmp">${cmp}</div>` : ''}<div class="al-st">${almStatHTML(cur, prev)}</div>
          ${(() => { const has = SK[t] ? SK[t].nodes.filter(n => skH(t + '.' + n[0])).map(n => n[4]) : []; return has.length ? `<div class="al-skl"><b>Skill tree:</b> ${has.join(', ')}</div>` : ''; })()}
          ${spec ? almAbilities(t, l) : ''}<div class="al-tip">${TINFO[t].tip}</div></div></section>`;
  } else if (bk.tab === 'heroes') {
    renderHeroBook(bk.id);
  } else {
    const k = bk.id, d = enemyGuide(k), FM = d.map || MAP, g = FM.growth[0]; // health on the map where it first appears
    const res = (lab, v, what, col) => `<div title="${v > 0 ? `Blocks ${Math.round(v * 100)}% of ${what} damage` : `No ${what} resistance`}"><em>${lab}</em>${v > 0
      ? `<span class="al-bars" style="--rc:${col}" role="img" aria-label="${lab} ${Math.round(v * 100)}%">${[0, 1, 2, 3, 4].map(i => `<i${v >= (i + 1) * .2 - .001 ? ' class="on"' : ''}></i>`).join('')}</span>` : '<span>None</span>'}</div>`;
    bkB.innerHTML = `<div class="al-l"><div class="al-eg">${Object.keys(ED).map(id => `<button class="ek${id === k ? ' on' : ''}" data-id="${id}" aria-pressed="${id === k}"><img alt="" src="${almEArt(id)}"><span>${ED[id].title}</span></button>`).join('')}</div></div>
      <section class="al-r" aria-live="polite"><div class="al-stage en"><img alt="${d.title}" src="${almEArt(k)}">
        <div class="al-ban"><span>${d.title}</span><span class="al-tag">${d.air ? 'Flying' : 'Ground'}</span></div></div>
        <div class="al-body"><p>${d.desc.replace(/armour/g, 'armor')}</p>
          <div class="al-st"><div><em>Health:</em> ${d.hp}</div><div><em>Speed:</em> ${d.speed} tiles/s</div><div><em>Bounty:</em> ${d.bounty} gold</div><div><em>Castle damage:</em> ${d.dmg}</div><div style="grid-column:1/-1"><em>Attack:</em> ${d.attack}</div><div><em>First seen:</em> ${d.firstSeen}</div></div>
          <div class="al-res">${res('Armor', d.armor, 'physical', '#8f561a')}${res('Magic resist', d.mr, 'magic', '#6a3fc6')}</div>
          <div class="al-waves"><em>Health by wave:</em>${[1, 5, 10].map(w => `<span>Wave ${w} · ${Math.round(d.hp * FM.hpBase * Math.pow(g, w - 1))}</span>`).join('')}<small>+${Math.round((g - 1) * 100)}% per wave on ${FM.name}</small></div>
          <div class="al-tip"><em>Weak to:</em> ${d.weak}</div></div></section>`;
  }
}
bkB.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || !bkB.contains(b)) return;
  const ds = b.dataset;
  if (ds.rank) { bk.rank = +ds.rank; renderBook(); return; }
  if (!ds.id) return;
  bk.id = ds.id; bk.rank = 1; if (ds.lv) bk.lvl = isNaN(+ds.lv) ? ds.lv : +ds.lv;
  renderBook();
  if (matchMedia('(max-width:860px)').matches) bkB.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
});
function openBook() {
  bk.titleWas = !$('title').hidden; $('title').hidden = true;
  if (game.mode === 'play' && game.state === 'play') { bk.wasPaused = game.paused; game.paused = true; }
  closeMenus(); bookEl.hidden = false; renderBook();
}
function closeBook() {
  bookEl.hidden = true;
  if (bk.titleWas) $('title').hidden = false;
  if (game.mode === 'play' && game.state === 'play') game.paused = bk.wasPaused;
}
bookEl.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { bk.tab = b.dataset.tab; bk.id = { towers: 'arrow', enemies: 'runner', heroes: 'aldric' }[bk.tab]; bk.lvl = 1; bkB.scrollTop = 0; renderBook(); }));
$('bkclose').addEventListener('click', closeBook);
bookEl.addEventListener('click', e => { if (e.target === bookEl) closeBook(); });
$('bbook2').addEventListener('click', openBook);

// --- per-frame UI
function updatePlayUI(dt) {
  const playing = game.mode === 'play' && game.state === 'play';
  if (!playing && (ui.spot || ui.sel || ui.enemy || ui.soldier)) closeMenus();
  updateEnemyCard(dt); updateSoldierCard(dt);
  if (ui.spot) {
    const [sx, sy] = flatXY(ui.spot.x, ui.spot.z), x = clamp(sx, 140, innerWidth - 140), y = clamp(sy, 140, innerHeight - 140);
    ringEl.style.transform = `translate(${x}px,${y}px)`; if (!tipEl.hidden) placeTip(x, y, 140, 158);
    ringBtns.forEach(b => { const poor = game.gold < TT[b.dataset.t].cost; b.classList.toggle('poor', poor); ringEl.querySelector(`[data-tag="${b.dataset.t}"]`).classList.toggle('poor', poor); });
  }
  if (ui.sel) {
    if (!towers.includes(ui.sel)) closeMenus();
    else {
      const [sx, sy] = flatXY(ui.sel.x, ui.sel.z), x = clamp(sx, 150, innerWidth - 150), y = clamp(sy, 160, innerHeight - 120);
      tringEl.style.transform = `translate(${x}px,${y}px)`; renderRing(false); placeTip(x, y, 160, 104);
    }
  }
  if (game.mode === 'play') updateCtrl();
  updateSpellBar();
  updateHeroHUD();
  updatePauseCard();
}

// ================================================================ hero controls and effects
const HERO_ART = Object.fromEntries(Object.entries(import.meta.glob(['./art/heroes/ab-*.webp', './art/heroes/*-determined.webp'], { eager: true, import: 'default' })).map(([p, url]) => [p.split('/').pop().slice(0, -5), url]));
const abilitiesFor = key => Object.entries(HERO_ABILITIES).filter(([, a]) => a.hero === key);
const heroBadge = key => key === 'aldric' ? heroPortrait(key) : BADGE['hero-' + key];
const HERO_ACTION_LABEL = { 'rally-the-line': 'Rally', 'shield-wall': 'Wall', 'the-gate-holds': 'Gate', kindle: 'Kindle', 'ashen-ward': 'Ward', 'undying-coal': 'Coal' };
let heroChoice = 'aldric', hudHeroKey, heroHudCache = '';
const heroHud = $('heroHud');
// The heroes a level offers: none at Millbrook Lane, Aldric alone in Greenvale (Corwin isn't recruited yet), both after.
function levelHeroes(i) {
  const L = LEVELS[i];
  if (!L || L.noHero) return [];
  return Object.keys(HEROES).filter(k => k === 'aldric' || L.area > 0 || loadSave().dev);
}
function renderHeroPicker(id) {
  const el = $(id), keys = levelHeroes(camp.level ?? 0);
  if (keys.length && !keys.includes(heroChoice)) heroChoice = keys[0];
  el.innerHTML = keys.length < 2 ? '' : keys.map(key => { const h = HEROES[key];
    return `<button type="button" data-hero="${key}" aria-pressed="${key === heroChoice}"><img src="${key === 'aldric' ? aldricSelectArt : heroBadge(key)}" alt=""><span><b>${h.name}</b><small>${h.role}</small></span></button>`; }).join('');
  el.hidden = keys.length < 2;
  if (id === 'briefHeroes') $('bHeroSect').hidden = el.hidden;
}
for (const id of ['briefHeroes', 'retryHeroes']) $(id).addEventListener('click', e => {
  const b = e.target.closest('[data-hero]');
  if (b) { heroChoice = b.dataset.hero; renderHeroPicker(id); }
});
const heroPassiveText = key => key === 'aldric'
  ? `Blocks up to ${HEROES.aldric.blocks} enemies, and each swing also hits the others he holds for ${HEROES.aldric.cleave * 100}% damage. Nearby soldiers take ${HEROES.aldric.protection * 100}% less damage within ${reach(HEROES.aldric.aura).toFixed(1)} tiles.`
  : `Enemies within ${reach(HEROES.corwin.aura).toFixed(1)} tiles lose ${HEROES.corwin.resistLoss * 100} percentage points of magic resist and cannot be healed.`;
function renderHeroBook(key) {
  const h = HEROES[key];
  bkB.innerHTML = `<div class="al-l hero-choices"><div class="al-eg">${Object.entries(HEROES).map(([id, d]) => `<button class="ek${id === key ? ' on' : ''}" data-id="${id}" aria-pressed="${id === key}"><img alt="" src="${heroBadge(id)}"><span>${d.name}</span></button>`).join('')}</div></div>
    <section class="al-r" aria-live="polite"><div class="al-stage en"><img alt="${h.name}" src="${ALM_ART['u:' + key]}"><div class="al-ban"><span>${h.name}</span><span class="al-tag">${h.title}</span></div></div>
    <div class="al-body"><p>${h.lore}</p><div class="al-st"><div><em>Health</em> ${h.hp}</div><div><em>Attack</em> ${h.dmg} ${key === 'aldric' ? 'physical' : 'magic'} every ${h.rate} s</div></div>
    <dl class="hero-book"><div><div><dt>${h.passive}</dt><dd>${heroPassiveText(key)}</dd></div></div>
    ${abilitiesFor(key).map(([k, a]) => `<div><img src="${HERO_ART['ab-' + k]}" alt=""><div><dt>${a.name}${a.cd ? ` <small>${a.cd} s recharge</small>` : ''}</dt><dd>${HERO_ABILITY_TEXT[k]}</dd></div></div>`).join('')}</dl></div></section>`;
}
const HERO_KEYS = ['KeyQ', 'KeyW', 'KeyE']; // were the hero's ability keys; the camera still leaves them alone
const heroPortrait = key => HERO_ART[key + '-determined'];
function makeHeroHUD(key) {
  hudHeroKey = key;
  heroHudCache = '';
  if (!key) { heroHud.replaceChildren(); return; }
  const h = HEROES[key];
  heroHud.dataset.hero = key;
  heroHud.innerHTML = `<div class="hh-top"><button type="button" data-action="move" class="hh-por" aria-label="Move ${h.name}"><img alt="" src="${heroPortrait(key)}" draggable="false"><span class="hh-t"></span></button>
    <div class="hh-id"><div class="hh-nm"><b>${h.name}</b><small>${h.title.replace(/^The /, '')}</small></div>
    <div class="hh-hp"><i role="img"><i></i></i><span></span></div></div></div>
    <div class="hh-ab">${abilitiesFor(key).map(([k, a], i) => `<div><button type="button" class="hab" data-action="${k}"><img alt="" src="${HERO_ART['ab-' + k]}" draggable="false"><span class="hab-t"></span></button><small>${HERO_ACTION_LABEL[k]}</small></div>`).join('')}</div>
    <div class="hh-aim" role="status" hidden><img alt=""><span></span><button type="button" data-cancel>Cancel</button></div>`;
}
/** One ability's look: state (ready, cool, charge, need, spent), the number or word on it, the sweep or charge share, and why it can't be cast. */
function heroAbilityStatus(h, k) {
  const a = HERO_ABILITIES[k], left = Math.max(0, (h.recharge[k] || 0) - G.time);
  if (left > 0) return { state: 'cool', text: Math.ceil(left), p: left / a.cd, why: `Ready in ${Math.ceil(left)} s` };
  if (k === 'the-gate-holds') {
    if (h.hits < a.hits) return { state: 'charge', text: '', p: h.hits / a.hits, why: `Charges as Aldric takes hits: ${h.hits} of ${a.hits}` };
    if (h.gate) return { state: 'need', text: 'Up', why: 'The gate is already raised' };
    if (!heroRoadSpot(G, h.unit, 1.5)) return { state: 'need', text: 'Road', why: 'Move Aldric next to the road' };
  }
  if (k === 'undying-coal') {
    if (h.coalUsed) return { state: 'spent', text: 'Spent', why: 'Used this battle; burning kills still pay extra gold' };
    const n = G.enemies.filter(e => e.alive && isBurning(G, e)).length;
    if (!n) return { state: 'need', text: 'Burn', why: 'Needs a burning enemy' };
    return { state: 'ready', text: '', badge: n, why: '' };
  }
  return { state: 'ready', text: '', why: '' };
}
const AIM_TEXT = { move: 'Tap walkable ground' };
function updateHeroHUD() {
  const h = G?.hero;
  heroHud.hidden = !h || ui.endShown || game.mode !== 'play' || $('ctrl').hidden;
  if (heroHud.hidden) return;
  if (h.key !== hudHeroKey) makeHeroHUD(h.key);
  const { unit } = h, active = unit.alive && game.state === 'play', shield = h.shieldUntil > G.time;
  const hp = unit.alive ? Math.max(0, Math.ceil(unit.hp)) : 0, recovery = Math.max(0, Math.ceil(h.respawnAt - G.time));
  const states = abilitiesFor(h.key).map(([k]) => heroAbilityStatus(h, k));
  const cache = JSON.stringify([active, hp, recovery, ui.heroAim, shield, states.map(s => [s.state, s.text, s.badge, s.p && s.p.toFixed(2)])]);
  if (cache === heroHudCache) return;
  heroHudCache = cache;
  const move = heroHud.querySelector('[data-action="move"]');
  move.disabled = !active || shield;
  move.classList.toggle('down', !unit.alive);
  move.querySelector('.hh-t').textContent = unit.alive ? '' : recovery;
  move.setAttribute('aria-pressed', ui.heroAim === 'move');
  move.dataset.tip = !unit.alive ? `Back on their feet in ${recovery} s` : shield ? 'Holding still behind Shield Wall' : `Move ${HEROES[h.key].name}: tap, then tap walkable ground`;
  const bar = heroHud.querySelector('.hh-hp > i'), share = hp / unit.maxHp;
  bar.firstElementChild.style.width = (share * 100).toFixed(1) + '%';
  bar.classList.toggle('low', unit.alive && share <= .35);
  bar.classList.toggle('down', !unit.alive);
  bar.setAttribute('aria-label', unit.alive ? `Health ${hp} of ${unit.maxHp}` : `Recovering, back in ${recovery} seconds`);
  bar.nextElementSibling.textContent = unit.alive ? `${hp} / ${unit.maxHp}` : `Back in ${recovery} s`;
  abilitiesFor(h.key).forEach(([k, a], i) => {
    const b = heroHud.querySelector(`[data-action="${k}"]`), s = states[i];
    b.className = 'hab ' + s.state + (ui.heroAim === k ? ' on' : '');
    b.style.setProperty('--p', ((s.p || 0) * 100).toFixed(1) + '%');
    b.querySelector('.hab-t').textContent = s.badge || s.text;
    b.disabled = !active || s.state !== 'ready';
    b.setAttribute('aria-pressed', ui.heroAim === k);
    b.setAttribute('aria-label', `${a.name}, casts on its own. ${s.why || 'Ready'}.`);
  });
  const aim = heroHud.querySelector('.hh-aim');
  aim.hidden = !ui.heroAim;
  if (ui.heroAim) {
    aim.querySelector('img').src = heroPortrait(h.key);
    aim.querySelector('span').textContent = 'Move · ' + AIM_TEXT.move;
  }
}
// A canvas click on the hero bypasses the portrait, so guard both ends of a move.
function heroInputBlocked() {
  return !!(talk.id || notice.open || wanted.open ||
    (MAP.key === 'fields' && !tutor.learned.has('talk.fields.open')));
}
function pickHeroAction(k) {
  if (heroInputBlocked()) return;
  const h = G?.hero;
  if (!h?.unit.alive || game.state !== 'play' || game.mode !== 'play') return;
  if (k !== 'move') { msg(`${HERO_ABILITIES[k].name}: ${heroAbilityStatus(h, k).why || 'ready, casts on its own'}`); return; } // skills cast themselves
  if (h.shieldUntil > G.time) { msg('Aldric holds still behind Shield Wall'); return; }
  const prev = ui.heroAim;
  closeMenus();
  if (prev !== k) ui.heroAim = k;
  if (tutor.step?.id === 'fields.hero') document.body.classList.remove('fields-opening');
  heroHudCache = '';
}
heroHud.addEventListener('click', e => {
  if (e.target.closest('[data-cancel]')) { closeMenus(); heroHudCache = ''; return; }
  const b = e.target.closest('[data-action]');
  if (b) pickHeroAction(b.dataset.action);
});
// hovering an ability shows what it does (mouse only), like the spell bar
function heroTip(b) {
  const h = G?.hero, k = b.dataset.action; if (!h) return;
  if (k === 'move') { // the portrait: the hero's passive, and how to move them
    const d = HEROES[h.key];
    tipEl.innerHTML = tipHTML({ title: d.name, col: h.key === 'aldric' ? '#24365a' : '#8a3a08', sub: `Passive: ${d.passive}`, body: heroPassiveText(h.key), foot: b.dataset.tip || '' }); tipEl.hidden = false;
    const r = b.getBoundingClientRect(); placeTip(r.left + r.width / 2, r.top, 10); return;
  }
  if (!HERO_ABILITIES[k]) return;
  const a = HERO_ABILITIES[k], s = heroAbilityStatus(h, k);
  const foot = (a.cd ? `Recharges in ${a.cd} s` : k === 'the-gate-holds' ? `Charges from ${a.hits} hits taken` : 'Once per battle') + ' · casts on its own';
  tipEl.innerHTML = tipHTML({ title: a.name, col: a.hero === 'aldric' ? '#24365a' : '#8a3a08', sub: s.why || 'Ready', body: HERO_ABILITY_TEXT[k], foot }); tipEl.hidden = false;
  const r = b.getBoundingClientRect(); placeTip(r.left + r.width / 2, r.top, 10);
}
heroHud.addEventListener('pointerover', e => { const b = e.target.closest('.hab, .hh-por'); if (b && e.pointerType === 'mouse' && !ui.spot && !ui.sel) heroTip(b); });
heroHud.addEventListener('pointerout', e => { if (!e.relatedTarget?.closest?.('.hab, .hh-por') && !ui.spot && !ui.sel) tipEl.hidden = true; });
function heroAimPoint(k, x, y) {
  return heroMoveSpot(G, groundAt(x, y));
}
function finishHeroAim(x, y) {
  if (heroInputBlocked()) return;
  const target = heroAimPoint(ui.heroAim, x, y);
  if (!target) { msg("Choose open ground or a bridge."); return; }
  eIn.push({ do: 'heroMove', x: target.x, z: target.z });
  closeMenus();
}
cvs.addEventListener('pointermove', e => {
  const k = ui.heroAim;
  if (!k || e.pointerType !== 'mouse' || heroInputBlocked()) return;
  const p = heroAimPoint(k, e.clientX, e.clientY);
  spellRing.visible = false;
  const at = p || groundAt(e.clientX, e.clientY);
  putRing(spellRing, at.x, at.z, .55, p ? '#88bcff' : '#ff5141');
});
// the hero's ability areas on the ground, drawn with the other rings
function heroRings() {
  const h = G?.hero, a = HERO_ABILITIES, time = G?.time, out = [];
  if (!h) return out;
  const add = (p, r, color) => { if (p) out.push({ x: p.x, z: p.z, r, color }); };
  add(h.banner?.until > time && h.banner, a['rally-the-line'].radius, '#8ecaff');
  add(h.shieldUntil > time && h.unit, 1.1, '#c8e3ff');
  add(h.kindle?.until > time && h.kindle, a.kindle.radius, '#ff781f');
  add(h.ward?.until > time && h.ward.tower, a['ashen-ward'].radius, '#ffbd50');
  return out;
}

// ================================================================ HUD
let hudCache = '';
function updateHUD(dt) {
  const road = G ? G.enemies.reduce((n, e) => n + (e.alive ? 1 : 0), 0) : 0;
  const s = `${game.wave}|${game.gold}|${game.hp}|${game.defeated}|${road}`;
  if (s !== hudCache) {
    hudCache = s;
    hud.w.innerHTML = `${game.wave}<small>/${MAP.waves}</small>`;
    hud.g.textContent = game.gold;
    hud.h.textContent = game.hp > 0 ? Math.ceil(game.hp) : 'Fallen';
    hud.b.style.width = (game.hp / game.maxHp * 100) + '%';
    hud.b.style.background = game.hp > 60 ? '#5fd36a' : game.hp > 30 ? '#f2c94c' : '#eb5757';
    hud.bar.setAttribute('aria-label', `Castle health ${Math.max(0, Math.ceil(game.hp))} of ${game.maxHp}`);
    hud.d.textContent = game.defeated;
    hud.road.textContent = road ? `${road} on the road` : '';
  }
  if (msgT > 0) { msgT -= dt; hud.m.style.opacity = clamp(msgT, 0, 1) * .95; }
}


// ---- tutorial tips for later maps (Millbrook Lane's first-time steps are the tutor below)
const TUTS = {};
TUTS.river = [
  { when: () => game.spells && game.spells.includes('militia'), text: 'New: spells, bottom left. Militia Call puts two militiamen on the road. Catapult Barrage lands 3 seconds after you aim, so aim ahead of the enemies. They wake up once you call the first wave. Keys 1 and 2 work too.', done: () => game.spellUsed },
];
TUTS.thorn = [
  { when: () => true, text: 'New tower: the Flame Tower. Short range but huge damage that ignores armor. Build it right beside a bend in the road.', done: () => towers.some(t => t.type === 'flame') },
  { when: () => enemies.some(e => e.type === 'sapper'), text: 'Goblin Sappers stop beside the first tower they reach and knock it out for 5 seconds. Kill them early with archers.', done: null },
  { when: () => towers.some(t => t.lvl >= 3), text: 'Level 3 towers can now specialise. Tap one to choose between its two upgrades.', done: () => towers.some(t => t.spec) },
];
TUTS.frost = [
  { when: () => game.spells && game.spells.includes('nova'), text: 'New spell: Frost Nova freezes every ground enemy in a circle for 2.5 seconds. Bosses are only slowed.', done: () => (game.scd.nova || 0) > 0 },
  { when: () => game.gate && game.gate.towers.includes('drum'), text: 'New tower: the War Drum. It deals no damage, but towers inside its radius fire faster. Build it among your best towers.', done: () => towers.some(t => t.type === 'drum') },
];
TUTS.mire = [
  { when: () => game.gate && game.gate.towers.includes('barracks'), text: 'New tower: the Barracks. Its soldiers block the road and fight. Tap a Barracks, then its flag button, to move the rally point.', done: () => towers.some(t => t.type === 'barracks') },
  { when: () => towers.some(t => t.type === 'barracks') && enemies.some(e => e.type === 'shaman'), text: 'Goblin Shamans strike soldiers from range, so your soldiers have to walk over to them.', done: null },
];
const tut = { i: 0, shown: -1, t: 0 };
function tutReset() { tut.i = 0; tut.shown = -1; tut.t = 0; $('tut').hidden = true; $('tut').querySelector('.tut-k').textContent = 'Tip'; $('tutOk').hidden = false; $('tutOk').textContent = 'Got it'; }
function tutTick(dt) {
  talkTick(dt); if (abToastT > 0 && (abToastT -= dt) <= 0) abToastClose();
  // Introduce Frost before Tam speaks. Keep the opening scene queued until dismissal.
  if (MAP.key === 'fields' && game.wave === 0) {
    ntTick();
    if (notice.open && !notice.ab) return;
  }
  if (tutorRun()) { tutorTick(dt); wantedTick(); ntTick(); return; }
  wantedTick(); ntTick();
  document.body.classList.remove('hero-spotlight', 'tut-lock', 'tut-wave', 'tut-dim', 'tut-build', 'tut-quiet', 'tut-basic'); delete document.body.dataset.tutBuild; tutor.pan = tutor.flow = null; tutorFlowTick(dt); // the Send wave preview's chevrons, on every map
  const TL = TUTS[MAP.key], on = TL && game.mode === 'play' && game.state === 'play' && !game.paused;
  if (!on) { if (!$('tut').hidden && game.state !== 'play') $('tut').hidden = true; return; }
  const step = TL[tut.i]; if (!step) return;
  if (tut.shown !== tut.i) { if (step.when()) { tut.shown = tut.i; tut.t = 0; $('tutT').textContent = step.text; $('tut').hidden = false; } return; }
  tut.t += dt;
  if ((step.done && step.done()) || (!step.done && tut.t > 11)) { tut.i++; $('tut').hidden = true; }
}
$('tutOk').addEventListener('click', () => {
  if (tutorRun()) {
    if (tutor.step?.id === 'fields.hero') closeMenus();
    tutorAck(); return;
  }
  tut.i++; $('tut').hidden = true;
});

// ---- the first-time tutor (src/tutorial.ts, docs/TUTORIAL.md): Hessa's card, a pointer, holds and camera pans
const tutor = { learned: new Set(), acked: new Set(), nags: 0, nag: null, step: null, pan: null, hold: false, replay: false, autoT: 0, leave: null, heroMoved: false };
const tutPtr = document.createElement('div');
tutPtr.id = 'tutPtr'; tutPtr.className = 'ui'; tutPtr.hidden = true; tutPtr.setAttribute('aria-hidden', 'true');
// On a spot on the map the arrow gets an ink ring that pulses around the spot, and a soft pool of light around it.
// The ring is 85% drawn: its back arc opens behind the sign's post (about 50 of its ~332 units).
const tutRing = document.createElement('div'); // its own element, so it stays on the spot while the arrow moves to a button
tutRing.id = 'tutRing'; tutRing.className = 'ui'; tutRing.hidden = true; tutRing.setAttribute('aria-hidden', 'true');
tutRing.innerHTML = '<svg class="tut-ring" viewBox="-80 -40 160 80"><mask id="tutRingSign"><rect x="-80" y="-40" width="160" height="80" fill="#fff"/><rect x="-25" y="-40" width="50" height="20" fill="#000"/></mask><g mask="url(#tutRingSign)"><ellipse rx="70" ry="32"/><ellipse rx="70" ry="32"/></g></svg>';
const tutPool = document.createElement('div');
tutPool.id = 'tutPool'; tutPool.hidden = true; tutPool.setAttribute('aria-hidden', 'true');
// While a pan step is up, small chevrons stream along its road to show which way the enemies march.
const tutFlow = document.createElement('div');
tutFlow.id = 'tutFlow'; tutFlow.className = 'ui'; tutFlow.hidden = true; tutFlow.setAttribute('aria-hidden', 'true');
document.body.append(tutPool, tutRing, tutPtr, tutFlow);
// ---- hovering the Send wave card runs chevrons along the roads the next wave will take
const peek = { flow: null, opening: null };
// The lanes wave n walks: on the painted Millbrook only the lower road until the split, else every road.
const waveLanes = n => G.map.paths.map((_, i) => i).filter(i => !(G.wideRoad && G.def.painted && n < G.def.painted.split) || i === 0);
// A whole lane for the chevrons: the hand-traced route where the map has one, else the engine's road.
const laneRoute = i => { const R = PAN_ROUTES[MAP.key]?.[i], P = G.map.paths[i]; return polyline(R ? R.map(([x, z]) => ({ x, z })) : Array.from({ length: 61 }, (_, k) => roadPoint(P, P.len * .97 * k / 60))); };
function fieldsFlow() {
  // End the shorter north preview at the junction so the shared road is drawn only once.
  const [west, north] = G.map.paths;
  const join = north.pts.findIndex(p => west.pts.some(q => q.x === p.x && q.z === p.z));
  const approach = join > 0 ? polyline(north.pts.slice(0, join + 1)) : north;
  return { routes: [west, { ...approach, count: FLOW_N / 2 }], phase: 0 };
}
$('bsend').addEventListener('pointerenter', () => {
  if (game.mode !== 'play' || !G || $('bsend').classList.contains('gone')) return;
  const lanes = waveLanes(game.wave + 1);
  peek.flow = MAP.key === 'fields' && lanes.length === 2 ? fieldsFlow() : { routes: lanes.map(laneRoute), phase: 0 };
});
$('bsend').addEventListener('pointerleave', () => { peek.flow = null; });
const tutorOn = () => game.mode === 'play' && MAP.key === 'mill' && game.state === 'play';
// The tutor's steps run on every map that has some (Millbrook Lane and Fields); only Millbrook locks the build ring and spells.
const tutorRun = () => game.mode === 'play' && game.state === 'play' && !!STEPS[MAP.key];
function tutorStart() {
  // Replay tutorial (Settings, testing mode) makes the next Millbrook battle ignore what's learned. The save keeps it:
  // clearing save.learned wouldn't last, because mergeSave() merges the cloud copy's steps back in.
  const replay = tutor.replay && game.mode === 'play' && MAP.key === 'mill';
  if (replay) tutor.replay = false;
  peek.flow = peek.opening = null;
  if (game.mode === 'play' && MAP.key === 'fields') peek.opening = fieldsFlow();
  // Start with fresh battle-local flags, while keeping the saved history for normal play.
  const firstTime = replay || (game.mode === 'play' && replayFirstTime.checked);
  tutor.learned = new Set(firstTime ? [] : loadSave().learned || []);
  tutor.acked.clear(); tutor.nags = 0; tutor.nag = null;
  tutor.step = tutor.pan = tutor.flow = null; tutor.hold = false; tutor.heroMoved = false; abToastClose(); tutPtr.hidden = tutFlow.hidden = tutPool.hidden = tutRing.hidden = true; talkClose(); wanted.q.length = 0; wantedClose();
  ntClose();
  // Testing mode can bring a different hero. Keep Aldric's lesson available for an Aldric run.
  if (MAP.key === 'fields' && G.hero?.key !== 'aldric') {
    tutor.learned.add('fields.hero');
    tutor.learned.add('fields.heroAbilities');
  }
  const intro = game.mode === 'play' && MAP.key === 'fields' && fieldsIntroPending();
  document.body.classList.toggle('fields-intro', intro);
  document.body.classList.toggle('fields-opening', intro && !tutor.learned.has('fields.hero'));
  notice.q = game.mode === 'play' ? newTowers(game.gate.towers, tutor.learned, MAP.key) : [];
  document.body.classList.remove('hero-spotlight', 'tut-lock', 'tut-wave', 'tut-dim', 'tut-build', 'tut-quiet', 'tut-basic'); delete document.body.dataset.tutBuild;
}
function fieldsIntroPending() {
  return ['talk.fields.open', 'fields.hero', 'fields.heroAbilities'].some(id => !tutor.learned.has(id));
}
function tutorLearn(ids) {
  if (!ids.length) return;
  ids.forEach(id => tutor.learned.add(id));
  const s = loadSave(); s.learned = [...new Set([...(s.learned || []), ...ids])]; writeSave(s);
}
function tutorAck() {
  if (tutor.step && needsAck(tutor.step)) tutor.acked.add(tutor.step.id);
}
function tutorSnap() {
  if (G.report.hero?.moves) tutor.heroMoved = true; // an accepted order, not a refused one
  const cost = Math.min(...towers.filter(t => t.type === 'arrow').map(t => { const A = towerActs(t); return A.max || A.choose ? Infinity : A.upCostNow; }));
  return { map: MAP.key, wave: G.wave, spawning: G.spawnQ.length > 0, calm: !G.spawnQ.length && !G.enemies.length, callable: !G.spawnQ.length && !roadBusy(G), towers: G.towers.length, types: [...new Set(G.towers.map(t => t.type))],
    topLevel: Math.max(0, ...G.towers.filter(t => t.type === 'arrow').map(t => t.lvl)), gold: G.gold, upgradeCost: cost, enemies: [...new Set(G.enemies.map(e => e.type))], freePlots: spots.filter(s => !s.used).length, heroMoved: tutor.heroMoved, heroWalking: !!G.hero?.route.length };
}
const toScreen = flatXY;
const rectPoint = el => { const r = el?.getBoundingClientRect(); return r && r.width ? Object.assign([r.left + r.width / 2, r.top], { ui: true }) : null; }; // a button, not a spot on the map
// The plot a build step points at: the step's own pad if it's free, else the free plot nearest the lower road's first bend.
function tutorPlot() {
  const pad = spots[tutor.step?.pad];
  if (pad && !pad.used) return pad;
  const P = G.map.paths[0], bend = roadPoint(P, P.len * .3);
  return spots.filter(s => !s.used).sort((a, b) => Math.hypot(a.x - bend.x, a.z - bend.z) - Math.hypot(b.x - bend.x, b.z - bend.z))[0];
}
// a button that acts on a spot on the map: the arrow goes to the button, the ring and pool stay on the spot
const onSpot = (p, s) => p && Object.assign(p, { spot: toScreen(s.x, s.z) });
function tutorPoint(target) {
  if (target === 'wave') return rectPoint($('bsend'));
  if (target === 'plot') {
    if (ui.spot) return onSpot(rectPoint(ringEl.querySelector(`button[data-t="${tutor.step?.build || 'arrow'}"]`)), ui.spot);
    const s = tutorPlot(); return s && toScreen(s.x, s.z);
  }
  if (target === 'tower') {
    // Hessa asks for the Archer's upgrade: point at an Archer first, then at its upgrade button once it's selected.
    const ok = t => !towerActs(t).max && !towerActs(t).choose, t = towers.filter(ok).sort((a, b) => (a.type !== 'arrow') - (b.type !== 'arrow') || towerActs(a).upCostNow - towerActs(b).upCostNow)[0];
    if (ui.sel && ui.sel === t) return onSpot(rectPoint(trBtn('up')), t);
    return t && toScreen(t.x, t.z);
  }
  if (target === 'hero') {
    if (ui.heroAim) {
      const road = G.map.paths[0], p = roadPoint(road, road.len * .53);
      return toScreen(p.x, p.z);
    }
    const hero = G.hero.unit, [x, y] = toScreen(hero.x, hero.z);
    return [x, y - 2 * pxPerTile()];
  }
  return null; // a pan step's road is shown by the pan and its arrows; its card only needs Next
}
// A pan's route: the hand-traced one if the map has it, else the engine's road (the orchard pan shows only the fork).
function tutorRoute(road) {
  const R = PAN_ROUTES[MAP.key]?.[road], P = G.map.paths[road], a = road ? .15 : 0, b = road ? .55 : .95;
  const pts = R ? R.map(([x, z]) => ({ x, z })) : Array.from({ length: 41 }, (_, i) => roadPoint(P, P.len * (a + (b - a) * i / 40)));
  return polyline(pts);
}
function polyline(pts) {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return { pts, cum, len: cum.at(-1) };
}
function routeAt(r, d) {
  d = clamp(d, 0, r.len); let i = 1; while (i < r.pts.length - 1 && r.cum[i] < d) i++;
  const a = r.pts[i - 1], b = r.pts[i], f = (d - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1] || 1);
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
}
function tutorReturnView() {
  if (tutor.pan && !tutor.pan.back) tutor.pan.back = { from: { ...flatView }, t: 0 };
}

function tutorPanTick(dt) {
  const p = tutor.pan; if (!p) return;
  if (p.back) {
    p.back.t += dt;
    Object.assign(flatView, easeTutorView(p.back.from, p.from, p.back.t / .65));
    if (p.back.t >= .65) tutor.pan = null;
  } else {
    p.t = Math.min(TUTOR_PAN_SECONDS, p.t + dt);
    Object.assign(flatView, tutorPanView(p.road, p.t, p.from));
    if (p.t >= TUTOR_PAN_SECONDS) tutorReturnView(); // no hold on the last shot: glide straight back to the player's view
  }
  flatCam(); // Project the chevrons with the same camera that draws the map this frame.
}
const FLOW_N = 16, FLOW_SPEED = 2.4; // chevrons spread along a route, and how fast they march (world units/s)
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
function tutorFlowTick(dt) {
  if (game.wave > 0 || game.state !== 'play') peek.opening = null;
  const f = tutor.flow || peek.flow || peek.opening; tutFlow.hidden = !f; if (tutFlow.hidden) return; // the tutor's road, or a wave preview's
  const routes = f.routes || [f.route], n = FLOW_N;
  if (!calmMotion.matches) f.phase += dt * FLOW_SPEED;
  while (tutFlow.children.length < n * routes.length) tutFlow.append(document.createElement('i'));
  [...tutFlow.children].forEach((el, j) => {
    const r = routes[Math.floor(j / n)], i = j % n;
    const count = r?.count ?? n;
    el.hidden = !r || i >= count; if (el.hidden) return;
    const gap = r.len / count, d = i * gap + f.phase % gap; el.hidden = d > r.len; if (el.hidden) return;
    const p = routeAt(r, d), q = routeAt(r, d + .4), a = toScreen(p.x, p.z), b = toScreen(q.x, q.z);
    el.style.transform = `translate(${a[0]}px,${a[1]}px) rotate(${Math.atan2(b[1] - a[1], b[0] - a[0])}rad)`;
    el.style.opacity = Math.min(1, d / 1.5, (r.len - d) / 1.5); // fade in at the entrance, out at the Keep
  });
}
function tutorTick(dt) {
  const snap = tutorSnap();
  const r = nextStep(snap, tutor.learned, tutor.acked);
  tutorLearn(r.done);
  const step = r.step;
  if (MAP.key === 'fields') {
    if (tutor.learned.has('fields.hero')) document.body.classList.remove('fields-opening');
    if (document.body.classList.contains('fields-intro') && !fieldsIntroPending()) {
      document.body.classList.remove('fields-intro');
      msg('Build your defences, then send wave 1.');
    }
  }
  if (step !== tutor.step) {
    tutorReturnView();
    if (step?.id === 'mill.cannon' || step?.notice || step?.talk) closeMenus();
    tutor.step = step; tutor.flow = null; tutor.autoT = 0; tutor.leave = null;
    const el = $('tut'); if (el.classList.contains('leaving')) { el.classList.remove('leaving'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } // replay the slide-in
    const road = step?.target?.pan;
    if (road != null) {
      tutor.flow = { route: tutorRoute(road), phase: 0 };
      if (!calmMotion.matches) tutor.pan = { road, from: { ...flatView }, t: 0 };
    }
    if (step?.talk) talkPlay(step.id, tutorAck);
  }
  if (step?.notice && !notice.open && !talk.id && !wanted.open) abilitiesShow(); // waits behind any other notice
  tutorPanTick(dt); tutorFlowTick(dt);
  if (step?.auto && (!tutor.pan || tutor.pan.t >= TUTOR_PAN_SECONDS) && tutor.leave == null && (tutor.autoT += dt) >= step.auto) tutorLeave();
  if (tutor.leave != null && (tutor.leave -= dt) <= 0) { tutor.leave = null; tutorAck(); }
  // Hessa's nag: a card on the free top slot once the lesson is done and no step is up; it fades by itself after 6 s
  if (!step && !tutor.nag && tutor.learned.has('mill.upgrade')) { const line = nagFor(tutorSnap(), tutor.nags); if (line) { tutor.nags++; tutor.nag = { line, t: 6 }; } }
  if (tutor.nag && (step || (tutor.nag.t -= dt) <= 0)) tutor.nag = null;
  const card = step?.talk || step?.notice ? null : step || (tutor.nag && { line: tutor.nag.line, auto: 1 });
  tutor.hold = !!step?.hold;
  // body classes for the tutor's styles: lock the view during a pan, spotlight Start wave, dim towers not taught yet
  const bc = document.body.classList;
  bc.toggle('tut-basic', tutorBasicRing());
  bc.toggle('tut-lock', !!tutor.pan); bc.toggle('tut-wave', card?.target === 'wave'); bc.toggle('tut-dim', card?.id === 'mill.wave' || card?.id === 'mill.early'); bc.toggle('tut-build', !!card?.build); if (card?.build) document.body.dataset.tutBuild = card.build; else delete document.body.dataset.tutBuild; bc.toggle('tut-quiet', MAP.key === 'mill' && (!tutor.learned.has('mill.build') && !G.towers.length || card?.id === 'mill.cannon' || card?.id === 'mill.upgrade')); // Start wave waits for the first tower, and for the Cannon and upgrade steps
  const el = $('tut');
  const walking = card?.id === 'fields.hero' && snap.heroWalking && !ui.heroAim;
  el.hidden = !card;
  if (card) {
    el.querySelector('.tut-k').textContent = card.who || 'Hessa';
    const line = walking ? 'On my way. Skip ahead to see my abilities.' : card.id === 'fields.hero' && ui.heroAim ? 'Now click a spot on the road.' : card.line;
    if ($('tutT').textContent !== line) $('tutT').textContent = line;
    $('tutOk').hidden = !needsAck(card) || !!card.auto;
    $('tutOk').textContent = card.id === 'fields.hero' ? 'Skip' : 'Next';
  }
  const pickingHero = card?.id === 'fields.hero' && !walking && !ui.heroAim && !game.paused;
  document.body.classList.toggle('hero-spotlight', pickingHero);
  if (pickingHero) {
    const hero = G.hero.unit, k = pxPerTile();
    const [x, y] = toScreen(hero.x, hero.z);
    // Keep the first click reachable even after the player zoomed or panned during dialogue.
    if (x < 55 || x > innerWidth - 55 || y < 150 || y > innerHeight - 24) {
      flatView.x = hero.x - innerWidth * .3 / k;
      flatView.z = hero.z;
      flatCam();
    }
    const [cx, cy] = toScreen(hero.x, hero.z);
    document.body.style.setProperty('--hero-focus', `${cx}px ${cy - k}px`);
    document.body.style.setProperty('--hero-radius', `${Math.max(54, k * 1.8)}px`);
  }
  const at = card && !walking && tutorPoint(card.target);
  tutPtr.hidden = !at;
  const ground = !!at && !at.ui && card.target !== 'hero'; // a plot or a tower, not a button or the hero
  const spot = ground ? at : at?.spot; // where the ring and pool go: the spot, also while the arrow is on its button
  tutPtr.classList.toggle('ground', ground); tutPtr.classList.toggle('over', ground && card.target === 'tower'); tutPtr.classList.toggle('ring', !!spot); tutPool.hidden = tutRing.hidden = !spot;
  if (at) tutPtr.style.transform = `translate(${at[0]}px,${at[1]}px)`;
  if (spot) {
    const s = Math.min(1.6, Math.max(.6, pxPerTile() / 24)); // ring and pool follow the zoom; ponytail: tuned so a plot sits inside the ring at Millbrook's opening view (about 22px a tile), retune if the camera changes
    tutPtr.style.setProperty('--s', s.toFixed(3)); tutRing.style.setProperty('--s', s.toFixed(3));
    tutRing.style.transform = `translate(${spot[0]}px,${spot[1]}px)`;
    tutPool.style.background = `radial-gradient(circle ${170 * s | 0}px at ${spot[0] | 0}px ${spot[1] | 0}px, #0c070300 55%, #0c07034d 100%)`;
  }
}
// Millbrook opens what it has taught: Archers from the build step, Cannons and upgrades from the step that offers them
// (mill.cannon, then mill.upgrade: upgrades stay locked until the Cannon is built). Other towers stay hidden through the battle.
// During the Cannon-then-upgrade lesson only the Archer can be upgraded, and only at the upgrade step.
const tutorUpgradeOpen = t => !tutorOn() || !tutorLessonOpen() || (tutor.step?.id === 'mill.upgrade' && t?.type === 'arrow');
// The Cannon-then-upgrade lesson after wave 1 is still unfinished (a save can hold one step without the other).
const tutorLessonOpen = () => tutorOn() && G.wave <= 1 && !(tutor.learned.has('mill.cannon') && tutor.learned.has('mill.upgrade'));
// Millbrook hides Aim and Sell until wave 2 is cleared (the orchard-road scene), so the first towers teach build and upgrade only.
const tutorBasicRing = () => tutorOn() && G.wave <= 2 && !tutor.learned.has('talk.mill.road2');
const tutorKnows = id => !tutorOn() || tutor.learned.has(id) || tutor.step?.id === id;
// Until the build step is learned, Millbrook builds nothing. A build step (an Archer first, a Cannon before the orcs)
// opens only the pad Hessa points at, and only for the tower it teaches.
function tutorBlocksBuild(s, type = 'arrow') {
  if (document.body.classList.contains('fields-intro')) return true;
  if (!tutorOn() || s?.used) return false; // built towers can always be selected to read their stats and range
  const b = tutor.step?.build;
  if (b) return s !== tutorPlot() || type !== b;
  // One instruction at a time: no new towers through wave 1 until the upgrade is done (towers already built stay selectable).
  if (tutorLessonOpen() && tutor.learned.has('mill.build')) return !(s.used && tutor.step?.id === 'mill.upgrade');
  return !tutor.learned.has('mill.build');
}
// An auto card fades up and away, then counts as clicked. A key or a click on the map or the card sends it early.
function tutorLeave() {
  if (tutor.leave != null) return;
  tutorReturnView();
  tutor.leave = .45; $('tut').classList.add('leaving');
}
const tutorAutoUp = () => tutorRun() && tutor.step?.auto && !talk.id && !$('tut').hidden;
addEventListener('keydown', e => {
  if (!tutorAutoUp() || (e.code !== 'Space' && e.code !== 'Enter')) return;
  tutorLeave(); e.preventDefault(); e.stopImmediatePropagation();
}, true);
addEventListener('pointerdown', e => {
  if (!tutorAutoUp() || (e.target !== cvs && !$('tut').contains(e.target))) return;
  tutorLeave(); e.preventDefault(); e.stopImmediatePropagation();
}, true);
// While a step holds the battle, nothing moves, but the player's own builds and upgrades still go through.
function tutorHoldStep() {
  if (!eIn.length) return;
  for (const ev of eTick(G, eIn.splice(0), 0)) engineEvent(ev);
  engineSync();
}
// ---- the dialogue panel (src/content/dialogue.ts): a scene types out line by line; the tutor holds the battle meanwhile
const portraits = import.meta.glob('./art/portraits/**/*.webp', { eager: true, import: 'default' });
const talk = { id: null, i: 0, n: 0, then: null, p: null };
const talkEl = $('talk'), talkLine = () => SCENES[talk.id][talk.i];
const talkSide = who => talkEl.querySelector(who === 'hessa' ? '.tk-side.r' : '.tk-side.l'); // Hessa on the right, everyone else on the left
function talkPlay(id, then) {
  if (!SCENES[id]) { then?.(); return; }
  Object.assign(talk, { id, i: 0, n: 0, then }); talkEl.hidden = false;
  for (const el of talkEl.querySelectorAll('.tk-side')) el.hidden = true;
  talkShow();
}
// The new line takes its side and sits on top; the other side's last line stays up, dimmer, only if it came right before.
function talkShow() {
  const L = talkLine(), S = SPEAKERS[L.who], prev = SCENES[talk.id][talk.i - 1];
  const el = talkSide(L.who), other = talkSide(L.who === 'hessa' ? 'tam' : 'hessa');
  other.hidden = !prev || talkSide(prev.who) !== other; other.classList.add('old');
  el.hidden = false; el.classList.remove('old');
  el.querySelector('.tk-tag').dataset.name = S.name;
  el.querySelector('.tk-note').classList.toggle('scrap', L.who === 'goblin');
  const file = `${L.who}-${L.mood}.webp`;
  const src = (L.to === 'player' && portraits[`./art/portraits/player/${file}`]) || portraits[`./art/portraits/${file}`]
    || (L.who === 'goblin' && almEArt('runner'));
  const pic = el.querySelector('.tk-pic'), ph = el.querySelector('.tk-ph');
  pic.hidden = !src; ph.hidden = !!src;
  if (src) { pic.src = src; pic.alt = `${S.name}, ${L.mood}`; } else ph.querySelector('b').textContent = S.name[0];
  talk.p = el.querySelector('.tk-note p');
  talkType(matchMedia('(prefers-reduced-motion: reduce)').matches ? Infinity : 0);
}
function talkType(n) {
  const t = talkLine().text; talk.n = Math.min(t.length, n);
  // the unwritten rest is laid out but hidden, so the note keeps its full size and words don't jump lines as they type
  const rest = document.createElement('span'); rest.className = 'tk-rest'; rest.textContent = t.slice(talk.n | 0);
  talk.p.replaceChildren(t.slice(0, talk.n | 0), rest); talkEl.classList.toggle('more', talk.n >= t.length);
}
function talkTick(dt) { if (talk.id && !talkEl.classList.contains('more')) talkType(talk.n + dt * 45); }
function talkNext() {
  if (!talk.id) return;
  if (talk.n < talkLine().text.length) return talkType(Infinity);
  if (++talk.i < SCENES[talk.id].length) talkShow(); else talkEnd();
}
function talkEnd() { const then = talk.then; talkClose(); then?.(); }
function talkClose() { talk.id = talk.then = null; talkEl.hidden = true; }
talkEl.addEventListener('click', talkNext);
// A scene takes Space and Enter (next) before the battle's own keys. There's no skip: every line is read.
addEventListener('keydown', e => {
  if (!talk.id) return;
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') talkNext(); else if (e.code !== 'Escape') return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
// ---- the wanted poster (LLK-8): a wave's new enemy types (up to three) pause the battle for one card: a poster, plus a
// Sighted list to switch between them when there are several. Seen types go in save.learned as enemy.<type>.
const wanted = { q: [], open: null, cur: 0 };
const wantedEl = $('wanted');
const wantedEligible = t => ED[t] && introducesEnemy(MAP.key, t) &&
  !wanted.open?.includes(t) && !wanted.q.some(g => g.includes(t));
function wantedWave() { // a wave starts: its whole spawn queue is known, so its new types share one card
  if (game.mode !== 'play') return;
  const g = newEnemies(G.spawnQ.map(s => s.type).filter(wantedEligible), tutor.learned);
  if (g.length) wanted.q.push(g);
}
function wantedSeen(type) { // anything that reaches the road some other way gets its own card
  if (game.mode === 'play' && wantedEligible(type) && !tutor.learned.has('enemy.' + type)) wanted.q.push([type]);
}
function wantedShow(i) {
  const t = wanted.open[wanted.cur = i], E = ED[t];
  $('wnName').textContent = E.title; $('wnDesc').textContent = E.desc;
  $('wnPic').style.backgroundImage = `url(${almEArt(t)})`;
  const advice = MAP.key === 'mill' ? { runner: 'Archer Tower', soldier: 'Upgraded Archer, Cannon for groups' }[t] : null;
  $('wnStats').innerHTML = enemyPips(E).map(([k, n]) => `<dt>${k}</dt><dd aria-label="${n} of 4">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(4 - n)}</dd>`).join('') + (E.weak ? `<dt>Weak to</dt><dd>${advice || E.weak}</dd>` : '');
  $('wnList').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-selected', k === i));
}
function wantedTick() {
  if (wanted.open || notice.open || !wanted.q.length || talk.id || game.state !== 'play') return; // a dialogue scene due now plays first
  const g = wanted.open = wanted.q.shift(), many = g.length > 1;
  tutorLearn(g.map(t => 'enemy.' + t));
  $('wnList').innerHTML = g.map((t, k) => `<button type="button" role="tab" data-k="${k}"><i style="background-image:url(${almEArt(t)})"></i><span><b>${ED[t].title}</b><small>${enemyTraits(enemyPips(ED[t]))}</small></span></button>`).join('');
  $('wnSide').hidden = !many; $('wnOk').hidden = many;
  wantedShow(0);
  wantedEl.hidden = false; (many ? $('wnAll') : $('wnOk')).focus();
}
function wantedClose() { wanted.open = null; wantedEl.hidden = true; }
$('wnOk').addEventListener('click', wantedClose);
$('wnAll').addEventListener('click', wantedClose);
$('wnList').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) wantedShow(+b.dataset.k); });
addEventListener('keydown', e => {
  if (!wanted.open) return;
  if (e.code === 'ArrowUp' || e.code === 'ArrowDown') wantedShow((wanted.cur + (e.code === 'ArrowUp' ? -1 : 1) + wanted.open.length) % wanted.open.length);
  else if (['Space', 'Enter', 'Escape'].includes(e.code) && !(e.target instanceof HTMLButtonElement && e.target.dataset.k && e.code !== 'Escape')) wantedClose();
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
// ---- the new-tower notices: as a battle starts, each tower it introduces (newTowers in tutorial.ts) gets a pinned
// parchment notice; one card holds them all and pauses the battle. Shown towers go in save.learned as tower.<type>.
const notice = { q: [], open: null, ab: false };
const NT_LINE = {
  arrow: 'Quick arrows, and it can shoot down bats.', cannon: 'Shells that burst among packed enemies.',
  frost: 'Build where the roads meet. Ice slows enemies so nearby towers get more shots.', tesla: 'Throws lightning from enemy to enemy.',
  flame: 'Sprays fire that leaves enemies burning.', barracks: 'Sends soldiers to block the road.',
  drum: 'Makes the towers around it fire faster.',
};
function ntTick() {
  if (notice.open || !notice.q.length || talk.id || wanted.open || game.state !== 'play') return; // a dialogue scene plays first
  const g = notice.open = notice.q; notice.q = [];
  tutorLearn(g.map(t => 'tower.' + t));
  $('ntHead').textContent = g.length > 1 ? `${['', '', 'Two', 'Three'][g.length]} new towers!` : 'A new tower!';
  $('ntCards').innerHTML = g.map((t, k) => { const line = NT_LINE[t] || TINFO[t].desc; return `<div class="nt-card nt-tower" style="--tilt:${[-2.5, 2, -1.5][k]}deg"><span class="wn-nail" aria-hidden="true"></span><div class="nt-paper"><div class="nt-k">New tower</div><h3>${TT[t].name}</h3><img alt="" src="${almArt(t, 1)}"><p>${line}</p></div></div>`; }).join('');
  $('newTw').hidden = false; $('ntOk').focus();
}
function ntClose() {
  const { ab } = notice;
  notice.open = null; notice.ab = false;
  $('newTw').hidden = true;
  if (ab) tutorAck();
}
$('ntOk').addEventListener('click', ntClose);
addEventListener('keydown', e => {
  if (!notice.open || !['Space', 'Enter', 'Escape'].includes(e.code)) return;
  ntClose(); e.preventDefault(); e.stopImmediatePropagation();
}, true);
// ---- Aldric's abilities (docs/TUTORIAL.md): a held parchment notice after his move step, then a toast the first time each fires
const AB_TEXT = {
  'rally-the-line': ['2 enemies reach him', 'A banner for 6 s. Soldiers, towers and Aldric nearby attack faster.', 'Recharge 20 s', 'Soldiers, towers and Aldric nearby attack faster for 6 s.'],
  'shield-wall': ['3 enemies close, or health under 40%', 'He braces for 4 s: takes 70% less damage and holds every enemy in reach.', 'Recharge 30 s', 'Aldric takes 70% less damage and holds the enemies around him.'],
  'the-gate-holds': ['After 40 hits, with 2 enemies close', 'A spectral gate blocks the road for 8 s and reflects half their attacks.', 'Charges by taking hits', 'A gate blocks the road for 8 s and reflects half their attacks.'],
};
function abilitiesShow() {
  notice.open = ['abilities']; notice.ab = true;
  $('ntHead').textContent = "Aldric uses these abilities automatically";
  $('ntCards').innerHTML = Object.entries(AB_TEXT).map(([k, [when, body, foot]], i) => `<div class="nt-card" style="--tilt:${[-2.5, 2, -1.5][i]}deg"><span class="wn-nail" aria-hidden="true"></span><div class="nt-paper"><div class="nt-k">Ability ${['I', 'II', 'III'][i]}</div><h3>${HERO_ABILITIES[k].name}</h3>${HERO_ART['ab-' + k] ? `<img alt="" src="${HERO_ART['ab-' + k]}">` : ''}<div class="nt-chips"><span>${when}</span></div><p>${body}</p><p class="nt-foot">${foot}</p></div></div>`).join('');
  $('newTw').hidden = false; $('ntOk').focus();
}
let abToastT = 0;
function abToastClose() { abToastT = 0; $('abToast').hidden = true; }
function abToast(k) { // the first time each ability fires, once per save; never pauses the battle
  const id = 'ability.' + k;
  if (!AB_TEXT[k] || tutor.learned.has(id) || game.mode !== 'play') return;
  tutorLearn([id]);
  $('abToast').innerHTML = `${HERO_ART['ab-' + k] ? `<img alt="" src="${HERO_ART['ab-' + k]}">` : ''}<div><b>${HERO_ABILITIES[k].name}!</b><span>${AB_TEXT[k][3]}</span></div>`;
  $('abToast').hidden = false; abToastT = 6;
}
// The win and loss scenes play once, before the end card.
function endScene() {
  const id = `talk.${MAP.key}.${game.state === 'victory' ? 'win' : 'lose'}`;
  if (!SCENES[id] || tutor.learned.has(id)) return showEnd();
  tutorLearn([id]); talkPlay(id, showEnd);
}
// ================================================================ loop
resetGame('auto');
let last = performance.now();
// Battle view options (the options button, hotkeys R and T), remembered per browser. View-only: the engine never reads them.
const VOPT_KEY = 'lastLight.view.v1', vopt = { routes: false, ranges: false, ...JSON.parse(localStorage.getItem(VOPT_KEY) || '{}') };
const routeDbg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
routeDbg.id = 'routeDbg'; routeDbg.setAttribute('aria-hidden', 'true'); document.body.append(routeDbg);
function voptSet(k, on) {
  vopt[k] = on; try { localStorage.setItem(VOPT_KEY, JSON.stringify(vopt)); } catch {}
  $('vopt').querySelector(`[data-o=${k}]`).checked = on;
  if (k === 'routes' && !on) routeDbg.replaceChildren();
}
$('vopt').addEventListener('change', e => voptSet(e.target.dataset.o, e.target.checked));
$('bopt').addEventListener('click', () => { const o = $('vopt'); o.hidden = !o.hidden; $('bopt').setAttribute('aria-expanded', !o.hidden); });
addEventListener('keydown', e => {
  if (game.mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
  const k = { KeyR: 'routes', KeyT: 'ranges' }[e.code]; if (k) voptSet(k, !vopt[k]);
});
for (const k in vopt) voptSet(k, vopt[k]);
const allRanges = [];
function routeDbgDraw() {
  if (!vopt.routes || game.mode !== 'play' || !G) return;
  const px = flatXY(1, 0)[0] - flatXY(0, 0)[0]; // screen pixels per world unit
  const line = (pts, color, w, op = 1) => `<polyline fill="none" stroke="${color}" stroke-opacity="${op}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" points="${pts.map(({ x, z }) => flatXY(x, z).map(Math.round)).join(' ')}"/>`;
  const spread = G.wideRoad ? roadSpread(G.def.painted.wander) : 1;
  routeDbg.innerHTML = G.map.paths.map((P, i) => {
    const pts = roadTrace(P), c = (G.wideRoad ? laneColors : ['#ffd23f', '#3fd9ff'])[i] || '#f0f';
    const band = G.wideRoad && G.def.bridges
      ? `<polygon fill="${c}" fill-opacity=".3" points="${bridgeBand(G.def, P).map(p => flatXY(p.x, p.z).join(',')).join(' ')}"/>`
      : line(pts, c, 2 * spread * px, G.wideRoad ? .3 : .38);
    return band + line(pts, c, G.wideRoad ? 2.5 : 3);
  }).join('') + G.spots.map(s => { // each build pad: its point, circled about as wide as a painted stone ring
    const [x, y] = flatXY(s.x, s.z).map(Math.round);
    return `<ellipse cx="${x}" cy="${y}" rx="${2.9 * px | 0}" ry="${1.3 * px | 0}" fill="none" stroke="#ff3df0" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="4" fill="#ff3df0" stroke="#fff" stroke-width="1.5"/>`;
  }).join('');
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  FLAT.canvas.hidden = !wmapEl.hidden;
  routeDbg.style.display = wmapEl.hidden && game.mode === 'play' ? '' : 'none'; // the traces belong to the battle view only
  if (!wmapEl.hidden) return; // world map open: the battle waits
  const held = (tutor.hold && tutorRun() || !!wanted.open || !!notice.open) && !game.paused;
  const sub = game.paused || held ? 0 : game.mode === 'play' ? game.speed : 1;
  if (held) tutorHoldStep();
  for (let k = 0; k < sub; k++) updateGame(dt);
  flatCam();
  updateHUD(dt);
  updatePlayUI(dt);
  tutTick(dt);
  allRanges.length = 0;
  if (vopt.ranges && game.mode === 'play') for (const t of towers) if (t !== ui.sel) allRanges.push({ visible: true, x: t.type === 'barracks' ? t.rally.x : t.x, z: t.type === 'barracks' ? t.rally.z : t.z, r: towerStat(t).range, color: '#fff6c8' });
  const rings = [rangeG, deadG, spellRing, eRing, rallyGhost].filter(o => o.visible).concat(heroRings(), allRanges);
  FLAT.draw(G, dt * sub, flatXY, rings, ui.spot || ui.sel);
  routeDbgDraw();
}
requestAnimationFrame(t => { last = t; frame(t); });

// headless balance probe (no effect on normal play)
window.__reset = resetGame;
window.__setGold = n => { G.gold = n; };
window.__G = () => G; window.__eIn = i => eIn.push(i); window.__tutor = () => ({ ...tutor, learned: [...tutor.learned], step: tutor.step?.id, talk: talk.id && `${talk.id} ${talk.i}`, view: { ...flatView } }); // the engine game, and queue an input for its next step
const unitXY = u => u ? flatXY(u.x, u.z) : null;
window.__enemyOf = k => unitXY(enemies.find(e => e.alive && e.type === k));
window.__enemyXY = () => unitXY(enemies.find(e => e.alive && e.type === 'soldier') || enemies[0]);
window.__heroXY = () => unitXY(G?.hero?.unit);
window.__spotXY = i => { const fr = spots.filter(s => !s.used); return unitXY(fr[i % fr.length]); };
window.__towerXY = i => unitXY(towers[i]);
$('titleHint').hidden = !Object.values(loadSave().stars || {}).some(Boolean); // controls mean nothing before a first battle
document.body.classList.add('ready');
if (previewKey) {
  camp.level = LEVELS.findIndex(l => l.map === previewKey);
  $('bStart').click();
}
// stats of every attacking tower form, with the given War Council picks (none by default), plus upgrade and rank
// costs: the engine's tower test compares against this
window.__towerStats = (ids = []) => { SKILL_VIEW = { skills: new Set(ids) }; const out = {};
  for (const type of ['arrow', 'cannon', 'frost', 'tesla', 'flame']) { const r = out[type] = { up: UPC[type], rank: {} };
    for (const L of [1, 2, 3]) r[L] = tStat(type, L);
    for (const k of ['a', 'b']) for (const R of [1, 2, 3]) { r[k + R] = specStat(type, k, R); if (R > 1) r.rank[k + R] = rankCost(type, k, R); } }
  out.sell = sellRate(); out.mortarDead = mortarDead(); SKILL_VIEW = null; return out; };
// Barracks soldier stats for every level, specialisation and rank with the given War Council picks
window.__barrStats = (ids = []) => { SKILL_VIEW = { skills: new Set(ids) }; const out = {}; for (const k of [1, 2, 3]) out[k] = barrStat(k); for (const k of ['a', 'b']) for (const R of [1, 2, 3]) out[k + R] = barrStat(k, R); SKILL_VIEW = null; return out; };
// War Drum stats for every level, specialisation and rank with the given War Council picks
window.__drumStats = (ids = []) => { SKILL_VIEW = { skills: new Set(ids) }; const out = {}; for (const k of [1, 2, 3]) out[k] = drumStat(k); for (const k of ['a', 'b']) for (const R of [1, 2, 3]) out[k + R] = drumStat(k, R); SKILL_VIEW = null; return out; };
// plays one whole Watch mode battle on map i as fast as possible and reports how it ended: the simulator baseline
window.__g = () => ({ gold: game.gold, wave: game.wave, towers: towers.map(t => t.type + t.lvl).join(' '), hp: game.hp, state: game.state, en: enemies.length });
window.__step = n => { for (let i = 0; i < n; i++) { tutTick(1 / 30); if ((tutor.hold && tutorRun() || wanted.open || notice.open) && !game.paused) { tutorHoldStep(); continue; } updateGame(1 / 30); } return game.state + ' ' + game.wave + ' ' + game.hp; };
window.__probe = secs => { const s = performance.now(); for (let i = 0; i < secs * 30; i++) { updateGame(1 / 30); if (game.state !== 'play') break; } return { wave: game.wave, hp: game.hp, gold: game.gold, towers: towers.map(t => t.type[0] + t.lvl).join(' '), defeated: game.defeated, enemies: enemies.length, state: game.state, ms: performance.now() - s }; };

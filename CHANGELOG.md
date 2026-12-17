# Changelog

## 2026-12-17 — Orc Spearman portrait (0.6)

- Replaced the old static Spearman with frame 3 of the current march in the briefing, Almanac, wave cards and Workshop. Battle timing is unchanged.
- Verified the portrait in the single-file build, 228 tests, typecheck and diff checks.

## 2026-12-17 — 0.6 · A Fresh Coat of Paint

- Prepared the Millbrook Fields playtest, including the new dialogue, towers, navigation, lesson cues, Archer upgrades, 65% ground ranges and battle results. Ignored Vite’s temporary config module so clean builds display their commit without a false local-change marker. No artifact deployment.
- 228 tests, typecheck, diff checks and single-file build (9.74 MB) passed. Chrome checked the game and Workshop. No full manual campaign run.
- npm run sim completed 280 Watch battles and exited 1 against the 3.x baseline. Win rates were 28% on Mire’s Edge, 13% on Highland Pass and 0% on Frostmere and Ember Crater. Fields has no legacy baseline. Eight additional Normal runs per hero setup all won. Balance needs human playtesting.

## 2026-12-17 — Source art archive

- Preserved the remaining badge studies, Barracks sources, dialogue and hero portraits, enemy concepts and animation experiments in their existing locations. Only runtime imports enter the game.
- Decoded all 123 new images across the art and Workshop groups and tested six ZIP archives. Tests, typecheck, single-file build and whitespace checks passed. Drafts are reference material.

## 2026-12-17 — Thornwolf and Briar previews

- Added sprint, attack, hatching and awakening studies with focused keyboard playback. These creatures remain Workshop previews.
- Chrome loaded 11 clips, stepped the pounce and switched both hatching and Queen variants. Checked the linked frame archives, tests, typecheck, build and whitespace.

## 2026-12-17 — Millbrook progression and results

- Realigned both fields of play, adjusted the camera, added tutorial rings, and updated Escape and the wax-seal results card. Barracks join Frost in Fields and the Shaman enters on wave 4.
- Checked the guide against the scripted waves. Eight Normal simulated Fields battles per setup reached victory with Aldric, Corwin or no hero. The camera fades the mirrored border, which can still be seen at wide zoom (LLK-12).

## 2026-12-17 — Ground range at 65%

- Matched targeting, placement, Workshop and guide readouts to the projected ring. Castle damage stops at the health left on the final hit. Widening horizontal reach preserves the previous 75% ellipse area. Movement is unchanged.
- Checked with engine tests, typecheck, build and diff checks. Historical simulator gaps remain under review for 0.6.

## 2026-12-17 — Battle and Workshop art

- Packed current Archer and Cannon layers, three Barracks levels, Frost paintings and badges. Battle and Workshop share the Shaman walk and static soldier art. Militia borrow the Footman. Frost specialisations have static art only.
- Chrome rendered 20 tower forms and five soldiers. 228 tests, typecheck, single-file build (9.74 MB) and diff check passed in the working tree. Full campaign playthrough pending.

## 2026-12-17 — Millbrook portraits

- Wired the paired dialogue notes and painted expressions, Workshop tutorial portraits and current Aldric picker portrait. The scout borrows the Raider until a dialogue bust exists.
- Chrome decoded 23 lines and 49 Almanac entries. 228 tests, typecheck, single-file build and diff check passed.

## 2026-12-17 — Aldric previews

- V2 uses packed battle sheets, pose rules and shared contact timing. V1 remains a labeled comparison.
- Chrome verified 360 ms swings and 150 ms contact. 228 tests, typecheck, single-file build and diff check passed. No new animation art.

## 2026-12-17 — Enemy guide and briefings

- Both guides read campaign waves and enemy data. Battle rewards include Tax. Briefings use the unlock list.
- 228 tests, typecheck, single-file build and diff check passed. No balance changes.

## 2026-12-16 — Ground range perspective (superseded by 65% on 12-17)

- Tower, drum, hero, rally and spell areas use 75% vertical reach. The game shares placement checks with the engine. The Battle Sandbox and tower viewer show the same proportions.
- Verified the Archer ring in Chrome (264 × 198 radii) and 226 tests including tower, mortar, rally and Nova boundaries.
- Watch mode, same eight seeds per map before and after. Wins fell from 7 to 5 on River Crossing, 5 to 2 on Mire’s Edge, and 1 to 0 on both Frostmere and Ember Crater. Millbrook Lane and Thornwood stayed at 8, Highland Pass at 2. The simulator flags differences from the historic 3.x baseline. Campaign balance still needs playtesting.

## 2026-12-16 — Tam’s dialogue expressions

- Matched six portraits to seven Millbrook lines. All share a clean cape and silhouette. Dialogue text is unchanged.
- Verified matching alpha masks and all seven lines at 168 × 210 in Chrome using a temporary copy of the build. Checked scenes directly without playing full battles. Typecheck, 223 tests, single-file build (9.43 MB) and git diff --check passed.

## 2026-12-16 — Tam’s lookout portraits

- Cast Tam as Hessa’s teenage niece and added calm and alarmed portraits for both Millbrook battles.
- Verified matching alpha masks, all seven Tam lines in Chrome at 168 × 210, 223 tests, typecheck, single-file build (9.16 MB) and git diff --check. Checked dialogue directly without playing full battles.

## 2026-12-16 — Millbrook Lane pads and roads realigned

- The 12-15 Road Editor commit dropped the half-tile offset for painted maps, but Millbrook Lane's pads and lanes were traced with it, so towers sat about half a tile up-left of their painted pads. Shifted Lane's pad and lane data by +0.5 tile; Fields was already traced to the new rule and is unchanged.
- Checked in the browser by overlaying the pad positions and lane paths on the painting. 223 tests and typecheck pass. Known limit: no test pins Lane's pads to the painting, only the shared formula.

## 2026-12-16 — Hessa’s dialogue portraits

- Matched six transparent expressions to Hessa’s 11 lines across Millbrook Lane and Millbrook Fields. She faces the player for eight lines and the other characters for three. Other speakers retain their placeholders.
- Verified gaze selection on all 11 Hessa lines in Chrome, alpha masks, 223 passing tests, typecheck, the single-file build (9.03 MB) and diff whitespace. Checked scenes directly without playing through the battles.

## 2026-12-16 — Millbrook Fields tutorial and dialogue

- Introduced Frost and Aldric in Fields, previewed both roads and added a skippable walk, automatic ability guide, north bridge warning, final push and ending scenes. Settings can replay first-time lessons without clearing progress.
- Corrected the Lane briefing, posters and Cannon advice. Fields now introduces only Frost even in testing mode. The ability guide still waits for dismissal before building opens.
- The staged snapshot passed 223 tests, typecheck, the 8.04 MB single-file build and `git diff --check`. Browser checks covered movement, Skip, defeat, retry, replay and victory. Wave jumps and forced endings verified scenes only. Full balance and unaided playtests remain open.

## 2026-12-15 — Road Editor and bridge navigation

- Added terrain painting, route testing and in-game draft previews. The editor now keeps the original map snapshot across reloads to detect conflicting edits. Review older drafts without a snapshot before applying them.
- Aligned map clicks with the painted board and routed ground units around blocked terrain and across bridges.
- The staged snapshot passed 217 tests, typecheck, the single-file build and the editor build. Verified a Millbrook Fields bridge route in the browser and ran `git diff --check`.
- `npm run sim` still reports the same 3.x baseline gaps as the parent commit for Millbrook Lane win duration and Mire’s Edge win rate and castle HP.

## 2026-12-15 — Greenvale development roadmap

- Grouped the 17 Linear batches by priority and linked the proposed sequence from the project guide, README, MVP plan and tutorial.
- The schedule is provisional. Whether Millbrook Fields ships in 1.0 remains open.
- Checks on the working tree included 221 passing tests, typecheck, roadmap links and `git diff --check`.

## 2026-12-12 — Archer balance, crew size and Workshop previews

- Level 3 fires a 35%-damage second arrow at a different enemy. Volley costs 250g and starts with two full-damage arrows. Wide Formation recruits a third archer in battle for 95g, with damage upgrades for 80g and 100g.
- The Archer crew uses the original Level 1 sprite scale in every form. Battle tooltips and the Almanac show the new rules, and the Workshop previews the extra recruit.
- **Checks:** 204 tests, typecheck, build and Workshop visual checks. In the Watch simulator, which does not buy Wide Formation, Mire’s Edge wins fell from 97% to 50%.

## 2026-12-11 — Ability cards in the Almanac

- `src/content/abilities.ts` holds the Level 4 abilities from `docs/MVP.md` (three defaults and the reserve ones for Longbow, Volley, Siege Mortar, Scattergun, Deep Freeze and Glacier Field): gold and cooldown per rank, and stat rows with Rank I / II / III values. Crossfire now says a different Archer tower consumes its mark.
- The Almanac shows the cards under each specialisation. Reserve cards have a dashed border and a War Council label. Wide Formation is live in battle, and the other cards show proposed values.
- **Checks:** typecheck, tests, build; Longbow's cards checked in the browser with no console errors.
- **Known limits:** The cards have no ability icons. The design table in `docs/MVP.md` records the playtest values.

## 2026-12-11 — Tower specialisation design and new-tower notices

- **Design (`docs/MVP.md`):** Level 4 specialisations offer three abilities, each tower buys two; War Council sidegrade proposal and groups (Watch, Foundry, Hearthkeepers); Archer, Frost and Cannon balance; default and reserve abilities for Longbow, Volley, Deep Freeze, Glacier Field, Siege Mortar and Scattergun. Numbers are playtest starting points; no engine or `src/content/` change.
- **New-tower notice:** a parchment card pauses a battle's start for each tower it introduces (Frost and Tesla at 1-2), once per save (`newTowers`, `tower.<type>` in `save.learned`).
- **Painted maps:** per-map `towerZ` for tower art, `wander` passed to cannon shell aim; route traces show only in battle.
- **Checks:** typecheck, 194 tests, `git diff --check`.
- **Known limits:** the notice card was not checked in the browser; the abilities are not implemented.

## 2026-12-10 — Shortcuts and reduced motion (LLK-46)

- `mockups/shell.js`, which every preview page loads, now handles Space (play or pause), ← → (step a frame), F (fire once) and ? (a shortcut sheet listing only what the page has). They are skipped while focus is in a text field, select or number box, and with Ctrl, Cmd or Alt held. Pages are found by their controls: `#play`, `#pause` or `[data-play]`; `#scrub` or the Previous/Next frame buttons; `#fire`.
- With `prefers-reduced-motion`, Movement Pacing, Attack Pacing and the Battle Sandbox now start paused (Aldric Choreography and the Fields motion page already did).
- **Checks:** typecheck, 194 tests, build. In the browser: Tower Animation's Space, arrows, F and ? worked, and Movement Pacing's Space and ? worked.
- **Known limits:** reduced motion was not tried with the OS setting on. Pages with two lanes step only the first lane. Enemy Sprites has several cards and only its first card answers Space.

## 2026-12-10 — Shareable view links (LLK-45)

- Tower Animation keeps the whole view in the URL hash: tower, enemy, enemy position, frame, stage background, hidden layers, robe and range ring. A "Copy link to this view" button next to the stage background switch writes the hash and copies the link. Old `#tower-id` and `#ice-mage-*` links still open.
- **Checks:** typecheck, 194 tests, build. A link with cannon-3, brute, a moved enemy, frame 2, Battlefield, rail and crew hidden and the ring off reopened with every one of those restored; copying again gave the same hash.
- **Known limits:** the Battle Sandbox has no link yet, and the copy relies on the browser clipboard (it falls back to a note to copy the address bar).

## 2026-12-10 — Frost Spire numbers move into src (LLK-43)

- `src/frost-battle.ts` now holds the Frost Spire's scale (the archer's, since the art sits on the archer board), its foot (470, the lowest opaque row of all three levels, measured; the old 480 was picked by eye) and the staff tip. The Workshop's `paint.js` imports them, so the `ponytail:` note is gone. The muzzle height already came from `MUZZLE_Y.frost`.
- **Checks:** typecheck, 194 tests, build. Tower Animation showed Frost Spire Level 3 with no console errors.
- **Known limits:** the spire is still not drawn in the game itself; when it ships, `src/flat.js` should import the same constants.

## 2026-12-10 — Sandbox cannon and archer accuracy (LLK-41, LLK-42)

- **Cannon:** the Battle Sandbox turns the barrel through the game's eight headings at its step rate (`cannonHeading`, `turnCannon`), snaps to the target on a shot, and draws the mirrored views and the specialised mount layer. The ball leaves the heading's muzzle (`cannonMuzzle`) and flies to the engine's lead point, so it lands where the enemy will be. `paintCannon` takes a heading (default 0, so Tower Animation is unchanged).
- **Archers:** each crew slot faces its target, rotates through the firing slot with `archerSlot`, and only the slots that released play the shot. Level 3 and Volley show their second arrow at another enemy. `paintArcher` takes an optional `fire` ({slots, sides}).
- **Checks:** typecheck, 194 tests, build and `git diff --check`. In the browser, Fortified Archer Tower showed slots cycling 0, 1, 2 with two-arrow volleys and mixed left and right facings, and the Twin Battery ball left the muzzle. No console errors.
- **Known limits:** the facing and heading are checked in the browser, not by a test, because the painting is canvas code.

## 2026-12-10 — Battle Sandbox (LLK-40)

- **New page:** `mockups/battle-sandbox.html` runs the real engine with one tower on a painted map. A wave walks the roads at game speed, the tower picks its own targets and fires at its stat cooldown, and several enemies share the road. It offers both Millbrook maps, 13 painted forms, aim mode, wave, speed and a range ring. A panel checks the shortest gap between shots against the cooldown.
- **Shared tower painting:** the Tower Animation page's art loading and drawing moved to `mockups/tower-animation/paint.js`, with each form's scale and foot (`towerScale`) and release frame. Both pages use it, so a tower looks the same in each.
- **Test:** `test/shot-timing.test.ts` checks that every attack form with back-to-back shots fires at its cooldown rounded up to one 1/30 s step (14 of 20 forms measured).
- **Checks:** 194 tests, typecheck, the single-file build and `git diff --check` passed. Archer, cannon and Frost Spire drawn in the sandbox, and Tower Animation reloaded with no console errors.
- **Known limits:** Frost Spire scale is still borrowed from the archer (LLK-43). The cannon faces east (LLK-41). Enemies without a walk sheet show as circles. Tesla and Flame have no painted form yet, so they are not in the picker.

## 2026-12-10 — Asset Workshop: remaining pages on the shared tokens (LLK-37)

- **Chrome on tokens:** New Enemy Card, Tutorial Polish, Map Study, Movement Pacing, Aldric and the almanac switcher read their background, text, gold and line colours from `workshop.css` (new `--ws-pressed` and `--ws-gold-hi`). Aldric's duplicate primary-button colours are gone.
- **Left as they are on purpose:** the colours of the thing each page studies (the game-UI mockups, the almanac's per-enemy themes, the map canvas, the pacing grid, road-editor and checkerboard stages).
- **Checks:** 193 tests, typecheck, the single-file build and `git diff --check` passed. All six pages were opened in the browser pane with no console errors.

## 2026-12-10 — Asset Workshop: one shell, stale pages retired (LLK-32 to LLK-39)

- **Shared shell:** `mockups/workshop.css` (the "Keep at Night" tokens), `shell.js` (top bar, status badge) and `pages.js` (the page list that drives Home). Home has a sidebar, search and status filters. Tower Animation, Aldric, Enemy Sprites, Millbrook Fields and Road Editor use the shell; every page has a "Page · Asset Workshop" title and a back link, and text and image links open inline.
- **Merged and retired:** the Aldric pages are one page, and a new Enemy Sprites page replaces the index clips. Deleted the four replaced tower pages, the 10 unused `tower-animation/assets` WebPs and the unused `aldric-v2/ready-pose.png`. The cannon reference images moved to `docs/art/cannon-reset`.
- **Tower Animation:** target practice uses the game's scale, ranges and projectile numbers. The Frost Spire shard now leaves the staff crystal (`MAGE_TIP`, read off the burst frame by eye) instead of the tower centre. Fixed Millbrook Fields, which failed on a missing `.webp` import.
- **Checks:** 193 tests, typecheck, the single-file build and `git diff --check` passed. Every page was opened in the browser pane. The shard origin was checked on Frost Spire Level 1 only.
- **Known limits:** Almanac, Map Study and the two UI studies keep their own palettes (LLK-37 stays open). Frost Spire scale is still borrowed from the archer (LLK-43), and the mage always faces right (LLK-42).

## 2026-12-10 — Millbrook Fields on the 4K plate, and Aldric V2 in battle (LLK-15)

- **The right map:** 1-2 now uses `millbrook-fields-4k` (source in `docs/art/map-direction/millbrook-fields-4k.png`). Its roads and 10 pads were retraced from the plate's colours; the earlier painted-terrain plate is no longer used.
- **Aldric V2:** painted battles draw the chibi Aldric from the Asset Workshop (`src/art/battle/aldric-v2-{idle,run,attack}.webp`, packed from `mockups/art/aldric-v2/`) instead of the V1 atlas. `aldricPoseV2` in `src/aldric-battle.ts` picks the cel. The slash plays at 5/9 speed so its blade lands on the engine's .15 s contact. A hit holds the ready cel with the recoil and a code white flash (there is no hit sheet).
- **Checks:** 189 tests, typecheck and `git diff --check` passed. In the browser pane, wave 8 walked both traced roads on the 4K plate.
- **Known limits:** the V1 atlas stays for the workshop pages, which still label V1 as the game's sprites.

## 2026-12-10 — Millbrook Fields on its painted map (LLK-15)

- **1-2 is playable:** Millbrook Fields gets its painted plate (`src/art/battle/millbrook-fields.webp`, from `docs/art/map-direction/millbrook-fields-1-2-painted-terrain.png`). The west and north roads meet at a Y-junction and share one road east. The north road opens at wave 3. The 10 painted pads are the build spots. Roads and pads were traced from the plate's road and pad colours, not by eye.
- **Painted maps by data:** any map with `painted` is a painted battle (`state.ts`), and `flat.js` picks its plate by map key. The new map is appended to `MAPS`, so the 3.x maps keep their indices; the map test and `npm run sim` now cover only maps with a 3.x baseline.
- **Progression:** 1-2 opens after 1-1, and 1-3 now needs a 1-2 win.
- **Checks:** tests, typecheck and `git diff --check` passed. In the browser pane, a wave walked both roads, crossed both bridges and the junction, and leaks cost castle health.
- **Known limits:** waves (8) and gold (280) are a placeholder (LLK-17). Aldric and all spells appear by default until LLK-16 and LLK-18. No 1-2 tutorial or dialogue yet.

## 2026-12-10 — Millbrook polish: nags, tower build, one set of roads, wander, view options

- **Nags:** Hessa stops nagging once the player has built a third tower or a second Archer (`towers <= 2` in `nagFor`).
- **Tower build:** a new tower settles in from just above and fades up with a dust ring, with no squashing (`tower()` in `src/flat.js`).
- **Roads:** the hand-traced roads are now Millbrook's lanes in `src/content/maps.ts`, and `PAN_ROUTES` reads them. The chevrons, the wave preview and the enemies follow one path per road; the lower road shares the orchard road's first stretch.
- **Wander:** enemies on the painted road drift sideways along it (`wander()` in `src/engine/enemies.ts`, seeded, so battles stay deterministic). Arrow and cannon shots lead the drifted position.
- **View options:** a battle HUD button opens a strip with Road traces (`R`: the lane and a pale band for where enemies spread) and Tower ranges (`T`). Both are remembered under `lastLight.view.v1`; the save keys are untouched.
- **Checks:** 186 tests, typecheck and `git diff --check` passed (the staged change was also tested on its own). The wave preview, wander and strip were seen in the browser pane, but no wave was watched walking the lanes.
- **Known limits:** `npm run sim` ignores the wide road, so it can't see these changes; its existing gaps (Millbrook win length, Highland Pass, Ember Crater) are unchanged. The 0.5 artifact is live without the nag, build and road fixes.

## 2026-12-09 — Version 0.5, "One Step at a Time"

- **Version 0.5:** a patch note covers the one-lesson-at-a-time Millbrook tutorial, the orcs-first last push, Hessa's nags and the lighter file.
- **Lighter file:** `millbrook-lane`, the world map, `runner-sprint` and `orc-march` are WebP now (4 files, 2.6 MB to 1.1 MB). The built file drops from 9.73 MB to 7.58 MB.
- **Start battle blink:** the title's demo battle showed through for the 0.9 s fade. The map and briefing now hide under the fade (`#fade` sits above them).
- **Checks:** 185 tests, typecheck, `git diff --check` and the build passed.
- **Known limits:** the nag cards are covered by tests only, not played; the fade itself was not seen in the browser pane (its transitions did not run there).

## 2026-12-09 — Millbrook tutorial: one instruction at a time, and Hessa's nags

- **Lock:** after wave 1 the Cannon comes first, then the Archer upgrade. Wave 2's countdown is frozen until the player follows each step (only while they can afford it, so it can't soft-lock), other plots stay closed, towers can be selected for stats and range but show no upgrade button except the Archer at the upgrade step, and Aim and Sell stay hidden until the orchard-road scene. The Cannon can't be upgraded in the lesson.
- **Rush:** upgrading the Archer between waves 1 and 2 sends wave 2 after 3 s (`upgradeRush` in `src/content/maps.ts`, applied in `upgradeTower`).
- **Nags:** two non-blocking Hessa cards (waves 3 and 5) for a player sitting on gold with only an Archer and a Cannon. Groundwork for the Stubborn as a Mule secret, which is planned in `docs/ACHIEVEMENTS.md` and not built.
- **Checks:** 185 tests, typecheck and `git diff --check` passed; lock and rush played in the browser pane. The nag cards are covered by tests only, not played.
- **Known limits:** the nags earn nothing yet (no `achievements` in the save).

## 2026-12-09 — Millbrook's last push without the ogre

- **Wave 6:** the Ogre Brute, a mini-boss, leaves Millbrook Lane and debuts in River Crossing. The last wave is 8 goblins and 4 orcs (1,217 health at Casual, against 1,663). The orcs march first, one up the orchard road and three low, and the goblins set off 5 s later and catch them mid-road. Hessa's ogre scene becomes `talk.mill.last`, and the briefing and wanted posters no longer show the ogre.
- **Checks:** 181 tests, typecheck and `git diff --check` passed. A bot following Hessa's path wins 20 of 20 Casual seeds (Keep about 51 with an orchard archer, about 31 without).
- **Known limits:** `npm run sim` now flags Millbrook's Watch win length (about 115 s, against 149 s before and 156 s in 3.x), because the slow ogre no longer ends the battle. Win rate and castle health still match. Ember Crater's castle-hp gap predates this.

## 2026-12-09 — Ogre walk, and new art in the Asset Workshop

- **Ogre Brute walk:** a 12-frame walk sheet (`src/art/battle/ogre-walk.webp`, from the Veo clip) and a new almanac portrait from the approved concept. Battles draw him walking.
- **Asset Workshop:** Battle Sprites gains the Ogre Brute walk. The Enemy Almanac shows the goblin, orc and ogre walk sheets from `src/enemy-walks.js`, walking on the selected enemy's stage, and marks enemies with new battle art in light green and the rest in light red.
- **Removed:** the replaced goblin run sheets and the static goblin, orc and ogre battle sprites.
- **Checks:** 181 tests, typecheck and `git diff --check` passed. Both workshop pages played in the browser pane with no console errors.
- **Known limits:** the in-game almanac portraits for the goblin and orc are still the old paintings.

## 2026-12-09 — Millbrook Fields ambient motion

- The Asset Workshop previews brighter downstream water highlights, two swaying reed clumps, and a staggered gust through two patches of wheat on the approved Millbrook Fields painting. The canvas layer is ready to use once the battle has registered paths and build pads.
- Increased the wind sway slightly and made the scarecrow shuffle on click, tap, or keyboard activation in the preview. Its interaction also works with ambient motion paused.
- Checks: 181 tests, typecheck, the single-file build, and Chrome playback controls on the standalone preview passed.

## 2026-12-08 — Version 0.4, "Painted Only"

- **Version 0.4:** a patch note covers the 3D removal (`cedf907`): battles stay on the painted overhead map, the title demo plays Millbrook, the hero book shows painted art and hero ability areas show on the map. Dev notes carry the code details.
- **Checks:** 181 tests, typecheck, `git diff --check` and the build passed. The 0.4 note renders on localhost with its hero portrait.

## 2026-12-08 — Patch notes for players, dev notes on localhost

- **Patch notes:** the 0.3 and 0.2 entries keep to what players notice; reasons and fixes to unreleased work move to a `dev` section. A Dev notes tab shows it only on localhost, so the playtest shows players' notes alone.
- **Checks:** 181 tests, typecheck and `git diff --check` passed.

## 2026-12-08 — 2D only: the 3D game is gone

- **Every battle is flat:** Start battle no longer switches to a 3D view on any map. `src/main.js` draws through `src/flat.js` with a 2D overhead camera (pan, zoom, picking) and keeps no 3D scene, models, effects, sky or day/night.
- **Removed:** Three.js, `src/hero-*.js`, the `hero-viewer/` workshop and its launch config, the 3D hero book preview (the book shows painted art) and the `__shot`, `__enemyDims`, `__muzzles` and `__mapInfo` hooks. Hero ability rings now draw on the flat view.
- **Title demo:** Watch mode plays the painted Millbrook (`wideRoad` is no longer play-only), building only on its pads, and always returns to Millbrook.
- **Checks:** 181 tests (one new: the painted Watch demo), typecheck, `git diff --check` and the single-file build (10.28 MB → 9.58 MB) passed. In the browser pane: River Crossing build, upgrade, range ring, wave, enemy card and hero move; Millbrook pads; the almanac hero page; the title demo.
- **Known limits:** painted art is now most of the build (about 9.2 MB). `npm run sim` shows a castle-hp gap that predates this change. The demo only plays Millbrook until other maps are painted.

## 2026-12-08 — Millbrook playtest, version 0.3

- **Version 0.3, "Hessa's Pace":** a patch note covers the batch below. The 0.2 entry is back to what shipped in 82e3342.
- **Waves:** Millbrook's waves are written out (`script` in `src/content/maps.ts`): 4; 5+2; 6+2; 7+3; 7+3; 7+3 and the ogre. Enemy health grows 18% a wave (was 30%). From wave 3, about a third of each wave takes the orchard road, with the orcs together on alternating roads (fixed in `waveGroups`, not a coin flip per group).
- **Calling waves:** waves 2 and 3 come on the 20 s countdown. `callFrom: 4` and `callAt: 4` (engine, `roadBusy`) open early calls from wave 4 with 4 enemies or fewer on the road. The `holdWaves` input is gone.
- **Tutorial:** a Cannon step on pad 0 ("or upgrade your Archer"). Towers and upgrades open only once taught. Frost, spells and the speed button are hidden on Millbrook, which is Casual only. Hovering Send wave runs chevrons along the next wave's roads. The ogre scene waits for wave 5 to clear, and the orchard scene uses the full card.
- **Checks:** 180 tests, typecheck and `git diff --check` passed. A bot following only Hessa's path wins 20 of 20 Casual runs with the Keep at about 58 (it won 17 of 20 at about 9 with the old waves). Replayed the tutorial to wave 4 in the browser pane: build ring, upgrade lock, hidden spells, countdown waves and the orchard scene.
- **Known limits:** `npm run sim` flags River Crossing, Highland Pass and Ember Crater as easier than 3.x, from the Archer buff (none is in the MVP). Nothing on screen counts down waves 2 and 3.

## 2026-12-07 — Millbrook balance: difficulty alone scales health

- **No map modifier on Millbrook:** its enemy health is ×1, so only difficulty scales it (×1 Casual, ×1.25 Normal, ×1.5 Impossible). Gold stays 260.
- **Archer damage 10 → 12** on every map, to carry Millbrook without a hero. Folded into the 0.2 patch note.
- **Tests:** the 3.x tower-stat hashes were re-recorded. The Watch-opening gold check counts back what the AI buys in its first 3 s, and Aldric's downtime check allows the fall and respawn ticks.
- **Checks:** 179 tests, typecheck and `git diff --check` passed. A bot building archers on the pads that cover the most road wins every Casual run and 23 of 24 Normal runs, and 1–7 of 8 Impossible runs.
- **Known limits:** `npm run sim` now flags Highland Pass and Ember Crater as easier than 3.x (neither is in the MVP). Mire's Edge rose but stays within range.

## 2026-12-07 — Millbrook playtest, version 0.2

- **Version 0.2, "The Millbrook Playtest":** a patch note covers the whole tutorial batch (LLK-4, 5, 7, 8 and 10): the guided opening, story scenes, wanted posters, Millbrook's towers-only balance and the new Settings.
- **Lane card:** "They come in from the left…" has no Next button. It fades up on its own 5 s after the camera tour, or on Space, Enter or a click (`auto` on a step).
- **Flowing chevrons:** while a pan card is up, 16 small earth-brown chevrons stream along the road toward the Keep. The lane uses a hand-traced route (`PAN_ROUTES`) that keeps them in the middle of the painted road. They replace the single white arrow.
- **Build lock:** until the build step, no plot opens. During it, only the plot Hessa points at opens, and only the Archer can be built; dimmed towers in the ring take no clicks. Start wave stays hidden until the first tower.
- **Pointer:** the pulsing ring under the pointer is gone, and pan cards no longer point at a spot on the road.
- **Keep sprite:** painted maps no longer draw the Keep at the end of the lane (`keep.webp` is left out of the build).
- **Checks:** 179 tests, typecheck, `git diff --check` and the single-file build (10.3 MB) passed. Replayed the opening in the browser pane at 1024 × 768: the tour, the auto card, Space and click, the build lock and the Archer build.
- **Known limits:** Hessa's lane card, her opening line and the briefing still mention the Keep. The HUD message line is cut off with "…", "Send wave 2" can be called while wave 1 is still on the road, and the Goblin Raider poster names towers Millbrook doesn't teach. The orchard pan wasn't replayed after the last camera change.

## 2026-12-07 — Millbrook tutorial camera (LLK-10)

- Ease into the entrance-to-Keep and orchard shots, then glide back to the player's view as soon as the shot ends (no hold on the last frame), or at once on an early skip. Reduced motion keeps the camera still.
- Keep the orchard dialogue and portrait below the chevron trail.
- Checks: 179 tests, typecheck, single-file build and Git whitespace check passed. Replayed the tutorial cues at 1280×720 and 1920×900, including an early advance.

## 2026-12-07 — Wanted poster and tutorial polish (LLK-8)

- **Wanted poster:** the first time an enemy type walks on, in any battle, the battle pauses behind a nailed-up "wanted" notice. It shows the enemy's art, description, health, speed and armour bars (`enemyPips()` in `src/tutorial.ts`) and what it's weak to. Each poster plays once per save (`enemy.<type>` in `save.learned`). A dialogue scene due at the same moment plays first. Design A from `mockups/new-enemy-card.html`.
- **Rewritten scenes:** all six Millbrook dialogue scenes now say plainly who is coming, what is at stake and what to do.
- **Pointer:** the tutor's pointer is now a white SVG arrow with a dark outline and a glow. The old arrow's outline was cut off, leaving it gold on gold.
- **Locked pan:** during the tutor's camera pans, dragging and scrolling the map do nothing.
- **Start wave highlight:** on the call-wave cards, Start wave pulses. On the first one, the battlefield also dims.
- **Dimmed towers:** on the build card, every tower except the Archer is dimmed in the build ring.
- **Checks:** 175 tests and typecheck pass. In the browser, the Orc Spearman and Ogre Brute posters each appeared once (the Goblin Raider's in wave 1 was added later), held the battle and were saved. Esc closes a poster.
- **Millbrook wave 1:** the four goblins now walk single file, at least 1.6 s apart, instead of three abreast. One Archer on the plot the tutorial points at stops all of them on every difficulty (before: Keep 100 → 96 on Normal). This affects only the painted wide road, so `npm run sim` (Watch battles) is unchanged: its Millbrook and River Crossing GAP lines predate this change. The test is in `test/game.test.ts`, and the three-abreast test now uses wave 2.
- **Several new enemies:** a wave's new enemy types now share one poster card, at most three, in the order they arrive (`newEnemies()`). With more than one, a Sighted list beside the poster shows each enemy's portrait and a two-word summary (`enemyTraits()`). Click a name or use ↑/↓ to switch; one "Got it" closes the card. The card opens when the wave is called, before anyone walks in. A type beyond the third, or one that reaches the road some other way, gets its own card when it appears. Goblin Raiders now get a poster too. Tip cards hide while a poster is open. This is design M3 in `mockups/new-enemy-card.html`.
- **Reset all progress (LLK-7):** Settings now has a Progress section for everyone. Two clicks within 4 s start a fresh save with a newer `epoch`, so `mergeSave()` drops older copies in this browser, the cloud save and other devices. It also turns testing mode off. The save keys and cloud path are unchanged.
- **Checks:** 178 tests and typecheck pass. In the browser, River Crossing's wave 1 showed the goblin and orc on one card, held the battle and saved both. A reset left 0 / 63 stars, with Millbrook open and the rest locked.

## 2026-12-07 — Settings and testing tools (LLK-7)

- The world map has a ⚙ Settings button. It shows the version and the build's commit (`+` marks uncommitted changes), set by `vite.config.js` as `__COMMIT__`.
- In testing mode, Settings adds a Testing section: the testing-mode switch (the star counter's 5-tap still works) and **Replay tutorial**, which makes the next Millbrook battle show every step and scene again without clearing `save.learned`.
- In testing mode, the pause menu has testing tools: jump to wave N, +1000 gold, win now and lose now. They are engine inputs (`devWave`, `devGold`, `devEnd`) with tests in `test/game.test.ts`.
- Fixed: learning a tutorial step wrote the tutor's own list over `save.learned`; it now adds to the saved list.
- Linear moved to its own workspace (linear.app/last-light-keep), with LLK-1 to LLK-6 kept at their numbers. This project reaches it through the `linear-llk` MCP server.
- Checks: 174 tests and typecheck pass. In the browser, a replay showed the opening scene with every step already saved, and jump to wave 6, win now and lose now each reached their scene within about 30 seconds of starting.
- Known limits: Win now awards real stars to the save. Replay covers one battle, so a retry in the middle of a replay goes back to the saved progress.

## 2026-12-06 — Publishing plan and one dev port

- AGENTS.md now plans for two artifacts. The live URL stays on 3.6 until Greenvale 1.0. A playtest artifact, made at the first playtest release, gets 0.2 to 0.9.
- Agents now suggest a version bump when a player-visible batch is finished, but never bump without a yes.
- The dev server is pinned to port 5219 with `strictPort` in `vite.config.js`, so a second `npm run dev` fails instead of starting a duplicate. `launch.json`, the README link and AGENTS.md all match.
- Checks: 162 tests, typecheck, build and `git diff --check` pass. A second dev server was refused on 5219.

## 2026-12-06 — Asset Workshop, Aldric V2 and unit heights

- Added the Asset Workshop (`mockups/`), with these pages:
  - **Movement Pacing**, including a unit-height lineup.
  - **Attack Pacing**: Aldric's attack interval and swing length against an orc, with a hit reaction drawn in code.
  - **Aldric Choreography**: V1 and V2 play the same idle, run, attack and hit sequence.
  - **Sprite cards** for Aldric V1 and V2, the goblin and the orc.
- Aldric's chibi V2 idle, run and slash sheets live in `mockups/art/aldric-v2/` only. The game still uses V1.
- `src/battle-unit-scale.js` gives each unit's height in tiles and sets `METRES_PER_TILE = 0.9`, which makes Aldric 1.86 m. Both enemy renderers now read these heights.
- The Iron Knight, Ogre Brute, Rune Golem, Gruk and Stone Warlord are drawn taller in battle. This is drawing only, with no rule changes.
- Also includes the in-progress work: the Millbrook Lane repaint, the walk sprites for the goblin and the orc, and the docs cleanup.
- Checks: 162 tests and typecheck passed, the single-file build is 10.3 MB, and `git diff --check` is clean.
- Known gaps: there is no patch note yet for the bigger enemies, and speed and range are not yet given as words for the planned bio page.

## 2026-12-03 — Painted Aldric in Millbrook Lane

- Added Aldric's painted idle, run, sword attack, and hit reaction to Millbrook Lane. The renderer mirrors the sprites for left-facing action, times the swing to the engine's melee hit, and flashes and recoils when Aldric loses health.
- Redrew the moving attack poses against the idle reference, matched the first and last attack frames to the adjacent idle poses, and cleaned the idle hair cutout. Added a standalone animation preview with frame stepping and scrubbing.
- Verified with 161 tests, typecheck, the 8.14 MB single-file build, and Git whitespace checks. The earlier browser smoke test exercised both directions, a melee strike, and the hit flash in Millbrook Lane. The painted sprites are scoped to that battle.

## 2026-11-30 — Hero models removed from the build

- Removed the authored Aldric and Corwin `.glb` models and their loading, battle animation, Almanac version switch and Hero Workshop button. Heroes use the built-in voxel models everywhere.
- The single-file build drops from 14.0 MB to 7.8 MB.
- Verified with `npm test` (158 tests), `npm run typecheck`, `npm run build`, `git diff --check`, the Almanac hero preview and a River Crossing battle as Corwin in the dev build. `hero-viewer/` and its models stay in the repo but are no longer built in.

## 2026-11-30 — Development checkpoint

- Saved the painted Millbrook battle pilot, tower animation studies, balance experiments, battle reporting, and save-merge work together with their tests and art references.
- All 158 tests, typecheck, and the 14.0 MB single-file build passed. The simulator still flags the known River Crossing castle-health gap against the 3.x baseline. Millbrook still uses the pilot terrain during battle.

## 2026-11-30 — 0.1 development baseline

- Started the rebuild at 0.1 and reserved 1.0 for the first MVP release. This is a local version reset. Earlier patch notes and save identifiers are retained.
- Verified package and in-game version agreement, tests, typecheck, and the single-file build.

## 2026-11-30 — Painted campaign and MVP scope

- Reworked the Ashen March campaign order and story, added the painted world map, title, loading art, first briefing and Aldric selection portrait, and removed the superseded map picker.
- Reduced the embedded hero textures, keeping all model geometry and animation data intact. Defined Greenvale as the MVP chapter in `docs/MVP.md`.
- Checked the campaign entry and both revised models in the browser. Tests, typecheck, and the single-file build passed. The final Millbrook battlefield registration and revised world-map export are pending.

## 2026-11-28 — Battle details

- The engine now keeps a battle report (`src/engine/report.ts`, `g.report`): hero falls, time down, damage dealt, taken and prevented, kills, enemies held, healing, distance walked and each skill's casts and results; per-tower damage, kills, shots, damage per gold, idle time and War Drum and Rally boost time; soldier deaths, kills and holding time; spell casts, damage and kills; castle damage by wave and enemy type; damage by type and overkill; gold by source and spending; wave times and early calls.
- The end card has a "View details" link that opens the full report; Back returns to the card.
- The end card's hero picker (the hero for a retry) now shows only after a defeat; after a win, the next briefing has its own.
- Counting doesn't change battles: `npm run sim` gives the same numbers as before (its River Crossing castle-health gap was already there).
- Verified with `npm test` (138 tests, 3 new), `npm run typecheck`, `git diff --check`, and two 1-1 battles in the dev build at desktop and phone width. Limits: a burn from both Kindle and Ashen Ward counts as Kindle; Static Charge, Shatter, Bleed and Frost Bite damage show only in the totals. Not yet in a release.

## 2026-11-28 — Rally stats and hero respawn

- Rally the Line shows its boost: a tower under the banner shows its faster "Fires every" in a green tile, with "Rally the Line: fires 20% faster." The soldier card shows the faster attack time in green on the Damage line, with "Rally the Line: attacks 30% faster." (20% for Aldric). Both update live and combine with the War Drum.
- Heroes recover where they fell instead of at the Keep; the portrait hint says "Back on their feet in N s".
- Verified with `npm test` (135 tests), `npm run typecheck`, `git diff --check`, and in the dev build: Archer under a banner, Cannon outside it, a Militiaman's card under it, and Aldric recovering on the road. Not yet in a release.

## 2026-11-28 — Save merge under test

- Moved `mergeSave()` from `main.js` into `src/save.ts`, typed, with six tests: best stars, tracks and claims win; the result is the same in either order and stable when repeated; the newer War Council picks win; settings only fill gaps; pre-track saves merge; a newer reset epoch replaces older progress. `main.js` keeps the localStorage clearing on a reset.
- Fix: the last patch seen (`seenPatch`) now carries between devices, so the patch-notes dot no longer comes back on a second device.
- Hovering the hero portrait in battle shows the hero's passive and the move hint, in place of the plain browser tooltip.
- Verified with `npm test` (135 tests), `npm run typecheck`, `git diff --check`, and the world map loading in the dev build with no console errors; the portrait tooltip checked in a 1-1 battle with Aldric.

## 2026-11-28 — 3.6 Heroes Take Charge

- Released the hero kits: automatic skills, Aldric's buff (28 damage, Hold Fast cleave, Rally's 20% tower and hero boost), 12 s recovery, and early waves shortening hero recharges. Patch note 3.6 and version 3.6.0.
- Published the 14.93 MB build to the existing artifact as version 65; capabilities and sharing carried forward. Verified with 129 tests, typecheck, the patch notes in the built page, and no console errors. No battle was played in the built page.
- Added a `dist` preview entry to `.claude/launch.json` for checking the built file.

## 2026-11-27 — 3.5 Corwin Ashguard Remodeled

- Put Corwin’s revised model and nine animations into battle and the Almanac. Ranged and melee auto attacks have separate poses. When defeated, his head slumps to the ground and his lantern drops before the model sinks.
- The local Hero Workshop keeps both model versions and adds a shadowed floor for inspecting ground contact.
- Published the 14.93 MB Corwin-only build to the existing Claude artifact as revision 64. The release snapshot passed all 123 tests, typecheck and browser checks for attacks, casts, defeat, respawn and an older save. The signed-in artifact showed patch 3.5, Corwin’s Almanac and existing campaign progress. The signed-out preview prompted for sign-in.
- Verified the combined checkout with all 129 tests, typecheck, a single-file build and `git diff --check`.

## 2026-11-27 — Hero kits and simulator

- Hero skills cast themselves, as in Kingdom Rush: the player only moves the hero. Each hero keeps a passive and three skills, each with a trigger in `src/content/heroes.ts` (enemies close in, low health, enough burning). The HUD shows recharge and charge instead of casting, and Q/W/E no longer cast.
- Aldric: damage 28 (was 22). Hold Fast swings also hit every other held enemy for 50%. Rally the Line fires without Barracks and speeds Aldric and towers within 3 tiles by 20%. Both heroes recover in 12 s (was 15). Calling a wave early also takes the seconds skipped off hero skill recharges and recovery.
- `npm run sim -- --heroes` replays each seed's no-hero purchases for every hero. Left to itself the build AI reacted to a hero's kills and swung River Crossing by 40 points; the 3.4 findings that Aldric and Kindle hurt there came from that. `docs/M4.md` plans hero progression and holds the new baseline: a level 1 hero adds 0 to 10 points of wins.
- Verified with `npm test` (129 tests), `npm run typecheck`, `git diff --check`, the hero simulator, and a Corwin battle in the browser. Not yet in a release build or patch notes; the published 3.5 build predates it.

## 2026-11-26 — 3.4 Hero Workshop

- Updated Aldric and Corwin’s in-game models. Aldric’s v2 animations are active in battle, and the Almanac has v1/v2 playback and manual model rotation.
- Added a versioned full-size Hero Workshop to both Almanac pages. It opens on the selected hero and carries over Aldric’s motion version, with reference art, camera presets, zoom and frame stepping. The standalone workshop remains available offline. Corwin’s workshop model is a static pose.
- Verified with all 123 tests, TypeScript, the single-file game build, the standalone workshop build, and Git whitespace checks. Chromium verified both workshop links, Aldric’s motion switch and frame stepping, Escape navigation, and Shield Wall in battle. The game build is 14.7 MB.
- Fixed Claude hosting compatibility by mounting the workshop in the game document and decoding inline models and textures without network requests. Chromium also verified both models under a policy that blocks network requests and frames.
- Moved the Hero Workshop and model comparison to local development. The standalone viewer and local Almanac now switch between the original and revised models for both heroes. The workshop plays each model’s actions and preserves the camera on version switches. The production build keeps one release model per hero and updates the 3.4 patch notes.
- Renamed the release to 3.4 Hero Model Update and dropped Corwin from its notes, as only Aldric's model changed. Patch notes show hero portraits through a new `he:<hero>` icon key. Verified with `npm test` (123 tests), `npm run typecheck`, `npm run build` (8.8 MB) and the patch notes in Chrome; published as artifact version 60.

## 2026-11-25 — 3.3 Captain and Coal

- Replaced the pause screen with the compact Parchment menu and fixed its overlay sticking on the world map. Checked Resume, Restart, Almanac, and World map in Chrome, including a 320 px viewport check. All 123 tests, the TypeScript check, the single-file build, and the Git whitespace check passed.
- Added Aldric Vane and Corwin Ashguard as pre-battle and replay picks, with HUD abilities, animated voxel rigs, and eight playable Almanac clips each. Hero movement cuts across clear terrain and interpolates between engine ticks.
- Restored War Drum ability effects and per-target Shaman heal sparkles. The UI and engine now read the same balance data from `src/content/`.
- Verified with `npm test` (120 tests), `npm run typecheck`, `npm run build`, and `git diff --check`. Chrome verified Corwin’s eight clips, playback controls, movement, and Kindle. Watch benchmarks match the pre-release engine on all seven maps. River Crossing, Highland Pass, and Ember Crater retain their existing gaps against the 3.2 recording.
- Hero balance is a first pass.
- Hero HUD and healing (branch `m3/hero-hud-and-healing`): the hero panel moves to the bottom left beside the spells, with one portrait per hero, a health bar, abilities with recharge sweeps, The Gate Holds' charge ring, need, spent and aiming states, tooltips and a Cancel bar while aiming. Soldiers heal 5% a second out of combat (was 2%), Paladins and heroes 10% (Paladins were 5%, heroes didn't heal), Field Medic 8% (was 3%). Ashen Ward reaches 2.5 tiles (was 1.5) and no longer pushes bosses; Undying Coal's bonus is 1 gold (was 3). Fixed: the hero panel stayed on the world map after Quit, Shield Wall's move refusal said there was no route, and the spell bar's recharge dials and visibility, lost in milestone 2. The briefing marks the chosen hero with a tick. 122 tests; `npm run sim` against 3.2 now flags River Crossing's castle health (80 against 55) as soldiers heal faster.
- Battle HUD (branch `m3/battle-hud`): the level panel, top-right speed, camera and pause buttons, and Send wave card follow the design canvas. Pausing opens a card with the level, difficulty, hero and battle stats, plus Resume, Restart, Almanac and Quit. Tap the hero or its portrait, then the ground, to move. Taps on trees or plots walk to the nearest open tile within 2.5 tiles. Hero abilities moved to Q, W and E. With a hero in battle, the camera rotates on Z and X.
- Battle HUD wrap-up verified with `npm test` (123 tests), `npm run typecheck`, `npm run build`, and `git diff --check`. The single-file build stays on 3.3.

## 2026-11-24

- Milestone 2 (branch `m2/renderer-port`): battles run on the engine. `main.js` draws the engine's records (enemies, towers, soldiers, projectiles, ground patches), plays its events as effects, and sends the player's actions as inputs; about 850 lines of 3.x battle rules are deleted. The baseline is re-recorded from 3.2 with the Shaman fix. Tesla chains, Meltdown and Flashover now carry drawing info in their engine events.
- Verified with `npm test` (117 tests), `npm run typecheck`, a TypeScript check of `main.js` for undefined names, `npm run sim` (all maps match except Ember Crater's castle health, 22 against 10), `git diff --check`, and in the browser: Watch battles on every map and a played battle through every action. Not yet drawn: the War Drum's Thunder and Charge pulses, and per-enemy Shaman heal sparkles.
- Fixed in 3.2: Goblin Shamans heal again and Frost Wraiths sway and trail again. The 3.2 Ogre animation change deleted both blocks by accident; they are restored exactly as in 3.1. Verified with `npm test`, `npm run build` and `git diff --check`.
- Gameplay and polish batch, first published under 3.1, then bumped to 3.2 "Heavy Footsteps": its patch notes moved from 3.1 into a new 3.2 entry, and package.json is now 3.2.0:
  - Gruk's Mire Stomp: every 12 s, once a tower is within 2.5 tiles, a 0.7 s wind-up, then towers within 2.5 tiles are stunned for 2 s. In the game and the engine.
  - Calling a wave early takes the seconds skipped off every spell cooldown, in the game and the engine.
  - The Ogre Brute and Gruk share a smoothed heavy animation: sway, breathing while fighting, a club wind-up and slam, and Gruk's stomp wind-up. The first Ogre version threw an error on every hit and dropped a frame; that's fixed.
  - Spell buttons show the game's tooltip on hover. Upgrade previews show a stat that drops, such as Rangers' health, in red.
- Verified with `npm test` (117 tests), `npm run typecheck`, `npm run sim` on Mire's Edge (still matches 3.x), and `git diff --check`. Checked spell tooltips, the cooldown cut and an error-free Gruk battle in the browser. Not checked by eye: the animation, and the red upgrade stat.
- Added the hero art for Aldric Vane and Corwin Ashguard: 2 badges, 6 ability icons, 8 portraits and 2 Almanac cards, cut to transparent WebP. The art isn't used by the game yet; heroes arrive with the rebuild. The model reference sheets are still to come.
- Verified with `npm run build` (2.9 MB, about 120 KB more, since the Almanac cards load automatically) and `git diff --check`.
- Documented the wrap-up workflow for recording checked work in one focused commit. Version bumps, Git pushes, and Claude artifact publishing each require an explicit request.
- Verified with `npm test` (114 tests), `npm run typecheck`, and `git diff --check`.

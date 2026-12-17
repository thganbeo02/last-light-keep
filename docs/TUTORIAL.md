# Millbrook Lane tutorial (LLK-4, LLK-5)

See the [Millbrook development sequence](ROADMAP.md#millbrook-sequence) and [playtest checks](ROADMAP.md#millbrook-lane).

The design for teaching a first-time player at 1-1 Millbrook Lane. Desktop only, with mouse and keyboard.

## What a first-time player meets today

I played a fresh save at 1024 × 768 on 2026-12-06.

| Where | What happens | Why it hurts |
| --- | --- | --- |
| Title | The controls hint ("Tap a stone plot… pinch or scroll to zoom") shows before the player has seen a battle. | It's text about things they can't see yet. |
| World map | 0/63 stars, red dots on Upgrades and Notes, and a small 1-1 marker with nothing pointing at it. | The first click isn't obvious, and the 63 stars feel like a lot. |
| Briefing | Six facts, three towers, three enemies (one an ogre), three difficulties and two heroes. **Start battle** is below the fold. It also says "1 portal", but Millbrook has two roads from wave 3. | Too many choices before the first build, and one fact is wrong. Corwin is outside the Greenvale scope. |
| Battle opens | The tip sits over the top of the map. It says "stone plot" and mentions flying enemies, which Millbrook doesn't have. Nothing shows where enemies come from or what to protect. | The player doesn't know where the threat is or what losing looks like. |
| Aldric | He stands tiny at the Keep gate, far from the fight. Nothing introduces him, and Rally, Wall and Gate are unexplained. | The player may never notice they have a hero. No step teaches moving him. |
| Wave timer | From wave 1, the next wave counts down and sends itself ("starts in 17 s"). | A player with one tower is pushed before they've learned upgrades. |
| Tips | One strict queue, and **Got it** skips a step without doing it. The orc tip waits behind the upgrade tip. A new enemy shows only as truncated HUD text. | Players can skip the lesson by accident, and warnings arrive late. |
| Wave 3 | Orcs come down the upper road with no warning. | This is the moment LLK-5 exists for. |
| Retry and replay | `tutReset()` replays every tip on each attempt. | LLK-4 asks for retry and replay to remember what's been learned. |

## What Kingdom Rush and BTD6 do

- **Kingdom Rush, Southport.** It opens with short panels (objective, how to build, basic tower types). Pointers mark Start Battle, a build spot and the early call for the next wave. Only level-one towers are offered. New tools unlock at a wave start, each with its own pointer ([wiki](https://kingdomrushtd.fandom.com/wiki/Southport)). Calling a wave early pays gold, and you do it from the enemy icon at the road entrance.
- **BTD6, Monkey Meadow.** A guide character (the Tutorial Monkey) walks you through the first Dart Monkey, starting the round and, a little later, the first upgrade, one action at a time ([wiki](https://bloons.fandom.com/wiki/Dart_Monkey_(BTD6))).
- **What they share:**
  - one action per prompt, with a pointer on the exact thing to click;
  - the game waits for that action;
  - each idea is taught just before it matters;
  - the player finds out what the threat is and where it comes from before being asked to stop it.

## Principles for Millbrook

1. **One action, one pointer, then wait.** A teaching step holds the battle until the player does the thing. There's no **Got it** that skips it.
2. **Show the stakes first:** the road, where the goblins enter, and Hessa's cart at the Keep.
3. **Hessa speaks.** Lines are in her voice and stay under about 15 words. The tutorial is part of the story, not a manual.
4. **Just in time.** Upgrades come when there's gold for one. The second road comes right before wave 3.
5. **No hero yet.** Millbrook is towers only. Aldric joins at 1-2 Millbrook Fields (see "Aldric at 1-2" below).
6. **The player's own way counts.** Any plot or any tower finishes the step. Pointers suggest; they don't force.
7. **Remember what's learned.** A step the player has finished never repeats, in a retry or a replay.

## The flow

**Teaching steps** hold the battle; **notes** are one-shot cards that don't hold anything.

| # | When | Pointer on | Hessa says (draft) | Done when |
| --- | --- | --- | --- | --- |
| 0 | First visit to the map | The pulsing 1-1 marker | (none) | 1-1 is opened |
| 1 | The battle opens | The camera tours the lane (5 s), then glides straight back to the full map. Sixteen small chevrons flow along the lane while the card is up. | "They come in from the left. The Keep is up the hill." (no button) | 2 s after the tour, the card fades up on its own; Space, Enter or a click sends it early |
| 2 | After the pan | A plot at the first bend, then the Archer in the ring | "Build on a marked plot. Archers are cheap and quick." | The Archer is built on that plot. Until this step, no plot opens; during it, only the pointed plot and the Archer do. Start wave stays hidden until this first tower. |
| 3 | After the first build | **Start wave 1** (hovering it runs chevrons along the road the wave takes) | "Ready when you are. Call the first wave." | Wave 1 is called |
| 4 | During wave 1 | (none: let them watch) | | |
| 4b | Between waves 1 and 2, after the orc scene, with 100 gold | Plot 0, by the barrels, then the Cannon in the ring (every other tower dimmed, other plots closed). Towers can be selected for stats and range, but have no upgrade button, and Aim and Sell stay hidden until the orchard-road scene. | "A Cannon hits a whole group. Build one here." | A Cannon is built. No hold: between waves nothing moves, and a hold would freeze the new tower before it rises. Cannon plus upgrade: no wave 2 leaks in 20 Casual runs (the plot above it: 6 of 20 leak). |
| 5 | After the Cannon, once there's gold for an upgrade | The tower, then the upgrade button (Archer only; the Cannon can't be upgraded yet) | "Your archers can do better. Upgrade the tower." | The Archer reaches level 2. Until then wave 2's countdown stays frozen (while the player can afford the next step); the upgrade sends wave 2 in 3 s (`upgradeRush`). |
| 6 | Once wave 3 is out | The wave panel | "Call the next wave early for bonus gold." | Waves 2 and 3 come on the 20 s countdown and can't be called early; from wave 4 the player can call once 4 or fewer enemies are on the road. |
| 7 | Before wave 3 can be called | The camera pans to the orchard road, with a ghost arrow and the nearest free plot | LLK-5: "They've found the orchard track. Watch the upper road too." | Any tower near that road, or **Start wave 3** |

**Notes** (one-shot cards with the enemy's art, shown the first time it appears):
- **Orc Spearman:** armour reduces physical damage. Upgrade the Archer and use Cannon splash against groups.
- **Ogre Brute:** not on Millbrook since 2026-12-08. He's a mini-boss and debuts in River Crossing, where Frost is open.

Millbrook has no hero, so the hero panel, hero choice and Aldric are all hidden there.

**Briefing on the first visit:** show the story, towers and enemies, with **Start battle** in view. Fix "1 portal" to "2 roads". Default the difficulty to Normal and hide that choice until 1-1 has been won once. There's no hero choice in Millbrook. Keep Corwin out of the Greenvale hero choice until he's recruited.

## How to build it

All of this is UI, so the engine doesn't change. Holding the battle uses the existing pause.

- **`src/tutorial.ts`, new and pure:**
  - the step table (id, `when`, `target`, line, `done`, `hold`);
  - `activeStep(state, learned)`, which returns the step to show.
  - It reads a small snapshot built from the engine battle `G` (wave, gold, towers, hero, enemy positions) plus the latest events (`built`, `waveCalled`, `upgraded`). It never reads the legacy `game.*` fields.
  - Tested in `test/tutorial.test.ts`: the order, holds, skipping learned steps and the player's-own-way cases.
- **`main.js`, the tutorial section:**
  - Replace `TUTS.mill` and `tutTick` with a thin runner. It builds the snapshot, asks `activeStep`, pauses when `hold` is set, and draws the card and pointer.
  - Keep the `TUTS` tips for the other maps for now.
- **The pointer:** one DOM element, an arrow and a pulsing ring, placed every frame.
  - World targets (plot, tower, hero, road point) are projected with `flatXY`.
  - HUD targets (the wave button, the ring's buttons) use `getBoundingClientRect`.
  - Camera pans reuse `flatView`.
- **The card:** Hessa's name and a portrait where her art exists, placed at the edge away from the pointer. It has no **Got it** on teaching steps.
- **Saves:**
  - Add `save.learned: string[]`, for example `["mill.build", "mill.wave", …]`.
  - `mergeSave()` takes the union of both copies, so a step learned on one device stays learned on the other. Test this in `test/save.test.ts`.
  - The save keys and the cloud path stay the same.
- **Not now:**
  - a "Replay tutorial" button (add it if playtesters ask);
  - teaching Aldric (1-2: see below);
  - phone and touch.

## Verify

- Play a fresh save in the browser pane at 1024 × 768 and at 1440 × 900. Every pointer must land on its target, and every hold must release.
- Lose wave 2 and retry: learned steps don't repeat, and steps not yet learned still show.
- Win, then replay 1-1: no teaching steps, and the enemy notes don't repeat.
- Run `npm test`, `npm run typecheck`, `npm run build` and `git diff --check`.
- Then the real test, LLK's exit criterion: two new players get through it with no help.

## As built (2026-12-06)

- **Code:** `src/tutorial.ts` holds the steps (tested in `test/tutorial.test.ts`), and the tutor section of `main.js` runs them. The learned steps are saved in `save.learned` and merged by `mergeSave()`. `__tutor()` shows the tutor's state, and `__step(n)` runs it.
- **The wave countdown** (2026-12-08): Millbrook's waves 2 and 3 arrive on the usual 20 s countdown, as in other maps; the player no longer clicks to send them. Two map rules in the engine (`roadBusy` in `src/engine/game.ts`, tested in `test/game.test.ts`) limit early calls: `callFrom: 4` opens them with wave 4, and `callAt: 4` only with 4 enemies or fewer on the road. Scenes still hold the battle, countdown included. The old `holdWaves` input is gone.
- **Holding the battle:** the upgrade step and the second-road warning freeze the battle. The player's builds and upgrades still go through while it's frozen.
- **Second road:** the warning shows as soon as wave 2 has finished arriving, before the player can call wave 3. The battle freezes mid-wave while the camera pans and Hessa speaks.
- **Step 0:** the world map already pulses the open level, so no new code was needed.
- **Balance:** without Aldric, the old Millbrook (200 gold, enemy health ×0.8) was lost by most test runs on Normal. Millbrook now has 260 gold and no health modifier of its own (×1), so only difficulty scales enemy health (×1, ×1.25, ×1.5), and the Archer's damage went from 10 to 12 for every map. A test bot that builds archers on the pads covering the most road (3, 4 or 6 of them, eight seeds each) wins every Casual and Normal run, ending with the Keep at 75–99 health on Casual and 36–84 on Normal. On Impossible it wins 1–7 of 8 runs, depending on how many towers it builds. Archers on poor pads lose on Normal, so where you build matters.
- **Waves 3–6** (2026-12-08): a test player following only Hessa's path (an upgraded Archer and Cannon) lost 10 of 20 Casual runs, most in wave 3, when the orchard road opens with nothing covering it. Enemy health now grows 18% a wave (was 30%) and waves 2–6 bring 2, 2, 3, 3 and 4 orcs (were 2, 3, 3, 4, 5). Waves 5 and 6 then dropped to 7 goblins and 3 orcs (were 8–9 goblins and 4 orcs). Millbrook's waves are now written out in `script` in `src/content/maps.ts` (4; 5+2; 6+2; 7+3; 7+3; 7+3 and the ogre) instead of coming from a formula, and the orchard split stopped being a coin flip per group: about a third of each wave goes up the orchard road, the orcs together on the lower road in waves 3 and 5 and the upper in 4 and 6, and the ogre on the lower road. Enemy health per wave (4, 5, 6) is 703, 830 and 1,663, against 940, 1,519 and 3,472 before. Hessa's path alone now wins 20 of 20 with the Keep at about 58; with one more Archer on the orchard road it ends at about 86, and building on, about 95.
- **The last push** (2026-12-08): the ogre left Millbrook (he's a mini-boss; River Crossing already sends ogres from wave 5). Wave 6 is now 8 goblins and 4 orcs (1,217 health at Casual, against 1,663 with the ogre). The orcs march first and the goblins set off 5 s later, catching them just past halfway on both roads, so the crowd forms mid-road and pays off the Cannon. It's still about a third on the orchard road, but the orcs split too: one up the orchard, three on the lower road (`waveGroups`, the battle's last wave). A bot following Hessa's path, with an Archer on the orchard road as her road2 scene asks, wins 20 of 20 with the Keep at about 51 (64 with the ogre); skipping the orchard, it still wins 20 of 20 at about 31 (42). With 5 orcs those were 49 and 30.

## Dialogue scenes (2026-12-07)

A portrait panel across the bottom carries the story and the enemy warnings. The tip card and pointer stay for anything that asks the player to click.

- **Cast:** Hessa (confident, proud, worried, urgent, determined, sad), her niece Tam, a teenage Vietnamese lookout (calm, alarmed, grinning, worried, smirking, skeptical), and a goblin scout (grinning), who shows that someone is paying the raiders. Hessa stands on the right and everyone else on the left.
- **Scenes** (script in `src/content/dialogue.ts`): the opening (before the lane pan), orcs (wave 1 clear, before the upgrade step; orcs arrive in wave 2), the orchard track (once wave 2 is cleared, before wave 3, while the camera pans to the upper road; replaces the road2 card), the last push (`talk.mill.last`, once wave 5 is cleared, or as wave 6 starts if called early; it was the ogre scene), the win (before the victory card) and the loss (before the defeat card). The orc and ogre notes are gone.
- **Rules:** a scene holds the battle. A click, Space or Enter finishes the line, then moves on. Scenes can't be skipped. Lines show as handwritten notes by the speaker's portrait: Hessa on the right, everyone else on the left. Each plays once per save: seen ids (`talk.mill.*`) go in `save.learned`, so the save shape and `mergeSave()` are unchanged. In-battle scenes are tutor steps with `talk: true`; the win and loss scenes play from `endScene()`.
- **Art:** Hessa’s six expressions each have two gaze directions. Both use transparent 336 × 420 WebPs displayed at 168 × 210. Set `to: 'player'` for direct address to select the version in `src/art/portraits/player/`. Character exchanges use the original sideways gaze. The panel looks up `src/art/portraits/<who>-<mood>.webp` and shows the speaker’s initial when art is missing.
- **Replaying it (LLK-7):** in testing mode, Settings → Replay tutorial makes the next Millbrook battle show every step and scene again. It ignores `save.learned` for that battle instead of clearing it, because `mergeSave()` would merge the cloud copy's steps back. Pause → Jump to wave 6, Win now and Lose now reach the last-push, win and loss scenes in seconds.
- **Wave 1 (one archer):** on the painted road, wave 1's goblins walk single file, at least 1.6 s apart, so the single Archer the build card asks for stops them all. Later waves still come three abreast.
- **Starting over:** Settings → Reset all progress gives a fresh save on every device (two clicks).
- **Wanted poster (LLK-8):** when a wave in an enemy’s debut level brings types the save hasn't seen, calling it pauses the battle for a notice (up to three on one card, with a Sighted list to switch between them) with its art, bars and weaknesses (Millbrook: the Goblin Raider in wave 1 and the Orc Spearman in wave 2). Seen posters go in `save.learned` as `enemy.<type>`, so Replay tutorial brings Millbrook's back.
- **Lane route:** the chevrons follow a hand-traced route (`PAN_ROUTES` in `src/tutorial.ts`), not the engine's path, so they stay in the middle of the painted road. The orchard pan's chevrons use the engine's path.
- **No Keep sprite:** painted maps no longer draw the Keep at the end of the lane. Hessa's lines and the briefing still mention it.
- **Spotlights:** the camera pans lock map input, the call-wave cards pulse Start wave (the first also dims the battlefield), and the build card dims every tower but the Archer.

## Nags (Stubborn as a Mule)

After the lesson, a player with 60+ gold, a free plot and only Archers and Cannons gets a short Hessa card (6 s, never holds) once wave 3 is reached and again at wave 5 (`nagFor` in `src/tutorial.ts`). Any other tower type ends them. The achievement itself is planned in `docs/ACHIEVEMENTS.md`, not built.

## Aldric at 1-2 (Millbrook Fields)

The Frost Spire and Barracks notices open immediately on entering 1-2, where every tower can reach level 3. The Goblin Shaman debuts in wave 4. Dismissing the notices starts the opening scene (`talk.fields.open`, Tam then Aldric) without a camera pan. Then, once per save (`save.learned`):

1. **`fields.hero`**: Aldric's card, no hold: "Point me where you need a sword. Click me, then a spot on the road." The spotlight and pointer mark Aldric on the battlefield. Selecting him reveals his card and moves the pointer to the road. Both bottom cards hide during dialogue. Building opens with Start wave 1 after the abilities notice. The card stays up during his walk. Skip advances to the abilities even while he is moving.
2. **`fields.heroAbilities`**: once Aldric arrives or the player skips movement, a held parchment notice names Rally the Line, Shield Wall and The Gate Holds with their triggers, effects and recharge. The abilities cast on their own, so the notice says when each fires.
3. **`ability.<name>`**: the first time each ability fires, a toast (`#abToast`) names it. It never pauses the battle, and shows on any map with Aldric.

Dismissing the abilities reveals Start wave 1.

Hessa calls out the north bridge before wave 3. Tam and Aldric warn of the final push before wave 8. Both scenes wait for a clear road or play as the wave starts if called early. An ordinary retry remembers completed scenes. Settings → Replay first-time experience replays them using battle-local flags.

The win and loss scenes are `talk.fields.win` (sets up 1-3's ferryman) and `talk.fields.lose`. 1-3 no longer introduces him. The junction pad and first-orc Frost hints, Militia Call step and wave script are still open (LLK-17 to LLK-19).

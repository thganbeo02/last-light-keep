# MVP exit criteria

Development starts at 0.1. Use 0.x for pre-MVP versions. The first MVP release is 1.0, with later releases continuing from there. Assign 1.0 once the checks below pass and we explicitly decide to release it.

## Playable scope

Ship Greenvale as a short, complete chapter. Start with Hessa's seed cart, follow the levy through River Crossing and Thornwood, and finish at Mire's Edge by reopening the barge route and recovering the Greenvale ember. Start from those four existing battle slots, in that order. Millbrook Fields can come later. The chapter can use Aldric alone, three clearly distinct towers, and the enemy roles needed to teach targeting, upgrades, and defending a choke point. Gruk gives the chapter a final encounter.

## Level plan

| Battle | What we have | MVP work |
| --- | --- | --- |
| 1-1 Millbrook Lane | Six waves on the painted farm. From wave 3, enemy groups split between the roads under and over the orchard. No hero: Aldric joins later, so the map is tuned for towers only (260 gold, enemy health ×1 so difficulty alone scales it, Archer damage 12). | Teach build, call wave and upgrade while protecting Hessa's seed cart (see `TUTORIAL.md`). Use the existing Archer, Cannon, and Frost as the proposed launch trio. Align the final farm terrain, road, and build pads. |
| 1-3 River Crossing | Ten waves on a playable bridge map. Bats first appear here. | Introduce Aldric: his arrival, a first-time step for moving him, then a note on his abilities (move this to 1-2 once Millbrook Fields is built). Paint the crossing and use the first bat wave to teach air targeting. Give Cannon and Frost clear work on the ground approach. The rescued ferryman identifies the royal seal. |
| 1-4 Thornwood | Ten waves on a playable forest map. Sappers join from wave two. | Paint the foresters' road. Show how sappers disable towers, then ask the player to cover the approach with Aldric and mixed towers. Let Corwin trace the shipment without requiring recruitment. |
| 1-5 Mire's Edge | Twelve waves on a playable causeway map with boar riders and Gruk in the final wave. | Paint the causeway and barge market. Make charges and Gruk's final wave readable, then close the chapter with the reopened barge route and recovered ember. |

Finish Millbrook end to end first. Carry its painted scale, input, and rendering into the remaining three battles. Confirm the three-tower roster in a Normal playthrough before changing campaign unlocks or wave balance.

## Exit checklist

- [ ] **Start to finish.** From a fresh save, Play leads to Millbrook Lane and every required win opens the next battle. Mire's Edge ends the chapter with an explicit victory screen. Any future stages shown on the world map are clearly marked and cannot interrupt progression.
- [ ] **Tutorial.** Millbrook Lane has one readable path. A first-time player can place a tower, start a wave, upgrade a tower, and understand where enemies are going without outside instructions. Have at least two new players try the opening unaided and fix anything that stops them.
  - [x] Testing tools (LLK-7): in testing mode, Settings on the world map can replay the whole Millbrook tutorial, and the pause menu can jump to a wave, add 1000 gold, or win or lose at once. Settings shows the version and build commit.
  - [x] Wanted poster (LLK-8): each enemy type's first appearance pauses the battle for a notice, once per save.
  - [x] Tutorial camera (LLK-10): frame the entrance, Keep and orchard fork, with the orchard dialogue clear of the route.
- [ ] **Battle loop.** Complete all four stages on Normal using the launch roster. Verify a defeat, retry, replay, and return to the map. Each included tower has a reason to be picked, and each included enemy's distinguishing behavior is visible or explained before it matters.
- [ ] **Art and input.** The four included battles share the painted style. Units stay on their visible lanes, build pads match their hit areas, and entrances and exits are readable. Check the title, map, briefings, HUD, and results at desktop widths with mouse and keyboard. Phone and touch support are out of scope for 1.0.
  - [x] Wire the ten-frame Goblin Raider run into Millbrook's painted battle. The cycle takes 0.7 seconds at normal speed, holds its frame when stopped, and keeps its facing on near-vertical roads.
  - [x] Wire the eight-frame Orc Spearman march into the painted battle. The cycle takes 0.96 seconds at normal speed, holds its frame when stopped, and keeps its facing on near-vertical roads.
  - [x] Set the Goblin Raider and Orc Spearman reference heights to 4/3 and 2.2 tiles respectively (`ENEMY_HEIGHT` in `src/battle-unit-scale.js`), with selection areas that follow the sprites.
- [ ] **Progress.** A win and its stars survive reload. A save from 3.6 keeps its earned stars. On the artifact, verify that progress merges across two sessions and the older session cannot overwrite a newer win.
- [ ] **Release build.** Tests, typecheck, and the single-file build pass. The HTML stays below 16 MB. Smoke-test the built file from title through battle and results before assigning a release version.

Corwin recruitment, hero XP and talents, the separate Millbrook Fields fight, the remaining regions, more towers and enemies, and the full bell finale can follow after the MVP.

**Hosting (decided 2026-12-06).** Stay on the claude.ai artifact through 1.0, because its `db` and `user` capabilities give cloud saves and sign-in for free. Look at standalone hosting only after Greenvale, and only if players without a Claude account can't keep their progress. Test that with a signed-out browser on the playtest artifact.

If the game moves:
- List it on itch.io first, since it suits a single HTML file and players look there.
- For a site of its own, use Netlify or Cloudflare Pages. Avoid Vercel, because its free Hobby plan doesn't allow commercial use.
- Connected to Git, these hosts deploy on every push to `main`, so a push would then mean a release.
- Saves are the real work. Either keep them on the device or build one small save backend, and move the existing artifact saves over.

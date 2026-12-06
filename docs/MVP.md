# MVP exit criteria

Development starts at 0.1. Use 0.x for pre-MVP versions. The first MVP release is 1.0, with later releases continuing from there. Assign 1.0 once the checks below pass and we explicitly decide to release it.

## Playable scope

Ship Greenvale as a short, complete chapter. Start with Hessa's seed cart, follow the levy through River Crossing and Thornwood, and finish at Mire's Edge by reopening the barge route and recovering the Greenvale ember. Start from those four existing battle slots, in that order. Millbrook Fields can come later. The chapter can use Aldric alone, three clearly distinct towers, and the enemy roles needed to teach targeting, upgrades, and defending a choke point. Gruk gives the chapter a final encounter.

## Level plan

| Battle | What we have | MVP work |
| --- | --- | --- |
| 1-1 Millbrook Lane | Six waves on the painted farm. From wave 3, enemy groups split between the roads under and over the orchard. Aldric's idle, run, attack, and hit reaction render in battle. | Teach build, call wave, upgrade, and move Aldric while protecting Hessa's seed cart. Use the existing Archer, Cannon, and Frost as the proposed launch trio. Align the final farm terrain, road, and build pads. |
| 1-3 River Crossing | Ten waves on a playable bridge map. Bats first appear here. | Paint the crossing and use the first bat wave to teach air targeting. Give Cannon and Frost clear work on the ground approach. The rescued ferryman identifies the royal seal. |
| 1-4 Thornwood | Ten waves on a playable forest map. Sappers join from wave two. | Paint the foresters' road. Show how sappers disable towers, then ask the player to cover the approach with Aldric and mixed towers. Let Corwin trace the shipment without requiring recruitment. |
| 1-5 Mire's Edge | Twelve waves on a playable causeway map with boar riders and Gruk in the final wave. | Paint the causeway and barge market. Make charges and Gruk's final wave readable, then close the chapter with the reopened barge route and recovered ember. |

Finish Millbrook end to end first. Carry its painted scale, input, and rendering into the remaining three battles. Confirm the three-tower roster in a Normal playthrough before changing campaign unlocks or wave balance.

## Exit checklist

- [ ] **Start to finish.** From a fresh save, Play leads to Millbrook Lane and every required win opens the next battle. Mire's Edge ends the chapter with an explicit victory screen. Any future stages shown on the world map are clearly marked and cannot interrupt progression.
- [ ] **Tutorial.** Millbrook Lane has one readable path. A first-time player can place a tower, start a wave, upgrade a tower, and understand where enemies are going without outside instructions. Have at least two new players try the opening unaided and fix anything that stops them.
- [ ] **Battle loop.** Complete all four stages on Normal using the launch roster. Verify a defeat, retry, replay, and return to the map. Each included tower has a reason to be picked, and each included enemy's distinguishing behavior is visible or explained before it matters.
- [ ] **Art and input.** The four included battles share the painted style. Units stay on their visible lanes, build pads match their hit areas, and entrances and exits are readable. Check the title, map, briefings, HUD, and results at desktop and phone widths, including mouse, touch, and keyboard navigation where supported.
  - [x] Wire the ten-frame Goblin Raider run into Millbrook's painted battle. The cycle takes 0.7 seconds at normal speed, holds its frame when stopped, and keeps its facing on near-vertical roads.
  - [x] Wire the eight-frame Orc Spearman march into the painted battle. The cycle takes 0.96 seconds at normal speed, holds its frame when stopped, and keeps its facing on near-vertical roads.
  - [x] Set the Goblin Raider and Orc Spearman reference heights to 8 ÷ 6 and 12 ÷ 6 tiles respectively, with selection areas that follow the sprites.
- [ ] **Progress.** A win and its stars survive reload. A save from 3.6 keeps its earned stars. On the artifact, verify that progress merges across two sessions and the older session cannot overwrite a newer win.
- [ ] **Release build.** Tests, typecheck, and the single-file build pass. The HTML stays below 16 MB. Smoke-test the built file from title through battle and results before assigning a release version.

Corwin recruitment, hero XP and talents, the separate Millbrook Fields fight, the remaining regions, more towers and enemies, and the full bell finale can follow after the MVP.

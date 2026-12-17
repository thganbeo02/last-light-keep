# MVP exit criteria

See the [development roadmap](ROADMAP.md) for sequencing and the [Millbrook Fields scope decision](ROADMAP.md#greenvale-campaign).

Development starts at 0.1. Use 0.x for pre-MVP versions. The first MVP release is 1.0, with later releases continuing from there. Assign 1.0 once the checks below pass and we explicitly decide to release it.

## Playable scope

Ship Greenvale as a short, complete chapter. Start with Hessa's seed cart, follow the levy through River Crossing and Thornwood, and finish at Mire's Edge by reopening the barge route and recovering the Greenvale ember. Start from those four existing battle slots, in that order. Millbrook Fields can come later. The chapter can use Aldric alone, three clearly distinct towers, and the enemy roles needed to teach targeting, upgrades, and defending a choke point. Gruk gives the chapter a final encounter.

## Level plan

| Battle | What we have | MVP work |
| --- | --- | --- |
| 1-1 Millbrook Lane | Six waves on the painted farm. From wave 3, enemy groups split between the roads under and over the orchard. No hero: Aldric joins later, so the map is tuned for towers only (260 gold, enemy health ×1 so difficulty alone scales it, Archer damage 12). | Teach build, call wave and upgrade while protecting Hessa's seed cart (see `TUTORIAL.md`). Use the existing Archer, Cannon, and Frost as the proposed launch trio. Align the final farm terrain, road, and build pads. |
| 1-3 River Crossing | Ten waves on a playable bridge map. Bats first appear here. | Paint the crossing and use the first bat wave to teach air targeting. Give Cannon and Frost clear work on the ground approach. The rescued ferryman identifies the royal seal. |
| 1-4 Thornwood | Ten waves on a playable forest map. Sappers join from wave two. | Paint the foresters' road. Show how sappers disable towers, then ask the player to cover the approach with Aldric and mixed towers. Let Corwin trace the shipment without requiring recruitment. |
| 1-5 Mire's Edge | Twelve waves on a playable causeway map with boar riders and Gruk in the final wave. | Paint the causeway and barge market. Make charges and Gruk's final wave readable, then close the chapter with the reopened barge route and recovered ember. |

Finish Millbrook end to end first. Carry its painted scale, input, and rendering into the remaining three battles. Confirm the three-tower roster in a Normal playthrough before changing campaign unlocks or wave balance.

## Tower specialisation design

A Level 4 specialisation starts with its own attack. Each specialisation offers **three abilities**, and each tower may buy **two** with battle gold. Buying Rank I fills one slot. Ranks II and III improve the same ability. The unchosen ability locks once both slots are filled. Towers choose independently during the battle.

**War Council proposal.** Selected specialisations could unlock a sidegrade in the War Council. Before a battle, the player could swap it into one of the three offered positions. In battle, the same two-ability cap and gold purchases apply. Reserve ideas below are candidates for this system.

### Tower groups and identity

Grow toward four tower families per Council group across the campaign, with room for a fifth that serves a distinct job. The working groups are the Watch (Archer, Barracks, War Drum), the Foundry (Cannon, Tesla), and the Hearthkeepers (Frost, Flame). Shared Council upgrades belong to the group. Named sidegrades are for individual specialisations that gain a new build choice.

Keep Tesla's jumps useful against spread-out targets and flyers. Keep Flame's identity in sustained heat and burning ground, and Scattergun's in an instant close-range blast. Tie Barracks to the Watch through its crews and equipment, and make War Drum's road-crew signals visible when it supports nearby defenses.
### Archer balance

Display attack speed as **every X s**. Keep Level 2 at 130g cumulative cost and one arrow per attack. Level 3 costs 240g cumulative and fires its second arrow only at a different enemy in range. Start playtesting with that second arrow at **35% damage** (12.1 physical damage before armor), with the primary arrow at 34.7.

At base stats, Level 3 deals 78.2 DPS against one enemy and 105.5 against two. Two Level 2 towers (260g) deal 79.1 combined, so Level 3 saves a pad and wins when targets group up.

Longbow costs 220g to specialise and focuses heavy shots on one priority enemy. Volley costs 250g to specialise and starts with two archers who deal full damage to distinct targets. Buy Wide Formation during battle to recruit the third archer.

### Frost balance

Proposed Levels 1–3 slow by **50% / 55% / 60%**, all for **2.5 s** in a **1.5-tile** radius. The shard deals magic damage to its direct target.

Deep Freeze is the autonomous single-target damage branch. For 240g, it fires at the strongest enemy by default for 40 magic damage every 0.78 s at 7 tiles. The hit slows that enemy by 40% for 2 s. Glacier Field is the area-control branch. For 260g, the mage deals 20.2 magic damage to the direct target every 0.78 s at 7 tiles. The impact slows by 70% for 3 s in a 2.2-tile radius.

### Cannon balance

Cannon is the Foundry's ground-only physical splash tower, built from quarry guns. Shell damage falls from full at the center to half at the blast edge. For Levels 1–3, keep the 6.4-tile range and current gold costs. Level 2 buys heavier shells. Level 3 uses alternating barrels for a faster cadence and a wider blast.

| Proposed base level | Step cost | Damage | Attack speed | Range | Splash radius |
| --- | ---: | ---: | --- | ---: | --- |
| Level 1 | 100g | 34 | Every 2.00 s | 6.4 tiles | 1.8 tiles |
| Level 2 | 120g | 60 | Every 2.00 s | 6.4 tiles | 1.8 tiles |
| Level 3 · Twin Battery | 170g | 60 | Every 1.50 s | 6.4 tiles | 2.1 tiles |

Center-hit DPS is 17 / 30 / 40 before armor, at cumulative costs of 100g / 220g / 390g. Twin Battery fires one shell per attack.

These Level 4 numbers are current engine values at the first specialisation rank, before War Council bonuses. Recheck the Level 4 damage and attack speed formulas when implementing the Level 3 changes, since both specialisations currently inherit those stats.

| Specialisation | Step cost | Damage | Attack speed | Range | Attack area |
| --- | ---: | ---: | --- | ---: | --- |
| Level 4 · Siege Mortar | 300g | 127.7 | Every 2.07 s | 12 tiles | 3-tile splash, 40% armor penetration, 3-tile minimum targeting range |
| Level 4 · Scattergun | 280g | 127.7 | Every 1.04 s | 4.5 tiles | Instant 70° cone, full damage throughout in the current engine |

Siege Mortar covers distant armored groups. Scattergun defends tight bends and choke points. Start by playtesting Scattergun with full damage through the inner half of its cone's reach, falling linearly to 60% at maximum range.
### Proposed default abilities

These lineups and rank values are starting points for playtesting. Values are listed in Rank I / II / III order.

| Specialisation | Ability | Gold per rank | Effect |
| --- | --- | --- | --- |
| Longbow | Bodkin Point | 90g / 75g / 95g | Heavy arrows ignore 25% / 40% / 55% of the target's armor. |
| Longbow | Far Shot | 85g / 75g / 90g | Against enemies at least 8 tiles away, arrows deal 20% / 30% / 40% bonus physical damage. |
| Longbow | Finish the Hunt | 130g / 95g / 115g | On a 10 s cooldown, replace the regular shot with a 1.8× shot if its target is below 25% / 30% / 35% HP. The ability stays ready until the target qualifies. |
| Volley | Wide Formation | 95g / 80g / 100g | Rank I recruits one archer who fires at a third enemy. Their arrow deals 45% / 65% / 85% of normal arrow damage. |
| Volley | Crossfire | 110g / 90g / 110g | Regular volley hits mark enemies for 2 s. The next hit from a different Archer tower on each marked enemy consumes the mark and deals 15% / 22% / 30% bonus damage. |
| Volley | Sky Screen | 90g / 75g / 90g | When at least two flyers are in range, assign up to two regular arrows to distinct flyers. Those arrows deal 20% / 35% / 50% bonus damage. |
| Deep Freeze | Bore Lance | 90g / 75g / 95g | Shards ignore 20% / 35% / 50% of the target's magic resistance. |
| Deep Freeze | Cold Reservoir | 110g / 90g / 110g | With no target, bank one charge every 1.5 s, up to 2 / 3 / 4. The next shard spends all charges for 14 bonus magic damage each. |
| Deep Freeze | Crystal Lock | 135g / 105g / 125g | On a 12 / 10 / 8 s cooldown, the next hit freezes for 0.5 / 0.7 / 0.9 s. Bosses are slowed by 90% for that duration, then return to the normal shard slow. |
| Glacier Field | Rime Chips | 95g / 80g / 100g | Hit up to 3 / 4 / 5 other enemies in the burst for 30% / 40% / 50% of base shard damage. |
| Glacier Field | Glacier Wake | 120g / 90g / 110g | Every 7 s, the next ground hit leaves a strip of ice 1.8 / 2.5 / 3.2 tiles back along the route. The strip lasts 3 s, slows by 35%, and yields to a stronger slow. |
| Glacier Field | Whiteout | 140g / 110g / 130g | If a burst catches at least four ground enemies, they deal 15% / 22% / 30% less damage to allied soldiers for 3 s. Cooldown 8 s. |
| Siege Mortar | Breaker Shells | 115g / 90g / 110g | Enemies within 1 tile of the blast center take the hit with 50% / 60% / 70% total armor penetration at the initial specialisation rank. Add 10 / 20 / 30 percentage points to the normal penetration at higher ranks, capped at 100%. |
| Siege Mortar | Rangefinder | 95g / 80g / 95g | Shell travel time is 15% / 25% / 35% shorter. Recalculate the lead for the faster shell. |
| Siege Mortar | Split Fuse | 145g / 110g / 135g | Every 9 s, the next shell leaves a charge 1.5 tiles farther along its target's route. After 0.8 s, the charge deals 35% / 50% / 65% of normal shell damage in a 1.3-tile radius, using the same splash falloff and base armor penetration. |
| Scattergun | Wide Choke | 110g / 85g / 105g | Widen the cone's full angle to 85° / 100° / 115°. |
| Scattergun | Close Quarters | 100g / 85g / 100g | Ground enemies within 1.75 tiles take 15% / 25% / 35% bonus physical damage from the blast. |
| Scattergun | Repulse | 140g / 105g / 125g | Every 8 s, the next blast hitting at least two ground enemies pushes the two nearest eligible survivors back 0.3 / 0.45 / 0.6 tiles along their routes. Bosses are ineligible. |

### Reserve abilities

| Specialisation | Ability | Gold per rank | Effect |
| --- | --- | --- | --- |
| Longbow | Pinning Shot | 115g / 90g / 110g | On a 12 / 10 / 8 s cooldown, the next successful hit slows a ground enemy by 40% for 1.5 s. |
| Volley | Rolling Release | 105g / 85g / 105g | When a regular volley hits at least three enemies, shorten the next reload by 10% / 16% / 22%. |
| Deep Freeze | Cold Pursuit | 105g / 85g / 105g | Fire up to two normal shards at the current target after it leaves range, within 0.8 / 1.2 / 1.6 extra tiles. Acquire new targets within normal range. |
| Glacier Field | Hail Relay | 120g / 95g / 110g | When a burst hits at least three enemies, launch a second burst at the largest cluster in range missed by the first. Radius 0.8 / 1.1 / 1.4 tiles. Slows by 40% for 2 s, deals no damage and has an 8 s cooldown. |

## Exit checklist

- [x] Match ground range indicators and targeting with vertical reach at 65% of horizontal reach.
- [ ] **Start to finish.** From a fresh save, Play leads to Millbrook Lane and every required win opens the next battle. Mire's Edge ends the chapter with an explicit victory screen. Any future stages shown on the world map are clearly marked and cannot interrupt progression.
- [ ] **Tutorial.** Millbrook Lane has one readable path. A first-time player can place a tower, start a wave, upgrade a tower, and understand where enemies are going without outside instructions. Have at least two new players try the opening unaided and fix anything that stops them.
  - [x] Let players replay tutorials, battle dialogue and ending scenes from world map Settings without resetting tutorial progress.
  - [x] Testing tools (LLK-7): in testing mode, Settings on the world map can replay the whole Millbrook tutorial, and the pause menu can jump to a wave, add 1000 gold, or win or lose at once. Settings shows the version and build commit.
  - [x] Wanted poster (LLK-8): show each enemy only in its campaign debut level, once per save or on first-time replay of that level.
  - [x] Match Hessa’s six expressions and gaze direction to her dialogue in Millbrook Lane and Millbrook Fields.
  - [x] Give Tam six right-facing expressions across the two Millbrook battles.
  - [x] Tutorial camera (LLK-10): frame the entrance, Keep and orchard fork, with the orchard dialogue clear of the route.
- [ ] **Battle loop.** Complete all four stages on Normal using the launch roster. Verify a defeat, retry, replay, and return to the map. Each included tower has a reason to be picked, and each included enemy's distinguishing behavior is visible or explained before it matters.
- [x] Match Archer and Cannon guide art to the battle layers and show each Barracks level with its own soldiers.
- [ ] **Art and input.** The four included battles share the painted style. Units stay on their visible lanes, build pads match their hit areas, and entrances and exits are readable. Check the title, map, briefings, HUD, and results at desktop widths with mouse and keyboard. Phone and touch support are out of scope for 1.0.
  - [x] Wire the ten-frame Goblin Raider run into Millbrook's painted battle. The cycle takes 0.7 seconds at normal speed, holds its frame when stopped, and keeps its facing on near-vertical roads.
  - [x] Wire the eight-frame Orc Spearman march into the painted battle. The cycle takes 0.96 seconds at normal speed, holds its frame when stopped, and keeps its facing on near-vertical roads.
  - [x] Set the Goblin Raider and Orc Spearman reference heights to 4/3 and 2.2 tiles respectively (`ENEMY_HEIGHT` in `src/battle-unit-scale.js`), with selection areas that follow the sprites.
  - [x] Preview ambient brook, reed and wheat motion on the approved Millbrook Fields plate in the Asset Workshop.
  - [x] Paint walkability and test routes in the Road Editor. Heroes and soldiers cross the Fields brook on the bridges.
  - [x] Narrow enemy rows on both Fields bridges and draw ground units behind the painted railings.
  - [x] Introduce Frost Spire on entry, then play the opening dialogue, spotlight Aldric, reveal his card on selection and unlock building with Start wave 1.
  - [x] Teach Aldric in Fields (1-2), before River Crossing. Warn about the north bridge and final push, then connect the win to the ferryman.
  - [x] Preview both Millbrook Fields roads before wave 1 and keep Aldric’s road destinations precise.
- [ ] **Progress.** A win and its stars survive reload. A save from 3.6 keeps its earned stars. On the artifact, verify that progress merges across two sessions and the older session cannot overwrite a newer win.
- [ ] **Release build.** Tests, typecheck, and the single-file build pass. The HTML stays below 16 MB. Smoke-test the built file from title through battle and results before assigning a release version.

Corwin recruitment, hero XP and talents, the separate Millbrook Fields fight, the remaining regions, more towers and enemies, and the full bell finale can follow after the MVP.

**Hosting (decided 2026-12-06).** Stay on the claude.ai artifact through 1.0, because its `db` and `user` capabilities give cloud saves and sign-in for free. Look at standalone hosting only after Greenvale, and only if players without a Claude account can't keep their progress. Test that with a signed-out browser on the playtest artifact.

If the game moves:
- List it on itch.io first, since it suits a single HTML file and players look there.
- For a site of its own, use Netlify or Cloudflare Pages. Avoid Vercel, because its free Hobby plan doesn't allow commercial use.
- Connected to Git, these hosts deploy on every push to `main`, so a push would then mean a release.
- Saves are the real work. Either keep them on the device or build one small save backend, and move the existing artifact saves over.

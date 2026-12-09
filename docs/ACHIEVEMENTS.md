# Hidden achievements: Millbrook Lane (1-1)

Two secrets for level 1-1. Planned 2026-12-09, **not built**. Rewards are cosmetic only: no stars, gold or balance changes.

## Shared pieces

- **Save:** a new field `achievements: Record<string, number>` holds the unlock time per key. `mergeSave()` takes the union and keeps the earlier time. The save keys and cloud path stay as they are. Add a merge case to `test/save.test.ts`.
- **Surface:** a toast on unlock. The level briefing shows a quiet "Secrets 1/2" line (the count only, never the names). A dedicated achievements screen is a later decision.
- **Never counted:** testing mode (`save.dev`) and Watch mode.

## 1. Stubborn as a Mule (battle behaviour)

Hessa asks twice for more towers. The player ignores her, wins with only the Archer and the Cannon, and she gives in.

- **Prerequisites:** 1-1 in play mode, the Cannon-then-upgrade lesson finished, and the achievement not yet earned (nags stop once it is).
- **The two nags:** short, non-blocking cards from Hessa that never hold the battle or lock anything.
  1. After wave 3 is cleared: "You're sitting on gold. Build something!"
  2. After wave 5 is cleared: "Another tower. I'm begging you."
- **A nag shows only if** the player has at least 60 unspent gold (the cheapest tower), a free plot, and only the Archer and Cannon built. Anyone who builds more is never nagged again.
- **Unlock at victory, all of:**
  - Both nags were shown this battle (the count resets on restart).
  - The battle report shows exactly two towers built, one Archer and one Cannon, with no sells or refunds.
  - No spells cast.
  - Any difficulty. The tutorial path wins 20 of 20 Casual runs; Normal and Impossible are unmeasured.
- **Payoff:** an extra Hessa line at the start of the win scene: "Two towers. Stubborn as a Millward mule... and right." Then the toast.
- **Code:** a repeatable note step in `src/tutorial.ts` that does not persist in `save.learned`, the extra line in `src/content/dialogue.ts`, and a check on `g.report` at victory.
- **Tests:** one for the unlock rule, and one per nag condition in `test/tutorial.test.ts`.
- **Known risk:** an idle Casual player who never builds more earns it by default. Accepted, since they were told twice.

## 2. Hen Party (tap on the map)

Tap every hen in the farmyard and the last one lays a golden egg.

- **Prerequisites:** 1-1 in play mode, with no menu, spell or placement open when tapping. Taps do nothing during a held scene.
- **Condition:** tap each of six hens once. The painted plate has roughly eight; count them on the art and pick six that don't overlap a tower plot.
- **Feedback:** each tap gives a flap, a feather puff and a squawk. The puff and the egg glow can be drawn in code.
- **Unlock:** the sixth tap rolls out a golden egg, Tam says a line ("That one's worth more than the cart!"), then the toast. Tapped hens reset each battle.
- **Code:** hotspots as points in map space in `src/content/`, checked in the tap handler in `main.js`.
- **Tests:** one for the six-unique-taps rule.
- **Timing:** tap eggs on painted maps are parked until after the 1.0 MVP, so build this with the map-motion work.

### Art requirement (Hen Party)

The hens are baked into the painted plate, so a hen that reacts needs a sprite with its painted version removed first.

- **One hen sprite sheet, reused at all six spots** (flipped and slightly varied), plus one brown variant. Frames: idle peck, startled flap, small run.
- **One golden egg sprite** that rolls out of the last hen.
- **The plate:** paint the six chosen hens out of the Millbrook Lane background. Any other hens stay as scenery.
- **Pipeline:** the same as the ogre: concept image, then a Veo clip, then a packed sheet. Source art goes in `art-src/`, and the packed sheet goes in `src/art/battle/` as WebP.
- **Cheaper fallback:** keep the painted hens still and give each tap only a puff, a squawk and a counter. It costs no art but loses the charm.

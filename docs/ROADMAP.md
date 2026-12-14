# Last Light Keep development roadmap

Proposed 14 December 2026, starting from v0.5. Finish Millbrook Lane first so later battles can reuse its controls, art direction and teaching patterns.

Use this page for sequencing and dependencies. [MVP exit criteria](MVP.md) define release scope. [Linear](https://linear.app/last-light-keep/project/greenvale-10-mvp-333ba064928e) tracks status, assignments and acceptance checklists. Check existing changes and the linked issues before starting a step.

## Schedule

These are estimates for one developer with AI assistance, regular art review and playtesting. Dates and version names are proposals. Reassess after the Millbrook playtest and the campaign scope decision.

| Phase | Target window | Proposed checkpoint |
| --- | --- | --- |
| [1. Battle foundations](#battle-foundations) | Dec 15–25, 2026 | Accurate teaching and readable combat |
| [2. Visual identity](#visual-identity) | Dec 28, 2026 – Jan 8, 2027 | 0.6 · The Watch Comes Alive |
| [3. Millbrook Lane](#millbrook-lane) | Jan 11–22, 2027 | 0.7 · The Last Seed Cart |
| [4. Campaign interface](#campaign-interface) | Jan 25 – Feb 19, 2027 | 0.8 · The Ashen March |
| [5. Greenvale campaign](#greenvale-campaign) | Feb 22 – Apr 9, 2027 | 0.9 · The Greenvale Campaign |
| [6. Release candidate](#release-candidate) | Apr 12–30, 2027 | 1.0 if the exit checks pass and release is approved |
| [7. After launch](#after-launch) | May 2027 onward | 1.x priorities based on feedback |

## Priority groups

These 17 batches group the playtest recommendations. The sections below also link existing issues that contribute to each batch.

| Priority | Linear group | Batches |
| --- | --- | --- |
| P0 · High | Millbrook playtest | [LLK-53](https://linear.app/last-light-keep/issue/LLK-53) · [LLK-54](https://linear.app/last-light-keep/issue/LLK-54) · [LLK-55](https://linear.app/last-light-keep/issue/LLK-55) · [LLK-56](https://linear.app/last-light-keep/issue/LLK-56) · [LLK-57](https://linear.app/last-light-keep/issue/LLK-57) · [LLK-58](https://linear.app/last-light-keep/issue/LLK-58) · [LLK-59](https://linear.app/last-light-keep/issue/LLK-59) |
| P1 · Medium | Greenvale playable end to end | [LLK-62](https://linear.app/last-light-keep/issue/LLK-62) · [LLK-64](https://linear.app/last-light-keep/issue/LLK-64) · [LLK-60](https://linear.app/last-light-keep/issue/LLK-60) · [LLK-63](https://linear.app/last-light-keep/issue/LLK-63) · [LLK-67](https://linear.app/last-light-keep/issue/LLK-67) · [LLK-65](https://linear.app/last-light-keep/issue/LLK-65) · [LLK-61](https://linear.app/last-light-keep/issue/LLK-61) |
| P2 · Low | Post-1.0 team backlog | [LLK-66](https://linear.app/last-light-keep/issue/LLK-66) · [LLK-68](https://linear.app/last-light-keep/issue/LLK-68) · [LLK-69](https://linear.app/last-light-keep/issue/LLK-69) |

## Millbrook sequence

Start with the ten issues below. Two P1 tasks come forward because the dialogue and tower controls share the same design system, and the orchard reveal needs testing in the full battle.

[LLK-53](https://linear.app/last-light-keep/issue/LLK-53) → [LLK-9](https://linear.app/last-light-keep/issue/LLK-9) → [LLK-54](https://linear.app/last-light-keep/issue/LLK-54) → [LLK-55](https://linear.app/last-light-keep/issue/LLK-55) → [LLK-62](https://linear.app/last-light-keep/issue/LLK-62) → [LLK-56](https://linear.app/last-light-keep/issue/LLK-56) → [LLK-57](https://linear.app/last-light-keep/issue/LLK-57) → [LLK-58](https://linear.app/last-light-keep/issue/LLK-58) → [LLK-64](https://linear.app/last-light-keep/issue/LLK-64) → [LLK-59](https://linear.app/last-light-keep/issue/LLK-59)

## Battle foundations

1. **Correct the first-run instructions** ([LLK-53](https://linear.app/last-light-keep/issue/LLK-53), [LLK-4](https://linear.app/last-light-keep/issue/LLK-4)). Align the [tutorial](TUTORIAL.md), briefing, Hessa and enemy posters with the actions actually available. Teach Archer, Cannon and upgrading. Explain splash damage accurately. Keep Frost teaching in Fields pending the comparative playtest.
2. **Make crowds readable** ([LLK-9](https://linear.app/last-light-keep/issue/LLK-9), [LLK-54](https://linear.app/last-light-keep/issue/LLK-54), [LLK-3](https://linear.app/last-light-keep/issue/LLK-3)). Reproduce waves five and six in the formation sandbox. Separate bodies and health bars at bends, forks and merges. Compare current scale with 10% and 15% increases. Check shadows, click targets and pad alignment without changing combat timing.
3. **Make hits and escapes visible** ([LLK-55](https://linear.app/last-light-keep/issue/LLK-55), [LLK-44](https://linear.app/last-light-keep/issue/LLK-44)). Review existing Workshop animations. Refine arrows, Cannon recoil and impacts, Frost slowing, reactions, deaths and castle damage. Test with sound on and muted.

**Check before moving on.** At default desktop zoom, a player can distinguish a mixed group, identify which tower is firing and notice a leak.

## Visual identity

4. **Build shared controls first** ([LLK-62](https://linear.app/last-light-keep/issue/LLK-62)). Define type, spacing, illustrated icons, panels, tooltips, buttons, resource indicators and interaction states. Use oak, parchment, brass and amber light. Consider an isolated [Workshop](ART.md) preview before reusing these elements across screens.
5. **Give speakers faces** ([LLK-56](https://linear.app/last-light-keep/issue/LLK-56)). Paint expressions for Hessa, Tam and the Goblin Scout. Replace letters and emotion labels. Check long lines, keyboard advance, skip and the visibility of the lower road during wave six.
6. **Apply the controls to combat** ([LLK-57](https://linear.app/last-light-keep/issue/LLK-57)). Group radial choices, clarify costs and level caps, preview upgrades and strengthen range contrast. Spotlight one action at a time. Keep pointers off descriptions.

**Check before moving on.** Build, upgrade and call a wave on desktop without obscured controls or placeholder speakers.

## Millbrook Lane

7. **Follow the cart** ([LLK-58](https://linear.app/last-light-keep/issue/LLK-58), [LLK-1](https://linear.app/last-light-keep/issue/LLK-1)). Establish the cart and uphill exit in the opening. On victory show the cart leaving the yard before Hessa announces its arrival. Test skipping and replay. Award progress once.
8. **Stage the change of route** ([LLK-64](https://linear.app/last-light-keep/issue/LLK-64), [LLK-5](https://linear.app/last-light-keep/issue/LLK-5)). Signal the orchard opening before wave three. Keep the route visible until enemies turn. Test an entrance bell, wave previews, early rewards and a distinct final assault. Leave room for emergency defenses.
9. **Validate the whole run** ([LLK-59](https://linear.app/last-light-keep/issue/LLK-59), [LLK-3](https://linear.app/last-light-keep/issue/LLK-3), [LLK-12](https://linear.app/last-light-keep/issue/LLK-12)). Compare the two-tower lesson with an experimental Frost introduction. Test the launch trio on Normal before changing unlocks. Check map edges, gold, early calls, poor placements, retry, replay, skipped scenes and reloads.

**Check before expanding.** Have at least two new players try the opening unaided. Record where they hesitate, fix blockers and repeat. Save comparison screenshots at the first build, orchard split, final push and victory. Update the [MVP checklist](MVP.md) against observed results.

## Campaign interface

10. **Title and map** ([LLK-60](https://linear.app/last-light-keep/issue/LLK-60), [LLK-11](https://linear.app/last-light-keep/issue/LLK-11)). Keep the title painting. Frame Greenvale, guide players to the first landmark, then reveal the next route. Check wide screens and returning saves.
11. **Battle screens** ([LLK-63](https://linear.app/last-light-keep/issue/LLK-63)). Carry the shared visual style through the HUD, dispatches, victory, defeat and battle ledger. Verify totals and actionable defeat advice.
12. **Almanac** ([LLK-67](https://linear.app/last-light-keep/issue/LLK-67), [LLK-31](https://linear.app/last-light-keep/issue/LLK-31)). Reuse painted portraits in a bookmarked field journal. Check discovery states and available counters.
13. **War Council** ([LLK-67](https://linear.app/last-light-keep/issue/LLK-67)). Make skill prerequisites, star costs, purchases and resets readable on an illustrated strategy table.
14. **Between-battle guidance** ([LLK-65](https://linear.app/last-light-keep/issue/LLK-65), [LLK-22](https://linear.app/last-light-keep/issue/LLK-22), [LLK-23](https://linear.app/last-light-keep/issue/LLK-23)). Teach stars after the first win, then the Almanac after Fields if included. Introduce hero management and specialisations when usable. Check persistence across sessions.
15. **Connect the story** ([LLK-61](https://linear.app/last-light-keep/issue/LLK-61), [LLK-1](https://linear.app/last-light-keep/issue/LLK-1), [LLK-20](https://linear.app/last-light-keep/issue/LLK-20), [LLK-21](https://linear.app/last-light-keep/issue/LLK-21)). Reuse the dialogue system for the opening, Tam’s discovery of the royal tally and Aldric’s arrival. Follow [campaign lore](CAMPAIGN-LORE.md). Check scene skipping and continuity.

## Greenvale campaign

**Open scope decision.** The [MVP plan](MVP.md#playable-scope) specifies four required battles. The current progression and Linear work also include 1-2 Millbrook Fields. Decide whether Fields ships before committing to a five-battle schedule. If deferred, place Aldric, Frost, spell lessons and the Almanac prompt in the remaining progression and retest the unlock path.

16. **Millbrook Fields, if included** ([LLK-15](https://linear.app/last-light-keep/issue/LLK-15), [LLK-16](https://linear.app/last-light-keep/issue/LLK-16), [LLK-17](https://linear.app/last-light-keep/issue/LLK-17), [LLK-18](https://linear.app/last-light-keep/issue/LLK-18), [LLK-19](https://linear.app/last-light-keep/issue/LLK-19), [LLK-20](https://linear.app/last-light-keep/issue/LLK-20), [LLK-21](https://linear.app/last-light-keep/issue/LLK-21)). Reuse the playable terrain. Tune waves and gold, then teach Aldric, Militia Call, Frost and junction coverage.
17. **River Crossing.** Teach air targeting and Catapult Barrage. Give ground towers useful work and let the ferryman identify the seal.
18. **Thornwood.** Introduce Sappers, tower disruption, specialisations and Corwin’s investigation.
19. **Mire’s Edge** ([LLK-6](https://linear.app/last-light-keep/issue/LLK-6)). Stage charges and Gruk’s encounter, reopen the barge route and recover the ember.

For each battle, settle the story and tactical goal, test roads and pads, tune waves, then finish painted terrain, animation, dialogue and balance. Reuse existing work where available.

## Release candidate

20. **Run the [MVP exit checks](MVP.md).** Complete the required chapter on Normal. Verify defeat, retry, replay, unlocks, ending and desktop input. Check legacy 3.6 stars, reloads and two-session cloud merging. Keep save keys and cloud paths intact.

Run `npm test`, `npm run typecheck`, `npm run sim` after balance changes, and `npm run build`. Smoke-test the single HTML file below 16 MB through results. Follow [publishing rules](../AGENTS.md#publishing) for any approved release.

## After launch

21. **Companions and Armory** ([LLK-66](https://linear.app/last-light-keep/issue/LLK-66)). Evaluate biographies, tower comparisons, demonstrations and progression options.
22. **Chronicles and replayability** ([LLK-68](https://linear.app/last-light-keep/issue/LLK-68), [LLK-14](https://linear.app/last-light-keep/issue/LLK-14)). Explore collectible documents, scene replay, [achievements](ACHIEVEMENTS.md), challenges and personal bests.
23. **Living landscapes** ([LLK-69](https://linear.app/last-light-keep/issue/LLK-69), [LLK-13](https://linear.app/last-light-keep/issue/LLK-13)). Evaluate secrets, location audio, persistent scenery changes and richer transitions against player feedback and build size.

# Last Light Keep: agent guide

Shared instructions for Claude Code, Codex, and any other coding agent. `CLAUDE.md` only imports this file, so put every rule here.

## What this is

Last Light Keep (formerly Voxel Siege) is a painted 2D tower-defense game in the Kingdom Rush style, drawn on a canvas. It ships as **one self-contained HTML file** published as a claude.ai artifact, and players' progress is cloud-saved in that artifact's database.

## Commands

```bash
npm install
npm run dev      # http://localhost:5219 (Vite; the game at /, the Asset Workshop at /mockups/)
npm run build    # writes dist/index.html, a single file with all JS, CSS and art inlined
npm run preview  # serves the built dist/
npm test         # Vitest: engine rules and simulator checks
npm run typecheck
```

## Layout

See the [development roadmap](docs/ROADMAP.md) for recommended work order, dependencies and Linear tickets. [MVP.md](docs/MVP.md) defines release scope and exit criteria.

| Path | What it holds |
| --- | --- |
| `index.html` | All the UI markup: HUD, title, world map, briefing, almanac, patch notes and the skill tree. |
| `src/main.js` | The UI, split into sections marked `// ====` and `// ----` (the engine bridge, the overhead view, input, spells, campaign, cloud save, War Council, patch notes, almanac, HUD, loop). It reads the shared balance data and hands the engine’s battle state to `src/flat.js`, which draws it. |
| `src/utils.js` | Math, noise and colour helpers. |
| `src/engine/report.ts` | The battle report (`g.report`): what the hero, towers, soldiers and spells did, gold in and out, and castle damage. The end card's "View details" shows it. Tested in `test/report.test.ts`. |
| `src/save.ts` | The save's shape and `mergeSave()`, which merges the local and cloud copies. Tested in `test/save.test.ts`. |
| `src/patches.json` | In-game patch notes, newest first. The first entry is the version the title screen shows. |
| `src/style.css` | All the styles. |
| `src/art/` | Painted art as WebP files. `almanac/` holds tower forms (`arrow-1` … `drum-b`), enemies (`e_*`) and soldiers (`u_*`), which load automatically through `import.meta.glob`. See `docs/ART.md`. |
| `src/engine/` | The battle engine in TypeScript: every battle rule, pure and deterministic, with no DOM, clock or `Math.random` (use `rng.ts`). The game runs it through the engine bridge in `main.js`. |
| `src/content/` | Shared balance data for the engine and UI. Edit the corresponding content module directly. |
| `test/` | Vitest tests for the engine and simulator. |
| `tools/` | The simulator (`npm run sim`), which plays Watch battles on the engine and compares them with `test/baseline.json`. |
| `docs/` | The MVP plan (`MVP.md`), the Millbrook tutorial design (`TUTORIAL.md`), the campaign story (`CAMPAIGN-LORE.md`) and the art pipeline (`ART.md`, `art/`). |

## Rules

- **One dev server, on port 5219.** `vite.config.js` pins it with `strictPort`, so never pass `--port`. If 5219 is taken, a dev server for this repo is already running: reuse it rather than starting another. Port 5173 belongs to other projects on this machine.
- **Battle rules live in `src/engine/` only.** `main.js` draws the engine's records, plays its events and sends the player's actions as inputs (the engine bridge section). A gameplay change is an engine change with a test; change shared balance data in `src/content/`. Run `npm test` and `npm run typecheck` before committing, and `npm run sim` after a balance change.
- **The rebuild:** follow `docs/MVP.md`, which holds the scope and exit checklist, and tick its checklist in the same change. Desktop is the target. Phone and touch support are out of scope unless the user brings them back.
- **Linear tracks the work and bugs** (team LLK, project *Greenvale — 1.0 MVP* until 1.0).
  - **The Linear workspace is Last Light Keep** (linear.app/last-light-keep, team LLK). Before creating or changing a ticket, confirm the connected workspace is Last Light Keep, for example with the Linear tools' workspace lookup. If it's another workspace, such as PrepStep, stop and tell the user instead of writing there.
  - **A bug fixed in the same task** needs no ticket. The commit and the `CHANGELOG.md` entry record it.
  - **Create tickets only when the user explicitly asks or approves a proposal.** If a bug is left for later, or a feature or scope change merits a ticket, propose it to the user first unless they have already asked you to log it.
  - **When asked to log a bug:** check `list_issues` for a duplicate, put the issue in the milestone it blocks, add the Bug label and one Squad label (Battle & Balance, Art & Presentation, Platform & Release, Story & World, or Campaign & Onboarding), include the steps to reproduce and the battle or file involved, and tell the user its ID.
  - **Commits name their ticket,** for example `fix(millbrook): keep pads clickable (LLK-7)`. Move the ticket to Done when its work is committed.
  - **Milestone recap:** when a Linear milestone finishes, or a version bump or new battle lands, write a recap as a Linear document on the project, titled `Recap: <milestone> (<version>)`, and post a one-line project update linking it. Keep it under a page: **Outcome** (what is now true), **Shipped** (ticket IDs, commit, version), **Decisions** (each choice and why, one line each), **Known issues** (ticket IDs or "not ticketed"), **Evidence** (tests, build size, playtests) and **Next**. It records why, not what: the CHANGELOG and patch notes already cover the changes.

- **Never change the save keys** `voxelSiege.stars.v1` and `voxelSiege.save.v2`, or the cloud document path `data/users/<id>/save`. They predate the rename, and live players' progress depends on them. If the save shape changes, update `mergeSave()` so that old saves still merge.
- **Use `src/patches.json` for versioned releases.** Write one entry for the release batch and cover meaningful player-visible changes. Typos and small copy edits can ship under the current version without a patch note.
  - **Two audiences.** `hi` and `sec` are for players: what changes how a battle plays or looks, said once (a highlight isn't repeated as an item). Reasons, implementation details and fixes to unreleased work go in `dev`, which only the Dev notes tab shows, on localhost. `CHANGELOG.md` keeps the checks and known limits.
  - Patch format: `{v, title, blurb, hi: [[name, icon, text]], sec: [[section, items]], dev?: [[section, items]]}`.
  - Item format: `[name, icon, tag, summary, lines]`. `tag` is one of `new`, `buff`, `nerf` or `change`.
  - Line format: `[stat, old, new, kind]` or `[text, kind]`. `kind` is `b` (buff, green), `n` (nerf, red), `c` (change) or `new`.
  - Colours are from the player's side: a change that makes enemies stronger is a nerf.
  - Icons are keys in `PN_GLYPH`/`SKI`, or `tw:<tower>` / `en:<enemy>` for art.
- Keep the build a single file. Load nothing at runtime from new hosts: artifacts only allow scripts from a few CDNs and fonts from Google Fonts.
- The game keeps much of its state in shared top-level variables. Move a section into its own module only when it can stand alone, as `utils.js` does. Imported bindings are read-only, so a `let` that other sections reassign cannot be moved out as it stands.
- Test hooks on `window`: `__g()` returns the game state, `__step(n)` runs n ticks at 30 per second (with the tutor, so its holds apply), `__tutor()` returns the tutor's state (step, learned, hold, camera), `__probe(s)` simulates s seconds, `__towerStats(ids)` every attacking tower form's stats and costs with the given War Council picks, `__barrStats(ids)` every Barracks form's soldier stats, `__drumStats(ids)` every War Drum form's stats, `__G()` the engine's battle, `__eIn(input)` queues a player action for its next step, `__setGold(n)` sets the battle's gold, and `__enemyXY()`, `__heroXY()`, `__spotXY(i)` and `__towerXY(i)` give screen points to click. Use them to check a change in the browser without playing by hand.
- Testing mode: on the world map, tap the star counter 5 times. Every level, tower and spell opens (`save.dev`).

## Wrap up

- An explicit **“wrap up”** authorizes one focused Git commit for the current task. Otherwise, commit only when the user asks. Preserve unrelated work, including changes already staged.
- Use `type(scope): imperative summary` for commit subjects, for example `docs(workflow): document the wrap-up process`. Keep any commit body under 50 words and use it for context the diff alone cannot explain.
- Finish the task, run the relevant checks and `git diff --check`, and add a short dated entry to `CHANGELOG.md` (create it if needed). Record what changed, the checks run, and any known limitations. Stage and commit only the task's changes, then summarize the outcome and give the commit hash.
- Version bumps, Git pushes, and Claude artifact publishing each require a separate explicit request. A release or publish request also covers its commit (see Publishing). The user can combine requests in one message, such as **“wrap up and publish to the artifact.”**

## Publishing

Keep the version fixed during development, local builds, and previews. Bump the `v` shown in game once per batch, before the release build, when the user asks for a versioned release or explicitly requests a bump. Publishing small fixes can reuse the current version.

**Suggest a bump.** When a wrap-up finishes work that players would notice as a batch, end with one line that proposes the next version and a patch-note title. A batch is a finished Linear milestone, a new or repainted battle, or several player-visible changes since the last bump. Don't suggest one for internal work such as tests, the Asset Workshop, docs, or refactors. Never bump without the user's yes.

### Artifacts and versions

| Artifact | URL | Gets | Versions |
| --- | --- | --- | --- |
| Live | `https://claude.ai/artifact/APmUNmJzfP4saKjkqWW2kJ` | Greenvale 1.0 and later | 3.6 (the old 3D game) until 1.0 |
| Playtest | `https://claude.ai/artifact/VKpxXEFwzg5cfxBRNqneYB` | Rebuild batches before 1.0 | 0.2 for the Millbrook playtest, then 0.3–0.9 on the way to Greenvale |

- Publish rebuild batches to the playtest artifact. It has its own database, so testers never touch live saves. The user shares it from claude.ai; agents can't change who sees an artifact.
- Publish to the live URL only at Greenvale 1.0, after the release-candidate milestone checks legacy saves with `mergeSave()`. The 1.0 patch note must say it is a rebuild, because 3.6 → 1.0 looks like a downgrade.

### Steps

1. Commit first. A request to release or publish a version includes committing it: write the patch note, bump the version, add the `CHANGELOG.md` entry, run the checks, and commit, so the published build matches a commit. Never publish from uncommitted changes.
2. Run `npm run build` to generate `dist/index.html` from that commit.
3. Publish `dist/index.html` to the **same** URL as that artifact's last release (see the table above), so the link and its cloud saves keep working.
4. Both artifacts need the `db` and `user` capabilities. Declare them when creating the playtest artifact. They persist across redeploys, so leave the capabilities field out when republishing.

# Militon

A free daily trivia game about armoured vehicles, aircraft, ships and military equipment, in the style of
[Krillion](https://krillion.io/). Seven prompts, 25 seconds each. The rarer your answer, the
further you advance. In a mixed round a tiny country spreads across a contour map; in a category round a tank
drives, a jet climbs, a destroyer sails or a soldier walks through eight biomes, with a different action for each rarity.
Only the tank is seen through a thermal sight. It is an unofficial fan game, not connected to Krillion.

## Turn on GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch** → choose the branch and `/ (root)` → Save.
There is no build step: the site is plain HTML, CSS and JavaScript.

## Run it on a computer

    python3 -m http.server 8000     # then open http://localhost:8000

## Where the answers come from

- **Accepted answers** are articles in the English Wikipedia categories listed in `tools/prompts.mjs`.
- **Gaps and mistakes** in those categories are fixed by hand: `MORE` and `OMIT` in `tools/prompts.mjs`, and `tools/drop.txt`.
- **Other spellings and names** are Wikipedia's own redirects, plus short forms ("F-22", "Raptor").
- **Rarity** ranks each prompt's answers by Wikipedia page views in November 2026, redirects included:
  most-viewed 15% = 10 points, next 25% = 30, next 30% = 60, the rest = 85. The least-viewed answer = 100, plus up to two more within 10% of its views.
  Players' own answers are then mixed into that order (`js/rarity.js`): with 50 answers to a prompt they count for half, with 500 for about nine tenths.
  Today's daily advance ignores answers given today, so its points stay the same all day.
- **Misspellings** of an accepted answer get a "Did you mean" offer. Only misspellings that Wikipedia itself redirects count straight away.

Titles and short descriptions are from Wikipedia, under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Fonts are under the SIL Open Font License (`fonts/`).

## Files

| Path | What it is |
|---|---|
| `js/app.js` | Screens, rounds, scoring, saved results |
| `js/scene.js` | The canvas, shared drawing tools, the battlefield and the tank |
| `js/plane.js`, `js/ship.js`, `js/soldier.js`, `js/map.js` | The other scenes. Each lists at the top what happens at every score |
| `js/props.js` | Trees, cactuses, rocks and other things on the ground in the coloured scenes |
| `js/modes.js` | Units, zones and facts for each kind of round, with a source for every fact |
| `js/match.js` | Decides whether a typed answer counts. `JOKES` lists the "Too Clever" answers |
| `data/game.json` | Prompts, answers and the daily running order (generated) |
| `tools/` | Rebuilds `data/game.json` from Wikimedia dump files |

When you change a script or the data, raise the `?v=` number everywhere it appears, so browsers fetch the new files together.
The figure for land held by Russia in Ukraine in `js/modes.js` is from December 2026 and will need updating.

Run the checks with `npm test`.

## Scores of all players

The curve at the end of a round compares your score with everyone's. The scores are kept in a Firebase database. If it cannot be reached, the curve uses the rounds saved in your own browser. To connect a different database:

1. In the [Firebase console](https://console.firebase.google.com), create a project, then a **Realtime Database** (start in locked mode).
2. Open its **Rules** tab, replace everything with the contents of `firebase-rules.json`, and publish.
3. Copy the database address from the **Data** tab into `DATABASE` in `js/scores.js`.

Only counts are stored: how many rounds ended on each score (`scores`), and how often each answer was given, in total (`answers`) and per day (`days`). The rules let a count go up by one and nothing else, so counts cannot be deleted or replaced, but nothing stops someone from sending made-up ones. When `firebase-rules.json` changes, publish it again in the Rules tab.

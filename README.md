# Militon

A free daily trivia game about armoured vehicles, aircraft, ships and military equipment, in the style of
[Krillion](https://krillion.io/). Seven prompts, 25 seconds each. The rarer your answer, the further your tank
advances towards the enemy HQ. It is an unofficial fan game, not connected to Krillion.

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
- **Misspellings** of an accepted answer get a "Did you mean" offer. Only misspellings that Wikipedia itself redirects count straight away.

Titles and short descriptions are from Wikipedia, under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Fonts are under the SIL Open Font License (`fonts/`).

## Files

| Path | What it is |
|---|---|
| `js/app.js` | Screens, rounds, scoring, saved results |
| `js/scene.js` | The thermal battlefield. `play` and `step` run what the tank does at each score |
| `js/match.js` | Decides whether a typed answer counts |
| `data/game.json` | Prompts, answers and the daily running order (generated) |
| `tools/` | Rebuilds `data/game.json` from Wikimedia dump files |

Run the checks with `npm test`.

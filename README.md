# Golden Boot Blitz — make-lxq-best-soccer-game-20261207-1600

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Lxq516008/make-lxq-best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Lxq516008/make-lxq-best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Golden Boot Blitz** — 5-a-side arcade soccer: through-passes, stamina sprints
and 90-second shootouts. Azure Falcons vs Crimson Vipers, first to lead at
90:00 wins; level at the whistle goes to golden goal.

## Play it

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). No build step, no network: plain canvas and
synthesized WebAudio.

| Key | Action |
| --- | --- |
| WASD / Arrows | Move (the ringed player is yours; control follows the ball) |
| SHIFT | Sprint — drains stamina, tired legs lose a step |
| SPACE / Click | Pass to the best teammate in that direction |
| Hold X, release | Shoot — hold longer for a rising, harder strike |
| C | Tackle — lunge in and poke the ball loose |

## What is in the game

- A complete match: striped pitch with marked areas, two goals with nets,
  two 5-player teams in readable kits, a ball that reads at speed, a
  scoreboard and a clock — and a match that ends at 90:00, or golden goal.
- Depth: passing lanes and through-balls, pressing and tackling, charged
  shots that rise, and stamina that makes sprinting a decision.
- Feel: passes with trails, shots that lift off the grass, a goal
  celebration with confetti, a roaring crowd and a whistle, and goalkeepers
  who hold their line and dive at shots.
- Original clubs, art, sounds and names — no commercial game copied.

## Layout

- `game/index.html` + `game/src/` — the game, split one job per file:
  `config`, `rng`, `audio`, `input`, `teams`, `world`, `physics`, `ai`,
  `match`, `render`, `shots`, `main`.
- `screenshots/` — 4 real renders of the game's own code: title, live play,
  goal celebration, full time.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

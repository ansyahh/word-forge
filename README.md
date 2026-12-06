# Word Forge

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ansyahh/word-forge/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ansyahh/word-forge/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Word Forge is an original word game built for the
[make.fun "Build a Word Game People Want to Play" bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
Melt letters, forge words, raise the tower: spell words from a rack of nine
letter tiles, and every word you forge becomes a brick. Ten bricks finish
the tower — before the two-minute clock runs out.

## The twist

- **Molten tiles:** one tile in the rack always glows molten. A word that
  uses it scores double — so the best word is not always the longest word.
- **The tower is the score:** forged words stack up as labelled bricks on
  the right of the screen, so your whole round is visible at a glance.
- **Streaks pay:** every forged word in a row adds a bonus to the next.
- **The rack melts:** forged letters melt away and fresh ones drop in, so
  the board never goes stale — but a bad guess breaks your streak.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server, e.g. `node serve.ts` then http://localhost:8080). No network
needed; everything is drawn and generated in code.

- **Spell:** click tiles, or just type the letters. Click a tile or press
  Backspace to take letters back.
- **Forge:** press Enter or click FORGE. Words of 3+ letters from the
  game's own wordbook count; anything else is refused and breaks the streak.
- **Shuffle:** press R or click SHUFFLE to re-deal the unused tiles, free.
- **Win:** forge 10 words before the 2:00 clock runs out. **Lose:** the
  clock hits 0:00 with the tower unfinished.
- **Pause:** Esc. Your best score is kept in the browser.

## The game

- `game/index.html` — the page; `game/src/` holds the game, one file per job:
  `config.js` (tuning, palette, layout), `words.js` (the wordbook),
  `random.js` (seeded RNG), `forge.js` (the rules: rack, crucible, tower,
  scoring), `render.js` (canvas drawing), `input.js` (keyboard + mouse),
  `audio.js` (WebAudio blips), `shots.js` (the staged screenshot scenes),
  `main.js` (boot and the loop: title, play, paused, game over).
- `screenshots/` — three real renders of the game's own code: the title and
  how-to-play screen, a round in progress, and the finished tower.
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/`
  to `/output` and writes `/output/dossier.json` with the vendored library
  in `vendor/makefun-game.ts`.

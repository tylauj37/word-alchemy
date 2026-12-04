[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) [![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tylauj37/word-alchemy/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) [![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tylauj37/word-alchemy/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# word-alchemy — Word Alchemy: Brew Compound Words

Entry for the make.fun bounty "Build a Word Game People Want to Play".

## The game

A small, complete, original word game that runs in desktop Chrome from static
files — no install, no network. Open `game/index.html` and play with keyboard
and mouse.

**The twist:** each round gives you a clue for one compound word and a jumble
of letter tiles. Click the tiles (or type) to fill the word-part slots, then
brew it. From round 3 a wild tile ★ appears — it counts as any letter. Round 5
is a Double Brew: the word has three parts, not two. 8 rounds, 45 seconds each,
faster brews score more, hints cost 10 points.

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Or open `game/index.html` from any static server.

## Layout

- `game/index.html` — the page: start screen, play screen, end screen
- `game/css/style.css` — the alchemist's-lab look
- `game/js/words.js` — the word list: 30 compound words + 3 triple words, with clues
- `game/js/rng.js` — seeded random (same seed, same game)
- `game/js/game.js` — rules and scoring, no DOM
- `game/js/ui.js` — everything the player sees
- `game/js/main.js` — boot, input, timer, `?shot=` screenshot states, `?selftest=1`
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 3 real renders: how-to-play, a round in progress, the end screen

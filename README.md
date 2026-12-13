# Senja di Dermaga — Dawnlight Angler

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/museshiro/best-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/museshiro/best-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Entry for the make.fun bounty: [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete, hand-drawn canvas fishing game set on a mountain lake at dawn.
Cast from a wooden dock, watch fish cruise beneath the glassy surface, strike
the instant the bobber plunges, then fight the fish home by keeping line
tension inside the green zone while it surges and dives.

## How to play

Open `game/index.html` in a desktop browser (works from `file://`, no network,
no dependencies), or serve the folder:

```sh
npx serve game        # or: python3 -m http.server -d game
```

- **Aim & cast** — move the mouse to aim, hold **mouse / Space** to charge the
  power meter, release to cast. Power decides how far the bobber lands;
  deeper water holds bigger, rarer fish.
- **Wait for the bite** — fish circle the bobber and nibble. When the big
  **!** appears and the bobber plunges, click / press Space instantly to hook.
  Too early or too late and the fish is gone.
- **Reel it in** — hold to reel, release to give line. Keep the tension needle
  in the green zone: red means the line is about to snap, slack means the hook
  is about to slip. The fish fights harder the rarer it is.
- **Fill the day** — each day lasts from dawn to dusk (a 3-minute timer).
  Every catch earns coins and score, builds your streak combo, and lands in
  the logbook. Spend coins in the shop on a stronger rod, better bait, and
  tougher line, then beat the day's target score before the sun sets.

Keys: **Space / mouse** cast, strike, reel · **L** logbook & shop ·
**P** pause · **H** help · **M** mute · **Enter** confirm.

## What's inside

- 10 original species across five rarities — from the humble Puddle Minnow to
  the legendary Moonwhisker Koi — each with its own colours, size, weight
  range, coin value, and fight strength.
- Animated dawn lake: gradient sky, rising sun with reflection, layered
  mountains and pine silhouettes, rippling water, drifting mist, birds,
  fireflies, and fish visibly swimming under the surface.
- Full day loop: dawn-to-dusk timer, target score, streak combos, logbook
  with the day's total value, a three-track upgrade shop, pause/help overlays,
  start and day-end screens.
- Procedural WebAudio sound (cast whoosh, splash, bite plip, reel clicks,
  catch jingle) with a mute toggle — no audio files.
- Deterministic screenshot states via `?shot=cast|hooked|catch|log&seed=7`.

## Layout

- `game/index.html` + `game/style.css` + `game/src/*.js` — the game itself
  (plain canvas 2D, no build step, no external requests).
- `main.ts` — Node 22 entry that prints the entry dossier.
- `vendor/makefun-game.ts` — make.fun game harness (unmodified).
- `screenshots/` + `shots.json` — rendered shots of the real game.

## License

MIT — see [LICENSE](LICENSE).

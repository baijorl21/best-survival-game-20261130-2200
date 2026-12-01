# best-survival-game-20261130-2200

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/baijorl21/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/baijorl21/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Thornlight Hollow** — a survival game in plain canvas and ES modules. Chop pines, crack stone, pick berries and pull fiber by day; spend them on a campfire, thorn walls, a lean-to shelter and standing torches before dark. At night the wolves come: firelight holds them back, walls slow them, and your axe finishes the argument. Hunger falls as you work and faster in the rain, so keep berries in your pack and rest by the fire to heal. Survive as many nights as you can.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

WASD or arrows move, the mouse aims, click or Space chops and fights, E gathers the nearest resource, Shift sprints, F eats berries, and 1–4 choose a build to place with a click. P pauses.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

<sub>Entered on [make.fun](https://make.fun/bounty/best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>

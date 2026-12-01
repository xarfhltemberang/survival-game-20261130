[![Make.fun — best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/xarfhltemberang/survival-game-20261130/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/xarfhltemberang/survival-game-20261130/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

# Emberfall — Survive the Ashen Vale

A complete, original survival game for the [best-survival-game-20261130-2200](https://make.fun/c/best-survival-game-20261130-2200) bounty on make.fun. It runs offline in a desktop browser from its own files — no network requests, no build step.

## Play it

Serve `game/` with any static server and open `game/index.html`, or run `node serve.ts` if present. You wake in a procedurally grown vale at first light.

- **Gather** — chop trees for wood, crack rocks for stone, pick berry bushes for food (E or mouse, beside a resource; everything regrows).
- **Craft & build** — `1` Campfire (5 wood + 3 stone), `2` Torch, `3` Spear, `4` Lean-to. Each spends one resource to answer one danger.
- **Survive the night** — hunger always falls, cold bites after dark, and grey wolves hunt at night. Firelight and a torch keep them at bay; a lean-to mends you; berries are the only food.
- **Controls** — WASD/arrows move, E or click gathers, Space or click attacks, F eats a berry, 1–4 builds, P pauses, R restarts after the vale claims you.

## The loop

Daylight is for gathering; dusk is a warning; night is the test. Wolves grow bolder each day you survive, the pack growing with the day count. Rain and fog roll in and make the cold worse. How many days can you last?

## How it is built

Plain HTML5 canvas, no engine, no assets — every tree, wolf, flame and sound is procedural code under `game/src/`, one file per job: `config.js` (tuning), `world.js` (terrain, clock, weather), `player.js` (movement, gathering, fighting, hunger/cold), `enemies.js` (wolf AI), `crafting.js` (recipes), `render.js` (world, light and HUD), `input.js`, `audio.js` (WebAudio synth), `shots.js` (staged screenshot scenes), `main.js` (loop and wiring).

Screenshots in `screenshots/` are real renders of the game's own code, staged through its own rules (`?shot=day|night|build|danger`).

[![Competition](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/donghua9711-oss/turkey-run-game-01-repo/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/donghua9711-oss/turkey-run-game-01-repo/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Gobble Dash — The Pardon Run

An original turkey escape game for the make.fun *Make the best turkey escape
game* bounty. Bram the turkey is not becoming Thanksgiving dinner: he has to
run **1,000 metres** across the farmyard, the pumpkin patch and the kitchen
itself to reach the Governor's Pardon Podium — with the farmer right behind
him the whole way.

## How to play

- **Space / W / ↑** — jump. Press again in mid-air to **flap** (costs feathers).
- **↓ / S** — duck under thrown knives and low lines, slide, **hide in hay
  bales** so the farmer loses sight of you — and in mid-air, **dive** back
  to the ground.
- **Enter** — start / run again. **P** — pause. **M** — mute. Touch buttons
  appear on touch screens; a mouse click also jumps.

Dodge fences (singles, doubles and a tall stack only the flap clears),
rolling pumpkins, mud, low lines, knife stands and roaring ovens. In the
kitchen the farmer throws **two knives at a time**, lunges again sooner,
and **hurls cleavers** that arc over and stick in the floor ahead of you —
a pulsing shadow warns where one will land. He is no ghost, either: fences,
bales and islands block him too, so he hops them and ducks the low branch,
same as you. Grab corn to refill your feathers and score; a rare cranberry
mends a heart. The farmer is a real pursuer, not scenery: he reads the run
at 8 Hz, telegraphs a lunge with a "!" before he dashes, gets winded when
he misses, and searches when you hide. Three hearts, one podium, no
second chances.

## Structure

Pure vanilla JavaScript on a canvas — no engine, no assets, no network.
The game's own source is split into single-job modules under `game/src/`:

- `config.js` — every tuning number in one place
- `state.js` — the run state and the screen state machine
- `physics.js` — the turkey's platformer feel core (coyote time, jump
  buffer, variable jump height, apex hang, the flap)
- `farmer.js` — the farmer's perception → decision → steering FSM
- `world.js` — the three stages as data, the pattern spawner, collisions
- `render.js` — all canvas drawing: scenery, characters, HUD, screens
- `audio.js` — WebAudio-synthesized sound effects (no audio files)
- `input.js` — keyboard, mouse and touch folded into one command object
- `shots.js` — deterministic scene staging for the screenshots
- `main.js` — the shell: fixed-timestep loop and event wiring

`main.ts` at the root is the hand-in program: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
kit's `vendor/makefun-game.ts`. Serve the game locally with `node serve.ts`.

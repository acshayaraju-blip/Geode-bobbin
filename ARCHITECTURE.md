# Architecture — G1728: Geode Bobbin

## State Machine
The game manages five states inside `game.js`:
- `menu` — Title, Level Selection, and Instructions screens.
- `playing` — Active simulation, input handling, and canvas rendering.
- `paused` — Halts simulation updates while preserving level state.
- `win` — Triggered when all target seam patterns are completed.
- `lose` — Triggered when move budget or spool capacity reaches zero.

## Game Loop
Uses `requestAnimationFrame` with clamped delta time (`dt <= 0.05s`) for smooth animations, ambient particle drift, wind oscillation, moving crystal shards, and spark decay.

## Collision Detection
Thread-to-shard collisions use point-to-segment distance math (`segmentPointDistance`) between consecutive wound bobbins and each moving crystal shard's radius.

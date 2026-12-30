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

## Render Pipeline
Each frame renders in order:
1. Geode background gradient, cave crystal formations, and ambient quartz dust.
2. Target seam pattern guides and mini-legend.
3. Animated wind current indicator (when active).
4. Glowing quadratic tensioned thread lines.
5. Quartz-facet hexagonal bobbins with selection halos.
6. Moving resonant crystal shards and spark particles.

## Pattern Matching & Move Refunds
After each bobbin wind, `windBobbin` checks the active `thread` sequence against every incomplete pattern (both forward and reversed). An exact match marks the pattern completed, highlights it in emerald, clears the active thread, and refunds the pattern's move bonus.



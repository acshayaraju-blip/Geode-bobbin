# Game Design Notes — G1728: Geode Bobbin

## Core Loop
1. Observe the target seam patterns shown on the geode hollow canvas.
2. Select and wind thread across the faceted quartz bobbins in sequence.
3. Rotate bobbin crystal facets as needed for alignment and style.
4. Match exact seam patterns to trigger move refunds and highlight completed veins.
5. Clear all patterns before the move budget or spool capacity hits zero.

## Level Balancing
- **Level 1 (Quartz Nursery):** 5 two-node bobbins, 2 target seam patterns, 14 moves, 1150 spool capacity, calm air, no active crystal shards.
- **Level 2 (Resonant Rift):** 7 three-node bobbins, 3 target seam patterns, 14 moves, 1200 spool capacity, East Drift wind current, and 2 moving resonant crystal shards.

## Controls & Accessibility
- Supports mouse, touch/pointer, and full keyboard navigation (`Arrow Keys` / `WASD`, `Space` / `Enter`, `R` / `Q` / `E`, `P`, `Z`).
- On-screen toolbar mirrors every keyboard action for mobile and tablet players.
- Sound effects can be toggled on/off anytime during gameplay.

## Audio System
- Uses the Web Audio API to synthesize crystalline chimes, rotation clicks, pattern match arpeggios, collision feedback, and victory/defeat cues with zero external audio files.

## Future Ideas
- Level 3 (*Amethyst Core*) with rotating crystal mirrors and dual wind zones.
- High-score / best-moves tracker stored in `localStorage`.
- Optional colorblind-friendly bobbin facet shapes and seam markers.




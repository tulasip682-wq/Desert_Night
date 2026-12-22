# DESERT NIGHT — Project Architecture & Baseline Review

## Current Codebase Summary
- `index.html`: Single-page screen layout (`screen-menu`, `screen-levels`, `screen-howto`, `screen-level-intro`, `screen-game`) and overlays (`overlay-pause`, `overlay-win`, `overlay-lose`, `overlay-victory`, `modal-reset`).
- `style.css`: Responsive arcade theme using midnight blue, dark purple, desert orange, golden yellow, sandy beige, and bright cyan.
- `js/storage.js`: `localStorage` persistence (`desert_night_save_v1`) for unlocked levels, completed levels, best scores, best times, and sound mute state.
- `js/audio.js`: Web Audio API synthesizer for movement steps, star activation, oasis refill, switches, warnings, hits, win, and lose sounds.
- `js/levels.js`: World dimensions (`960x580`, `horizonY: 95`), level configurations, `getNextValidObjective()`, and 3-tier `generateHint()`.
- `js/game.js`: HTML5 Canvas 2D engine (`DesertGame`) handling delta-time loop, keyboard/pointer/touch input, sliding collision, hazards, switches, and `renderLevelPreview()`.
- `js/ui.js`: Screen routing, animated main menu background, level cards, mandatory per-level intro cards, HUD updates, and overlays.

## Planned Expansion
1. Extract shared geometry/formatting utilities into a clean helper module.
2. Refine rendering, controls, star navigation, hazards, water resources, and switch interactions.
3. Preserve Levels 1–3 (`FIRST JOURNEY`, `THE HIDDEN PATH`, `SHADOWS OF THE DUNES`).
4. Implement **Level 4 – The Sandstorm Passage** with dynamic moving sandstorms and shifting sand dunes.
5. Implement **Level 5 – The Final Oasis** with multi-route strategy, combined mechanics, and final survival challenge.

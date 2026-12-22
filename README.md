# DESERT NIGHT

A 2D browser-based survival arcade game built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **HTML5 Canvas**.

> *"Follow the stars. Survive the night."*

## Features

- **Star-Based Navigation**: Read the night sky constellation and follow glowing cyan star checkpoints in sequence while avoiding deceptive red-orange mirage stars.
- **Survival Resource System (Water)**: Walking, quicksand pits, sandstorms, wind gusts, and wrong routes consume Water. Visit blue Oasis springs to replenish Water before it reaches 0%.
- **Nocturnal Hazards**: Dodge patrolling Desert Scorpions, venomous Sidewinder Snakes, Shadow Stalkers, Quicksand Pits, and telegraphed Sand Gusts.
- **Dynamic Sandstorms & Shifting Dunes (Levels 4–5)**: Moving sandstorms sweep across the desert and reduce distant visibility around your lantern, while shifting sand dunes periodically rise to block corridors after clear amber warning pulses.
- **Environmental Switches**: Activate Ancient Stone Switches and Celestial Altars (`E` or `Space`) to open locked Sand Gates and reveal hidden stars.
- **Five Progressive Levels**:
  1. **Level 1 – First Journey** (*Easy*, Open Desert): Guided constellation route, stationary rocks, and basic hazards.
  2. **Level 2 – The Hidden Path** (*Medium*, Rocky Desert Passage): Locked Sand Gate, stone switch, and canyon predators.
  3. **Level 3 – Shadows of the Dunes** (*Medium-Hard*, Moving Sand Dunes): Obscured stars, quicksand pits, and periodic sand gusts.
  4. **Level 4 – The Sandstorm Passage** (*Hard*, Sandstorm Passage): Moving low-visibility sandstorm fronts, dynamic shifting sand dunes, obscured stars, and desert predators.
  5. **Level 5 – The Final Oasis** (*Extreme*, Deep Desert Oasis): Multiple route choices (risky shifting-dune shortcut vs. safer longer oasis arc), hidden stars, dual environmental switches, sandstorm/gusts, Shadow Eclipses, 170s countdown limit, and The Final Oasis victory challenge.
- **Level-Specific How to Play Cards**: Every level displays its own instruction card with objective, controls, hazards, survival instructions, and map preview before gameplay begins.
- **Three Hint Lifelines per Attempt**:
  1. **Small Clue** — Subtle clue about the current challenge.
  2. **Direction** — Stronger route guidance and brief target highlight.
  3. **Solution** — Reveals the exact valid next action with a directional arrow.
- **Sequential Unlocking & Persistence**: Progress, best scores, best completion times, and sound settings persist in `localStorage`.

## Controls

- **Move**: `W A S D` or `Arrow Keys` (or click/drag on the desert map / touch D-pad)
- **Interact with Switches**: `E` or `Space` (or click/tap the Interact button)
- **Pause / Resume**: `P` or `Escape`

## Project Structure

```text
DESERT_NIGHT/
├── index.html
├── style.css
├── README.md
├── PROJECT_NOTES.md
└── js/
    ├── utils.js
    ├── storage.js
    ├── audio.js
    ├── levels.js
    ├── game.js
    └── ui.js
```

## Running Locally

Open `index.html` directly in any modern desktop or mobile web browser, or serve the folder with any static HTTP server.

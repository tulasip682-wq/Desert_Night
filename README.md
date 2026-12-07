# DESERT NIGHT

A 2D browser-based survival arcade game built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **HTML5 Canvas**.

> *"Follow the stars. Survive the night."*

## Features

- **Star-Based Navigation**: Read the night sky constellation and follow glowing cyan star checkpoints in sequence while avoiding deceptive red-orange false stars.
- **Survival Resource System (Water)**: Walking, quicksand pits, wind gusts, and wrong routes consume Water. Visit blue Oasis springs to replenish Water before it reaches 0%.
- **Nocturnal Hazards**: Dodge patrolling Desert Scorpions, venomous Sidewinder Snakes, Shadow Stalkers, Quicksand Pits, and telegraphed Sand Gusts.
- **Environmental Switches**: Activate Ancient Stone Switches and Star Alignment Pedestals (`E` or `Space`) to open locked Sand Gates and reveal hidden stars.
- **Five Progressive Levels**:
  1. **Level 1 – First Journey** (*Easy*, Open Desert)
  2. **Level 2 – The Hidden Path** (*Medium*, Rocky Desert Passage)
  3. **Level 3 – Shadows of the Dunes** (*Medium-Hard*, Moving Sand Dunes)
  4. **Level 4 – The Lost Constellation** (*Hard*, Ancient Desert Ruins)
  5. **Level 5 – The Final Night** (*Extreme*, Deep Desert Sanctuary)
- **Mandatory Level Intro Card**: Displays mission, challenges, controls, resource details, and a map preview before every level attempt.
- **Three Hint Lifelines per Attempt**: Star Clue, Route Guidance, and Reveal the Next Move (`YOUR NEXT MOVE!`).
- **Sequential Unlocking & Persistence**: Progress, best scores, best times, and audio preferences are saved in `localStorage`.
- **Web Audio Sound Effects**: Retro-arcade synthesized sound effects with a mute/unmute toggle.

## Controls

- **Move**: `W A S D` or `Arrow Keys` (or click/tap on the desert map / touch D-pad)
- **Interact with Switches**: `E` or `Space` (or on-screen Interact button)
- **Pause / Resume**: `P` or `Escape`

## Project Structure

```text
DESERT_NIGHT/
├── index.html
├── style.css
├── README.md
└── js/
    ├── storage.js
    ├── audio.js
    ├── levels.js
    ├── game.js
    └── ui.js
```

## Running Locally

Open `index.html` directly in any modern desktop or mobile web browser, or serve the folder with any static HTTP server.

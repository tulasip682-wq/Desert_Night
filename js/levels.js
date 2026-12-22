/**
 * levels.js — Five Distinct Playable Levels & Level-Specific Instructions / Hints
 * Logical Canvas World: 960 x 580 (y: 0..95 Night Sky, y: 95..580 Playable Desert)
 */
(function (global) {
  "use strict";

  const DN = global.DesertNight || {};
  const WORLD = DN.WORLD || { width: 960, height: 580, horizonY: 95 };

  const LEVELS = [
    {
      id: 1,
      name: "FIRST JOURNEY",
      difficulty: "Easy",
      difficultyClass: "badge-easy",
      environment: "Open Desert",
      skyTint: ["#070e24", "#181438"],
      sandTint: ["#3d2c20", "#271b16"],
      previewColor: "#00e5ff",
      guidedRoute: true,
      timeLimit: null,
      eclipseCycle: false,
      startWater: 100,
      waterDrainMove: 2.0,
      waterDrainIdle: 0.12,
      playerStart: { x: 90, y: 475 },
      destination: { x: 875, y: 195, r: 28, label: "Desert Camp" },
      stars: [
        { id: 1, x: 255, y: 390, label: "Alnitak Star" },
        { id: 2, x: 495, y: 215, label: "Polaris Star" },
        { id: 3, x: 720, y: 380, label: "Vega Star" }
      ],
      falseStars: [
        { x: 410, y: 480, label: "Mirage Star" }
      ],
      oases: [
        { x: 515, y: 315, amount: 35, label: "Desert Spring" }
      ],
      obstacles: [
        { x: 315, y: 260, w: 72, h: 58 },
        { x: 575, y: 355, w: 78, h: 62 }
      ],
      gates: [],
      switches: [],
      quicksands: [],
      sandGusts: [],
      sandstorms: [],
      shiftingDunes: [],
      hazards: [
        { type: "scorpion", x1: 590, y1: 235, x2: 755, y2: 235, speed: 65 }
      ],
      intro: {
        description: "A calm moonlit expanse where you learn to read the desert sky and follow glowing starlight.",
        mission: "Follow the glowing cyan star sequence in order (1 to 3) and reach the Desert Camp safely.",
        challenges: [
          "Avoid the patrolling Desert Scorpion along the eastern ridge (-34 HP).",
          "Do not step on the dim red-orange Mirage Star in the south (-18% Water).",
          "Navigate smoothly around stationary rock formations."
        ],
        controls: [
          "Move with WASD, Arrow Keys, or click/drag on the desert.",
          "Follow the pulsing cyan star marker and dotted sky guide.",
          "Visit the blue Desert Spring Oasis if you need extra Water."
        ],
        resourceInfo: "Generous Water supply (100%). Walking consumes minimal Water (2.0%/s); the Desert Spring restores +35%."
      },
      hints: {
        clue1: "Follow the bright cyan constellation arc from the southwest toward the northern ridge.",
        falseWarning: "Avoid the dim red-orange mirage star in the southern sand!"
      }
    },

    {
      id: 2,
      name: "THE HIDDEN PATH",
      difficulty: "Medium",
      difficultyClass: "badge-medium",
      environment: "Rocky Desert Passage",
      skyTint: ["#09112b", "#221640"],
      sandTint: ["#422d22", "#261915"],
      previewColor: "#f6c945",
      guidedRoute: false,
      timeLimit: null,
      eclipseCycle: false,
      startWater: 100,
      waterDrainMove: 3.3,
      waterDrainIdle: 0.25,
      playerStart: { x: 85, y: 485 },
      destination: { x: 880, y: 175, r: 28, label: "Hidden Oasis" },
      stars: [
        { id: 1, x: 235, y: 315, label: "Canyon Star" },
        { id: 2, x: 245, y: 165, label: "North Beacon" },
        { id: 3, x: 640, y: 205, label: "Gate Star" },
        { id: 4, x: 785, y: 445, label: "South Pass Star" }
      ],
      falseStars: [
        { x: 375, y: 485, label: "False Star" }
      ],
      oases: [
        { x: 580, y: 465, amount: 38, label: "Canyon Well" }
      ],
      obstacles: [
        { x: 155, y: 375, w: 185, h: 38 },
        { x: 455, y: 100, w: 40, h: 165 },
        { x: 455, y: 375, w: 40, h: 205 },
        { x: 625, y: 290, w: 160, h: 42 }
      ],
      gates: [
        { id: "gate1", x: 455, y: 265, w: 40, h: 110, label: "Ancient Sand Gate" }
      ],
      switches: [
        { id: "switch1", x: 365, y: 160, opensGate: "gate1", label: "Stone Canyon Switch" }
      ],
      quicksands: [],
      sandGusts: [],
      sandstorms: [],
      shiftingDunes: [],
      hazards: [
        { type: "scorpion", x1: 115, y1: 235, x2: 385, y2: 235, speed: 85 },
        { type: "snake", x1: 550, y1: 370, x2: 865, y2: 370, speed: 112 },
        { type: "scorpion", x1: 720, y1: 145, x2: 720, y2: 255, speed: 78 }
      ],
      intro: {
        description: "A towering rock wall splits the canyon. Only an ancient stone mechanism can open the Sand Gate.",
        mission: "Activate the Stone Canyon Switch, follow all 4 navigation stars in sequence, and reach the Hidden Oasis.",
        challenges: [
          "Locked Ancient Sand Gate blocking the eastern passage.",
          "Strict Water consumption (3.3%/s moving) — avoid unnecessary detours.",
          "Patrolling Scorpions (-34 HP) and a venomous Sidewinder Snake (-34 HP & -10% Water)."
        ],
        controls: [
          "WASD / Arrow Keys (or click/drag) to move.",
          "Press E or Space near the Stone Canyon Switch to open the gate.",
          "Avoid nocturnal predators and the southern false star."
        ],
        resourceInfo: "Moderate Water drain. Visit the Canyon Well (+38% Water) east of the gate if your Water drops low."
      },
      hints: {
        clue1: "Climb north in the western canyon first to find the mechanism that unlocks the eastern wall.",
        falseWarning: "The red-orange star in the southwest corner is a trap!"
      }
    },

    {
      id: 3,
      name: "SHADOWS OF THE DUNES",
      difficulty: "Medium-Hard",
      difficultyClass: "badge-medhard",
      environment: "Moving Sand Dunes",
      skyTint: ["#060d24", "#271742"],
      sandTint: ["#4c3221", "#2c1b15"],
      previewColor: "#fb923c",
      guidedRoute: false,
      timeLimit: null,
      eclipseCycle: false,
      startWater: 100,
      waterDrainMove: 4.0,
      waterDrainIdle: 0.35,
      playerStart: { x: 75, y: 310 },
      destination: { x: 885, y: 165, r: 28, label: "Dune Outpost" },
      stars: [
        { id: 1, x: 245, y: 185, label: "Dune Crest" },
        { id: 2, x: 470, y: 475, label: "Southern Arc", obscured: true },
        { id: 3, x: 685, y: 195, label: "Mirage North", obscured: true },
        { id: 4, x: 825, y: 375, label: "Horizon Star" }
      ],
      falseStars: [
        { x: 475, y: 170, label: "Dune Mirage" },
        { x: 690, y: 475, label: "False Oasis Star" }
      ],
      oases: [
        { x: 345, y: 500, amount: 40, label: "South Spring" },
        { x: 610, y: 485, amount: 35, label: "East Spring" }
      ],
      obstacles: [
        { x: 345, y: 250, w: 62, h: 125 },
        { x: 560, y: 260, w: 62, h: 118 }
      ],
      gates: [],
      switches: [],
      quicksands: [
        { x: 480, y: 300, r: 46 },
        { x: 245, y: 445, r: 42 },
        { x: 715, y: 330, r: 40 }
      ],
      sandGusts: [
        { x: 410, y: 112, w: 145, h: 132, dirX: -1, dirY: 0, period: 7.0, activeDur: 2.2, warnDur: 1.5, phase: 1.0 }
      ],
      sandstorms: [],
      shiftingDunes: [],
      hazards: [
        { type: "snake", x1: 145, y1: 140, x2: 330, y2: 240, speed: 115 },
        { type: "scorpion", x1: 315, y1: 420, x2: 595, y2: 420, speed: 96 },
        { type: "snake", x1: 655, y1: 250, x2: 865, y2: 250, speed: 125 }
      ],
      intro: {
        description: "Restless dunes swallow the unwary. Some stars fade into the haze until you draw near.",
        mission: "Identify the obscured stars by matching the night sky constellation and reach the Dune Outpost.",
        challenges: [
          "Quicksand pits slow movement by 52% and drain Water 2.8x faster.",
          "Sudden Sand Gusts blow westward after a 1.5s amber warning.",
          "Obscured stars remain dim until you approach within 200px."
        ],
        controls: [
          "Move with WASD / Arrow Keys or touch/drag.",
          "Read the night sky constellation at the top to locate hazy obscured stars.",
          "Time your crossing between Sand Gusts and avoid false mirage stars."
        ],
        resourceInfo: "Faster Water consumption (4.0%/s moving). Use the two southern springs (+40% and +35%) wisely."
      },
      hints: {
        clue1: "Look at the sky constellation: after the northern Dune Crest, the path dips deep south before rising northeast.",
        falseWarning: "Steer clear of the false stars near the north gust and far southeast!"
      }
    },

    {
      id: 4,
      name: "THE SANDSTORM PASSAGE",
      difficulty: "Hard",
      difficultyClass: "badge-hard",
      environment: "Sandstorm Passage",
      skyTint: ["#090c1e", "#362038"],
      sandTint: ["#4d3221", "#241612"],
      previewColor: "#f87171",
      guidedRoute: false,
      timeLimit: null,
      eclipseCycle: false,
      startWater: 100,
      waterDrainMove: 4.3,
      waterDrainIdle: 0.38,
      playerStart: { x: 80, y: 490 },
      destination: { x: 880, y: 165, r: 28, label: "Shelter Canyon" },
      stars: [
        { id: 1, x: 195, y: 315, label: "Gale Star" },
        { id: 2, x: 355, y: 170, label: "Ridge Beacon" },
        { id: 3, x: 525, y: 465, label: "Dune Eye", obscured: true },
        { id: 4, x: 705, y: 205, label: "Storm Crest", obscured: true },
        { id: 5, x: 785, y: 445, label: "Passage Star" }
      ],
      falseStars: [
        { x: 165, y: 495, label: "Storm Mirage" },
        { x: 530, y: 160, label: "False Beacon" }
      ],
      oases: [
        { x: 370, y: 495, amount: 40, label: "Dune Spring" },
        { x: 695, y: 315, amount: 35, label: "Canyon Basin" }
      ],
      obstacles: [
        { x: 270, y: 235, w: 38, h: 175 },
        { x: 445, y: 105, w: 38, h: 145 },
        { x: 615, y: 245, w: 38, h: 165 },
        { x: 790, y: 245, w: 38, h: 145 }
      ],
      gates: [],
      switches: [],
      quicksands: [
        { x: 355, y: 340, r: 42 },
        { x: 540, y: 310, r: 40 }
      ],
      sandGusts: [],
      sandstorms: [
        { width: 320, period: 16.0, warnDur: 2.8, activeDur: 8.5, phase: 2.0, dir: 1, waterDrainExtra: 2.2 }
      ],
      shiftingDunes: [
        { x: 445, y: 250, w: 38, h: 135, period: 10.0, activeDur: 4.5, warnDur: 2.5, phase: 0.0, label: "Central Dune" },
        { x: 615, y: 410, w: 38, h: 150, period: 11.0, activeDur: 4.5, warnDur: 2.5, phase: 5.5, label: "South Dune" },
        { x: 790, y: 105, w: 38, h: 140, period: 12.0, activeDur: 4.5, warnDur: 2.5, phase: 2.0, label: "Canyon Dune" }
      ],
      hazards: [
        { type: "scorpion", x1: 110, y1: 235, x2: 250, y2: 235, speed: 95 },
        { type: "snake", x1: 325, y1: 425, x2: 590, y2: 425, speed: 120 },
        { type: "scorpion", x1: 520, y1: 170, x2: 755, y2: 170, speed: 102 },
        { type: "snake", x1: 685, y1: 365, x2: 775, y2: 520, speed: 115 }
      ],
      intro: {
        description: "A volatile desert corridor swept by blinding moving sandstorms and restless shifting dunes.",
        mission: "Follow all 5 stars through the Sandstorm Passage and reach Shelter Canyon safely.",
        challenges: [
          "Moving Sandstorm fronts periodically sweep the desert and reduce visibility.",
          "Shifting Sand Dunes rise to block passages after a clear warning pulse.",
          "Obscured stars fade into the swirling dust until you approach."
        ],
        controls: [
          "Move with WASD, Arrow Keys, or click/drag.",
          "Read the sky constellation before the storm reduces your visibility.",
          "Wait for warning pulses when shifting dunes block a corridor."
        ],
        resourceInfo: "High Water drain (4.3%/s moving). Two Oasis springs (+40% and +35%) support your crossing."
      },
      hints: {
        clue1: "Climb north past the first rock ridge, then track the constellation south before heading east.",
        falseWarning: "Watch out for deceptive red mirage stars hidden in the storm haze!"
      }
    },

    {
      id: 5,
      name: "THE FINAL OASIS",
      difficulty: "Extreme",
      difficultyClass: "badge-extreme",
      environment: "Deep Desert Oasis",
      skyTint: ["#040717", "#230e3b"],
      sandTint: ["#342322", "#1a1116"],
      previewColor: "#e879f9",
      guidedRoute: false,
      timeLimit: 170,
      eclipseCycle: true,
      startWater: 90,
      waterDrainMove: 4.8,
      waterDrainIdle: 0.42,
      playerStart: { x: 75, y: 495 },
      destination: { x: 885, y: 490, r: 30, label: "The Final Oasis", isFinalOasis: true },
      stars: [
        { id: 1, x: 180, y: 335, label: "Nightfall Star" },
        { id: 2, x: 215, y: 155, label: "Oracle Star" },
        { id: 3, x: 430, y: 195, label: "Deep Dune Star", obscured: true },
        { id: 4, x: 455, y: 465, label: "Hidden Star I", hiddenUntilSwitch: "switch1" },
        { id: 5, x: 690, y: 375, label: "Hidden Star II", hiddenUntilSwitch: "switch1" },
        { id: 6, x: 715, y: 160, label: "Oasis Star" }
      ],
      falseStars: [
        { x: 155, y: 495, label: "False Star" },
        { x: 430, y: 340, label: "Mirage Vortex" },
        { x: 725, y: 500, label: "Trap Star" }
      ],
      oases: [
        { x: 345, y: 495, amount: 38, label: "Deep Well" },
        { x: 625, y: 505, amount: 38, label: "Sanctum Spring" }
      ],
      obstacles: [
        { x: 265, y: 225, w: 38, h: 195 },
        { x: 525, y: 105, w: 38, h: 175 },
        { x: 525, y: 365, w: 38, h: 135 },
        { x: 785, y: 105, w: 38, h: 245 },
        { x: 785, y: 515, w: 38, h: 65 }
      ],
      gates: [
        { id: "gate1", x: 785, y: 350, w: 38, h: 165, label: "Oasis Sanctuary Gate" }
      ],
      switches: [
        { id: "switch1", x: 325, y: 145, revealsHidden: true, label: "Celestial Altar" },
        { id: "switch2", x: 605, y: 165, opensGate: "gate1", label: "Oasis Sanctuary Switch" }
      ],
      quicksands: [
        { x: 380, y: 325, r: 42 },
        { x: 645, y: 270, r: 40 }
      ],
      sandGusts: [
        { x: 315, y: 215, w: 190, h: 90, dirX: 0, dirY: 1, period: 6.5, activeDur: 2.0, warnDur: 1.5, phase: 0.5 },
        { x: 580, y: 315, w: 185, h: 90, dirX: -1, dirY: 0, period: 7.0, activeDur: 2.0, warnDur: 1.5, phase: 3.5 }
      ],
      sandstorms: [
        { width: 270, period: 20.0, warnDur: 3.0, activeDur: 7.5, phase: 5.0, dir: -1, waterDrainExtra: 2.0 }
      ],
      shiftingDunes: [
        { x: 525, y: 280, w: 38, h: 85, period: 10.5, activeDur: 4.0, warnDur: 2.5, phase: 1.5, label: "Shortcut Dune" }
      ],
      hazards: [
        { type: "scorpion", x1: 95, y1: 235, x2: 245, y2: 235, speed: 102 },
        { type: "snake", x1: 330, y1: 410, x2: 500, y2: 410, speed: 126 },
        { type: "stalker", x1: 470, y1: 145, x2: 470, y2: 390, speed: 110 },
        { type: "scorpion", x1: 585, y1: 430, x2: 755, y2: 430, speed: 114 },
        { type: "stalker", x1: 650, y1: 140, x2: 755, y2: 295, speed: 116 }
      ],
      intro: {
        description: "The ultimate nocturnal crossing through the deep desert toward the life-saving Final Oasis.",
        mission: "Complete the 6-star constellation, trigger both ancient mechanisms, and reach The Final Oasis before midnight freeze!",
        challenges: [
          "Multiple routes: take the risky central shortcut (quicksand & shifting dune) or the safer longer southern oasis arc.",
          "Hidden stars, obscured stars, and a sealed Oasis Sanctuary Gate.",
          "Strict 90% starting Water and 170-second time limit."
        ],
        controls: [
          "Move with WASD / Arrow Keys (or click/drag).",
          "Press E near Celestial Altar (NW) and Oasis Sanctuary Switch (NE).",
          "Use Oasis wells strategically along the route."
        ],
        resourceInfo: "Starts at 90% Water with fast drain (4.8%/s). Both Oasis wells are vital to reach The Final Oasis."
      },
      hints: {
        clue1: "Head north first to light Nightfall & Oracle stars, then trigger the Celestial Altar just past the first wall.",
        falseWarning: "Beware three red mirage stars planted along the main corridors!"
      }
    }
  ];

  /**
   * Computes the exact valid next navigation target given the live game state.
   * Ensures hints NEVER point to an already-completed or wrong target.
   */
  function getNextValidObjective(level, state) {
    const nextStar = level.stars[state.nextStarIndex];

    // If next star is hidden behind an unactivated switch, the switch is the immediate objective!
    if (nextStar && nextStar.hiddenUntilSwitch && !state.activatedSwitches[nextStar.hiddenUntilSwitch]) {
      const sw = level.switches.find((s) => s.id === nextStar.hiddenUntilSwitch);
      return {
        type: "switch",
        target: sw,
        actionText: `Move to the ${sw.label} and press E to reveal hidden stars.`
      };
    }

    // Check if an unactivated gate switch blocks progress toward the next star or destination
    if (nextStar) {
      // In Level 2, gate1 blocks access to Star 3 & 4
      if (level.id === 2 && nextStar.id >= 3 && !state.openedGates["gate1"]) {
        const sw = level.switches.find((s) => s.opensGate === "gate1");
        return {
          type: "switch",
          target: sw,
          actionText: `Activate the ${sw.label} with E to open the Sand Gate.`
        };
      }
      return {
        type: "star",
        target: nextStar,
        actionText: `Follow the glowing path to Star #${nextStar.id} (${nextStar.label}).`
      };
    }

    // All stars collected -> check if destination gate is still locked (Levels 4 & 5)
    const closedGate = level.gates.find((g) => !state.openedGates[g.id]);
    if (closedGate) {
      const sw = level.switches.find((s) => s.opensGate === closedGate.id);
      if (sw) {
        return {
          type: "switch",
          target: sw,
          actionText: `Activate the ${sw.label} with E to unlock the final gate!`
        };
      }
    }

    return {
      type: "destination",
      target: level.destination,
      actionText: `All stars aligned! Head directly to ${level.destination.label}!`
    };
  }

  function getCompassDirection(fromX, fromY, toX, toY) {
    if (DN.Utils && DN.Utils.getCompassDirection) {
      return DN.Utils.getCompassDirection(fromX, fromY, toX, toY);
    }
    const dx = toX - fromX;
    const dy = toY - fromY;
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    if (angle >= -22.5 && angle < 22.5) return "east";
    if (angle >= 22.5 && angle < 67.5) return "southeast";
    if (angle >= 67.5 && angle < 112.5) return "south";
    if (angle >= 112.5 && angle < 157.5) return "southwest";
    if (angle >= 157.5 || angle < -157.5) return "west";
    if (angle >= -157.5 && angle < -112.5) return "northwest";
    if (angle >= -112.5 && angle < -67.5) return "north";
    return "northeast";
  }

  function generateHint(level, state, tier) {
    const obj = getNextValidObjective(level, state);
    const dir = getCompassDirection(state.player.x, state.player.y, obj.target.x, obj.target.y);

    if (tier === 1) {
      // Hint 1 — Small Clue
      if (state.water < 35 && level.oases.length > 0) {
        return {
          title: "HINT 1 — SMALL CLUE",
          message: `Water is running low! ${level.hints.clue1} Look for a nearby blue Oasis spring.`
        };
      }
      if (level.id === 4 && (state.inSandstorm || state.stormWarning)) {
        return {
          title: "HINT 1 — SMALL CLUE",
          message: "Watch the sky constellation above the sandstorm and wait for shifting dune warnings before crossing."
        };
      }
      if (level.id === 5 && state.nextStarIndex >= 2 && state.nextStarIndex <= 4) {
        return {
          title: "HINT 1 — SMALL CLUE",
          message: "You can risk the central shifting-dune shortcut or take the safer southern oasis arc."
        };
      }
      return {
        title: "HINT 1 — SMALL CLUE",
        message: `${level.hints.clue1} Look toward the ${dir} horizon.`
      };
    }

    if (tier === 2) {
      // Hint 2 — Direction
      let extra = level.hints.falseWarning;
      if (obj.type === "switch") {
        extra = `Activate the ${obj.target.label} (${dir}) before proceeding.`;
      } else if (obj.type === "star") {
        extra = `Target Star #${obj.target.id} (${obj.target.label}) lies to the ${dir}.`;
        if (level.id === 4 && obj.target.id >= 3) {
          extra += " Time your move when the shifting dune drops low.";
        } else if (level.id === 5 && obj.target.id === 5) {
          extra += " Use the southern Sanctum Spring path if Shortcut Dune is raised.";
        }
      }
      return {
        title: "HINT 2 — DIRECTION",
        message: `Head ${dir}. ${extra}`,
        highlightTarget: obj.target,
        duration: 5.5
      };
    }

    // Hint 3 — Solution (Reveal Exact Next Action)
    return {
      title: "YOUR NEXT MOVE!",
      message: `${obj.actionText} Follow the golden arrow pointing ${dir}!`,
      highlightTarget: obj.target,
      showArrow: true,
      duration: 9.0
    };
  }

  global.DesertNight = global.DesertNight || {};
  global.DesertNight.WORLD = WORLD;
  global.DesertNight.LEVELS = LEVELS;
  global.DesertNight.getNextValidObjective = getNextValidObjective;
  global.DesertNight.generateHint = generateHint;
})(window);

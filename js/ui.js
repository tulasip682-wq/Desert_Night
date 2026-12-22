/**
 * ui.js — Screen Navigation, Animated Menu Background, Level Cards,
 * Mandatory Level Intro Cards, Hint Lifelines, and Overlays.
 */
(function (global) {
  "use strict";

  const DN = global.DesertNight;

  // Screen elements
  const screens = {
    menu: document.getElementById("screen-menu"),
    levels: document.getElementById("screen-levels"),
    howto: document.getElementById("screen-howto"),
    intro: document.getElementById("screen-level-intro"),
    game: document.getElementById("screen-game")
  };

  // Overlays & Modals
  const overlays = {
    pause: document.getElementById("overlay-pause"),
    win: document.getElementById("overlay-win"),
    lose: document.getElementById("overlay-lose"),
    victory: document.getElementById("overlay-victory"),
    reset: document.getElementById("modal-reset")
  };

  let currentLevel = null;
  let pendingLevelId = 1;
  let game = null;
  let feedbackTimeout = null;
  let confettiRaf = null;
  let menuRaf = null;

  const formatTime = DN.Utils.formatTime;

  function syncMenuProgressUI() {
    const state = DN.Storage.getState();
    const completedCount = Object.keys(state.completedLevels).filter((k) => state.completedLevels[k]).length;
    const pill = document.getElementById("menu-progress-pill");
    const playLabel = document.getElementById("btn-play-label");
    if (pill) {
      pill.textContent = `Stage ${state.unlockedLevel} / 5 Unlocked \u2022 ${completedCount} Completed`;
    }
    if (playLabel) {
      playLabel.textContent = state.unlockedLevel > 1 ? `CONTINUE (LEVEL ${state.unlockedLevel})` : "PLAY GAME";
    }
  }

  function showScreen(name) {
    Object.keys(screens).forEach((k) => {
      screens[k].classList.toggle("active", k === name);
    });
    hideAllOverlays();
    if (name === "menu") {
      syncMenuProgressUI();
      startMenuAnimation();
    } else {
      stopMenuAnimation();
    }
  }

  function hideAllOverlays() {
    Object.values(overlays).forEach((el) => el.classList.add("hidden"));
    stopConfetti();
  }

  /* ==================== SOUND TOGGLE ==================== */
  function syncSoundUI() {
    const on = DN.Sound.isEnabled();
    const icon = on ? "\uD83D\uDD0A" : "\uD83D\uDD07";
    document.getElementById("menu-sound-icon").textContent = icon;
    document.getElementById("menu-sound-label").textContent = on ? "SOUND: ON" : "SOUND: OFF";
    document.getElementById("btn-hud-sound").textContent = icon;
  }

  function toggleSound() {
    const next = !DN.Sound.isEnabled();
    DN.Sound.setEnabled(next);
    DN.Storage.setSoundEnabled(next);
    syncSoundUI();
  }

  /* ==================== ANIMATED MAIN MENU CANVAS ==================== */
  const menuStars = Array.from({ length: 75 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.62,
    r: 0.8 + Math.random() * 1.6,
    phase: Math.random() * Math.PI * 2,
    isNav: Math.random() < 0.14
  }));

  function startMenuAnimation() {
    if (menuRaf) return;
    const canvas = document.getElementById("menu-bg-canvas");
    const ctx = canvas.getContext("2d");

    const draw = (now) => {
      const t = now / 1000;
      if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
        canvas.width = canvas.clientWidth || window.innerWidth;
        canvas.height = canvas.clientHeight || window.innerHeight;
      }
      const w = canvas.width;
      const h = canvas.height;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      sky.addColorStop(0, "#070d20");
      sky.addColorStop(0.55, "#14183b");
      sky.addColorStop(1, "#2a1b47");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Moonlight glow & crescent moon
      const mx = w * 0.78;
      const my = h * 0.2;
      const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 110);
      glow.addColorStop(0, "rgba(246, 201, 69, 0.28)");
      glow.addColorStop(1, "rgba(246, 201, 69, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mx, my, 110, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f6c945";
      ctx.beginPath();
      ctx.arc(mx, my, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0e1330";
      ctx.beginPath();
      ctx.arc(mx + 11, my - 7, 25, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling stars + glowing cyan navigation stars
      const navPoints = [];
      for (const st of menuStars) {
        const sx = st.x * w;
        const sy = st.y * h;
        const alpha = 0.45 + 0.5 * Math.sin(t * 2.2 + st.phase);
        if (st.isNav) {
          navPoints.push({ x: sx, y: sy });
          ctx.fillStyle = `rgba(0, 229, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, st.r + 1.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(235, 245, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Faint constellation line connecting a few nav stars
      if (navPoints.length > 2) {
        ctx.strokeStyle = "rgba(0, 229, 255, 0.22)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        navPoints.slice(0, 5).forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Subtle periodic shooting star across the upper sky
      const shootPhase = t % 6.5;
      if (shootPhase < 0.7) {
        const prog = shootPhase / 0.7;
        const sx = w * (0.2 + prog * 0.35);
        const sy = h * (0.08 + prog * 0.14);
        const tailGrad = ctx.createLinearGradient(sx, sy, sx - 55, sy - 22);
        tailGrad.addColorStop(0, "rgba(0, 229, 255, 0.9)");
        tailGrad.addColorStop(1, "rgba(0, 229, 255, 0)");
        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 55, sy - 22);
        ctx.stroke();
      }

      // Distant mountains
      ctx.fillStyle = "#16112f";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.lineTo(w * 0.14, h * 0.56);
      ctx.lineTo(w * 0.29, h * 0.67);
      ctx.lineTo(w * 0.46, h * 0.52);
      ctx.lineTo(w * 0.63, h * 0.66);
      ctx.lineTo(w * 0.81, h * 0.54);
      ctx.lineTo(w, h * 0.68);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Back desert dune
      ctx.fillStyle = "#2b1b1e";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.76);
      ctx.quadraticCurveTo(w * 0.28, h * 0.67, w * 0.55, h * 0.77);
      ctx.quadraticCurveTo(w * 0.8, h * 0.85, w, h * 0.72);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Foreground dark desert dune
      ctx.fillStyle = "#170e15";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.85);
      ctx.quadraticCurveTo(w * 0.35, h * 0.77, w * 0.68, h * 0.86);
      ctx.quadraticCurveTo(w * 0.88, h * 0.91, w, h * 0.82);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Simple Player Silhouette standing on dune holding cyan lantern
      const px = w * 0.18;
      const py = h * 0.8;
      ctx.fillStyle = "#09070f";
      ctx.beginPath();
      ctx.moveTo(px - 12, py + 24);
      ctx.lineTo(px - 6, py - 8);
      ctx.lineTo(px + 6, py - 8);
      ctx.lineTo(px + 13, py + 24);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py - 14, 7, 0, Math.PI * 2);
      ctx.fill();
      // Lantern glow
      const lGlow = ctx.createRadialGradient(px + 14, py - 2, 2, px + 14, py - 2, 26);
      lGlow.addColorStop(0, "rgba(0, 229, 255, 0.9)");
      lGlow.addColorStop(1, "rgba(0, 229, 255, 0)");
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(px + 14, py - 2, 26, 0, Math.PI * 2);
      ctx.fill();

      menuRaf = global.requestAnimationFrame(draw);
    };

    menuRaf = global.requestAnimationFrame(draw);
  }

  function stopMenuAnimation() {
    if (menuRaf) {
      global.cancelAnimationFrame(menuRaf);
      menuRaf = null;
    }
  }

  /* ==================== LEVEL SELECTION ==================== */
  function renderLevelSelection() {
    const grid = document.getElementById("levels-grid");
    const warning = document.getElementById("lock-warning-banner");
    warning.classList.add("hidden");
    grid.innerHTML = "";

    DN.LEVELS.forEach((lvl) => {
      const unlocked = DN.Storage.isLevelUnlocked(lvl.id);
      const completed = DN.Storage.isLevelCompleted(lvl.id);
      const bestScore = DN.Storage.getBestScore(lvl.id);
      const bestTime = DN.Storage.getBestTime(lvl.id);

      const card = document.createElement("div");
      card.className = `level-card ${unlocked ? (completed ? "completed" : "unlocked") : "locked"}`;
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");

      const statusHtml = completed
        ? `<span class="level-status-pill status-completed">&#9733; COMPLETED</span>`
        : unlocked
        ? `<span class="level-status-pill status-unlocked">&#9654; UNLOCKED</span>`
        : `<span class="level-status-pill status-locked">&#128274; LOCKED</span>`;

      card.innerHTML = `
        <div class="level-card-preview">
          <canvas width="320" height="120"></canvas>
          ${statusHtml}
        </div>
        <div class="level-card-body">
          <div class="level-card-top">
            <span class="level-num">LEVEL ${lvl.id}</span>
            <span class="badge ${lvl.difficultyClass}">${lvl.difficulty}</span>
          </div>
          <h3>${lvl.name}</h3>
          <p class="level-env">Environment: ${lvl.environment}</p>
          <div class="level-card-stats">
            <span>Best Score: <strong class="mono">${bestScore > 0 ? bestScore : "--"}</strong></span>
            <span>Best Time: <strong class="mono">${bestTime !== null ? formatTime(bestTime) : "--:--"}</strong></span>
          </div>
        </div>
      `;

      const previewCanvas = card.querySelector("canvas");
      DN.renderLevelPreview(previewCanvas, lvl);

      const handleSelect = () => {
        if (!DN.Storage.isLevelUnlocked(lvl.id)) {
          warning.classList.remove("hidden");
          DN.Sound.hazardWarn();
          return;
        }
        openLevelIntro(lvl.id);
      };

      card.addEventListener("click", handleSelect);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleSelect();
        }
      });

      grid.appendChild(card);
    });
  }

  /* ==================== MANDATORY HOW TO PLAY THIS LEVEL CARD ==================== */
  function openLevelIntro(levelId) {
    if (!DN.Storage.isLevelUnlocked(levelId)) {
      renderLevelSelection();
      showScreen("levels");
      document.getElementById("lock-warning-banner").classList.remove("hidden");
      return;
    }
    const lvl = DN.LEVELS.find((l) => l.id === levelId);
    if (!lvl) return;
    pendingLevelId = levelId;

    document.getElementById("intro-level-title").textContent = `LEVEL ${lvl.id} \u2013 ${lvl.name}`;
    const diffBadge = document.getElementById("intro-difficulty");
    diffBadge.textContent = lvl.difficulty.toUpperCase();
    diffBadge.className = `badge ${lvl.difficultyClass}`;

    document.getElementById("intro-environment").textContent = lvl.environment;
    document.getElementById("intro-preview-caption").textContent = `Map Preview: ${lvl.environment}`;
    document.getElementById("intro-description").textContent = lvl.intro.description;
    document.getElementById("intro-mission").textContent = lvl.intro.mission;
    document.getElementById("intro-resource-info").textContent = lvl.intro.resourceInfo;

    const chList = document.getElementById("intro-challenges");
    chList.innerHTML = "";
    lvl.intro.challenges.forEach((c) => {
      const li = document.createElement("li");
      li.textContent = c;
      chList.appendChild(li);
    });

    const ctrlList = document.getElementById("intro-controls");
    ctrlList.innerHTML = "";
    lvl.intro.controls.forEach((c) => {
      const li = document.createElement("li");
      li.textContent = c;
      ctrlList.appendChild(li);
    });

    const previewCanvas = document.getElementById("intro-preview-canvas");
    DN.renderLevelPreview(previewCanvas, lvl);

    showScreen("intro");
  }

  /* ==================== GAMEPLAY LAUNCH & HUD ==================== */
  function startGameplay(levelId) {
    if (!DN.Storage.isLevelUnlocked(levelId)) return;
    const lvl = DN.LEVELS.find((l) => l.id === levelId);
    if (!lvl) return;
    currentLevel = lvl;

    showScreen("game");
    resetHintUI();

    document.getElementById("hud-level-name").textContent = `LVL ${lvl.id}: ${lvl.name}`;
    const hudDiff = document.getElementById("hud-difficulty");
    hudDiff.textContent = lvl.difficulty.toUpperCase();
    hudDiff.className = `badge ${lvl.difficultyClass}`;

    const limitPill = document.getElementById("hud-limit-pill");
    if (lvl.timeLimit) {
      limitPill.style.display = "flex";
    } else {
      limitPill.style.display = "none";
    }

    if (!game) {
      const canvas = document.getElementById("game-canvas");
      game = new DN.DesertGame(canvas, {
        onHudUpdate: updateHud,
        onFeedback: showGameFeedback,
        onTogglePause: togglePause,
        onWin: handleWin,
        onLose: handleLose
      });
    }

    game.startLevel(lvl);
  }

  function updateHud(hud) {
    document.getElementById("hud-score").textContent = hud.score;
    document.getElementById("hud-timer").textContent = formatTime(hud.elapsed);

    if (hud.timeLimit) {
      const rem = Math.max(0, hud.timeLimit - hud.elapsed);
      document.getElementById("hud-limit").textContent = formatTime(rem);
    }

    document.getElementById("hud-health-text").textContent = `${hud.health}%`;
    document.getElementById("hud-health-fill").style.width = `${hud.health}%`;

    document.getElementById("hud-water-text").textContent = `${hud.water}%`;
    document.getElementById("hud-water-fill").style.width = `${hud.water}%`;
    document.getElementById("hud-water-box").classList.toggle("low-alert", hud.water <= 25);

    document.getElementById("hud-stars-progress").textContent = `${hud.starsDone} / ${hud.starsTotal}`;
    document.getElementById("hud-objective-text").textContent = hud.objectiveText;
    document.getElementById("hud-interact-hint").classList.toggle("hidden", !hud.nearSwitch);

    const envEl = document.getElementById("hud-env-alert");
    if (hud.envAlert) {
      envEl.textContent = hud.envAlert.text;
      envEl.className = `env-alert-pill ${hud.envAlert.tone || ""}`;
    } else {
      envEl.className = "env-alert-pill hidden";
    }

    document.getElementById("hud-hints-left").textContent = `${hud.hintsLeft} / 3 Left`;
    document.getElementById("btn-hint-1").disabled = Boolean(hud.hintsUsed[1]);
    document.getElementById("btn-hint-2").disabled = Boolean(hud.hintsUsed[2]);
    document.getElementById("btn-hint-3").disabled = Boolean(hud.hintsUsed[3]);
  }

  function showGameFeedback(message, tone) {
    const el = document.getElementById("game-feedback-banner");
    el.textContent = message;
    el.className = `game-feedback ${tone || ""}`;
    el.classList.remove("hidden");
    clearTimeout(feedbackTimeout);
    feedbackTimeout = setTimeout(() => {
      el.classList.add("hidden");
    }, 2800);
  }

  function resetHintUI() {
    const box = document.getElementById("hint-output-box");
    box.className = "hint-output empty";
    document.getElementById("hint-output-title").textContent = "No hint active";
    document.getElementById("hint-output-text").textContent = "Need guidance? Use one of your 3 lifelines above.";
    document.getElementById("btn-hint-1").disabled = false;
    document.getElementById("btn-hint-2").disabled = false;
    document.getElementById("btn-hint-3").disabled = false;
    document.getElementById("hud-hints-left").textContent = "3 / 3 Left";
  }

  function triggerHint(tier) {
    if (!game) return;
    const result = game.useHint(tier);
    if (!result) return;

    const box = document.getElementById("hint-output-box");
    box.className = tier === 3 ? "hint-output next-move" : "hint-output";
    document.getElementById("hint-output-title").textContent = result.title;
    document.getElementById("hint-output-text").textContent = result.message;
  }

  /* ==================== PAUSE / WIN / LOSE / VICTORY ==================== */
  function togglePause() {
    if (!game || !game.running) return;
    const isPaused = !game.paused;
    game.setPaused(isPaused);
    overlays.pause.classList.toggle("hidden", !isPaused);
  }

  function handleWin(summary) {
    DN.Storage.recordLevelWin(summary.levelId, summary.score, summary.time);

    if (summary.levelId === 5) {
      showFinalVictory(summary);
      return;
    }

    document.getElementById("win-star-rating").textContent = "\u2605".repeat(summary.starRating) + "\u2606".repeat(3 - summary.starRating);
    document.getElementById("win-subtitle").textContent = `Level ${summary.levelId} (${currentLevel.name}) completed! Level ${summary.levelId + 1} is now unlocked.`;
    document.getElementById("win-score").textContent = summary.score;
    document.getElementById("win-time").textContent = formatTime(summary.time);
    document.getElementById("win-checkpoints").textContent = summary.checkpoints;
    document.getElementById("win-water").textContent = `${summary.waterLeft}%`;
    document.getElementById("win-hints").textContent = `${summary.hintsUsed} / 3`;

    overlays.win.classList.remove("hidden");
  }

  function handleLose(reason) {
    document.getElementById("lose-reason").textContent = reason;
    overlays.lose.classList.remove("hidden");
  }

  function showFinalVictory(summary) {
    const row = document.getElementById("victory-levels-row");
    row.innerHTML = "";
    for (let i = 1; i <= 5; i++) {
      const pill = document.createElement("span");
      pill.className = "vic-lvl-pill";
      pill.textContent = `\u2713 LVL ${i}`;
      row.appendChild(pill);
    }

    document.getElementById("victory-total-score").textContent = DN.Storage.getTotalBestScore();
    document.getElementById("victory-total-time").textContent = formatTime(DN.Storage.getTotalBestTime());
    document.getElementById("victory-l5-score").textContent = summary.score;
    document.getElementById("victory-l5-water").textContent = `${summary.waterLeft}%`;

    overlays.victory.classList.remove("hidden");
    startConfetti();
  }

  function startConfetti() {
    const canvas = document.getElementById("victory-confetti-canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#00e5ff", "#f6c945", "#e67e22", "#4ade80", "#e879f9"];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 6,
      vy: 90 + Math.random() * 140,
      vx: (Math.random() - 0.5) * 60,
      rot: Math.random() * Math.PI,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of pieces) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += dt * 3;
        if (p.y > canvas.height + 20) {
          p.y = -15;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      confettiRaf = global.requestAnimationFrame(tick);
    };
    confettiRaf = global.requestAnimationFrame(tick);
  }

  function stopConfetti() {
    if (confettiRaf) {
      global.cancelAnimationFrame(confettiRaf);
      confettiRaf = null;
    }
  }

  /* ==================== EVENT WIRING ==================== */
  function initUI() {
    DN.Sound.init(DN.Storage.isSoundEnabled());
    syncSoundUI();
    syncMenuProgressUI();
    startMenuAnimation();

    // Main Menu
    document.getElementById("btn-play").addEventListener("click", () => {
      const target = DN.Storage.getHighestLevel();
      openLevelIntro(target);
    });

    document.getElementById("btn-levels").addEventListener("click", () => {
      renderLevelSelection();
      showScreen("levels");
    });

    document.getElementById("btn-howto").addEventListener("click", () => {
      showScreen("howto");
    });

    document.getElementById("btn-menu-sound").addEventListener("click", toggleSound);

    // Sub-screen backs
    document.getElementById("btn-levels-back").addEventListener("click", () => showScreen("menu"));
    document.getElementById("btn-howto-back").addEventListener("click", () => showScreen("menu"));

    // Reset Progress Modal
    document.getElementById("btn-reset-progress").addEventListener("click", () => {
      overlays.reset.classList.remove("hidden");
    });
    document.getElementById("btn-reset-cancel").addEventListener("click", () => {
      overlays.reset.classList.add("hidden");
    });
    document.getElementById("btn-reset-confirm").addEventListener("click", () => {
      DN.Storage.resetProgress();
      overlays.reset.classList.add("hidden");
      renderLevelSelection();
    });

    // Mandatory Level Intro Card
    document.getElementById("btn-intro-back").addEventListener("click", () => {
      renderLevelSelection();
      showScreen("levels");
    });
    document.getElementById("btn-start-level").addEventListener("click", () => {
      startGameplay(pendingLevelId);
    });

    // Gameplay HUD Buttons
    document.getElementById("btn-hud-sound").addEventListener("click", toggleSound);
    document.getElementById("btn-hud-pause").addEventListener("click", togglePause);
    document.getElementById("btn-hud-restart").addEventListener("click", () => {
      if (currentLevel) startGameplay(currentLevel.id);
    });
    document.getElementById("btn-hud-home").addEventListener("click", () => {
      if (game) game.stop();
      showScreen("menu");
    });

    // Hint Lifelines
    document.getElementById("btn-hint-1").addEventListener("click", () => triggerHint(1));
    document.getElementById("btn-hint-2").addEventListener("click", () => triggerHint(2));
    document.getElementById("btn-hint-3").addEventListener("click", () => triggerHint(3));

    // Pause Overlay
    document.getElementById("btn-resume").addEventListener("click", togglePause);
    document.getElementById("btn-pause-restart").addEventListener("click", () => {
      hideAllOverlays();
      if (currentLevel) startGameplay(currentLevel.id);
    });
    document.getElementById("btn-pause-menu").addEventListener("click", () => {
      if (game) game.stop();
      showScreen("menu");
    });

    // Win Overlay
    document.getElementById("btn-win-next").addEventListener("click", () => {
      hideAllOverlays();
      if (currentLevel && currentLevel.id < 5) {
        openLevelIntro(currentLevel.id + 1);
      }
    });
    document.getElementById("btn-win-replay").addEventListener("click", () => {
      hideAllOverlays();
      if (currentLevel) openLevelIntro(currentLevel.id);
    });
    document.getElementById("btn-win-levels").addEventListener("click", () => {
      hideAllOverlays();
      renderLevelSelection();
      showScreen("levels");
    });

    // Lose Overlay
    document.getElementById("btn-lose-retry").addEventListener("click", () => {
      hideAllOverlays();
      if (currentLevel) startGameplay(currentLevel.id);
    });
    document.getElementById("btn-lose-levels").addEventListener("click", () => {
      hideAllOverlays();
      renderLevelSelection();
      showScreen("levels");
    });

    // Final Victory Overlay
    document.getElementById("btn-victory-again").addEventListener("click", () => {
      hideAllOverlays();
      openLevelIntro(1);
    });
    document.getElementById("btn-victory-levels").addEventListener("click", () => {
      hideAllOverlays();
      renderLevelSelection();
      showScreen("levels");
    });

    // Touch D-Pad Controls
    document.querySelectorAll(".dpad-btn").forEach((btn) => {
      const dir = btn.dataset.dir;
      const start = (e) => {
        e.preventDefault();
        if (game) game.setTouchDirection(dir, true);
      };
      const end = (e) => {
        e.preventDefault();
        if (game) game.setTouchDirection(dir, false);
      };
      btn.addEventListener("pointerdown", start);
      btn.addEventListener("pointerup", end);
      btn.addEventListener("pointerleave", end);
      btn.addEventListener("pointercancel", end);
    });

    document.getElementById("btn-touch-interact").addEventListener("click", () => {
      if (game) game.tryInteract();
    });
    document.getElementById("hud-interact-hint").addEventListener("click", () => {
      if (game) game.tryInteract();
    });
  }

  document.addEventListener("DOMContentLoaded", initUI);
})(window);

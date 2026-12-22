/**
 * game.js — HTML5 Canvas 2D Game Engine for DESERT NIGHT
 * Handles rendering, delta-time physics, sliding collision, star navigation,
 * nocturnal hazards, environmental switches, survival resources, and hints.
 */
(function (global) {
  "use strict";

  const DN = global.DesertNight;
  const WORLD = DN.WORLD;

  class DesertGame {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.callbacks = callbacks || {};

      this.level = null;
      this.state = null;
      this.keys = {};
      this.touchDir = { x: 0, y: 0 };
      this.pointerTarget = null;
      this.pointerDragging = false;

      this.rafId = null;
      this.lastTime = 0;
      this.running = false;
      this.paused = false;

      // Ambient sky stars & sand dust particles
      this.bgStars = this._createBgStars(65);
      this.sandDust = this._createSandDust(36);
      this.particles = [];
      this.floatingTexts = [];
      this.footprints = [];
      this.feedbackTimer = 0;
      this.lowWaterWarned = false;

      this._bindInputs();
    }

    _createBgStars(count) {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push({
          x: Math.random() * WORLD.width,
          y: 6 + Math.random() * (WORLD.horizonY - 18),
          r: 0.7 + Math.random() * 1.5,
          phase: Math.random() * Math.PI * 2,
          speed: 1.5 + Math.random() * 2.5
        });
      }
      return arr;
    }

    _createSandDust(count) {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push({
          x: Math.random() * WORLD.width,
          y: WORLD.horizonY + 10 + Math.random() * (WORLD.height - WORLD.horizonY - 20),
          len: 8 + Math.random() * 18,
          speed: 18 + Math.random() * 35,
          alpha: 0.08 + Math.random() * 0.14
        });
      }
      return arr;
    }

    _bindInputs() {
      this._onKeyDown = (e) => {
        if (!this.running) return;
        const k = e.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
          e.preventDefault();
        }
        this.keys[k] = true;
        this.pointerTarget = null;

        if (k === "e" || k === " ") {
          if (!this.paused) this.tryInteract();
        } else if (k === "escape" || k === "p") {
          if (this.callbacks.onTogglePause) this.callbacks.onTogglePause();
        }
      };

      this._onKeyUp = (e) => {
        this.keys[e.key.toLowerCase()] = false;
      };

      this._onPointerDown = (e) => {
        if (!this.running || this.paused) return;
        this.pointerDragging = true;
        this._setPointerFromEvent(e, true);
      };

      this._onPointerMove = (e) => {
        if (!this.running || this.paused || !this.pointerDragging) return;
        this._setPointerFromEvent(e, false);
      };

      this._onPointerUp = () => {
        this.pointerDragging = false;
      };

      global.addEventListener("keydown", this._onKeyDown);
      global.addEventListener("keyup", this._onKeyUp);
      this.canvas.addEventListener("pointerdown", this._onPointerDown);
      this.canvas.addEventListener("pointermove", this._onPointerMove);
      global.addEventListener("pointerup", this._onPointerUp);
    }

    _setPointerFromEvent(e, allowInteract) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = WORLD.width / rect.width;
      const scaleY = WORLD.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;

      // If user clicked directly near an interactive switch while close, trigger interact
      if (allowInteract && this.state) {
        for (const sw of this.level.switches) {
          if (!this.state.activatedSwitches[sw.id]) {
            const dClick = Math.hypot(x - sw.x, y - sw.y);
            const dPlayer = Math.hypot(this.state.player.x - sw.x, this.state.player.y - sw.y);
            if (dClick < 34 && dPlayer < 60) {
              this.tryInteract();
              this.pointerDragging = false;
              return;
            }
          }
        }
      }

      if (y >= WORLD.horizonY + 12) {
        this.pointerTarget = { x, y };
      }
    }

    setTouchDirection(dir, active) {
      if (!active) {
        this.touchDir = { x: 0, y: 0 };
        return;
      }
      this.pointerTarget = null;
      if (dir === "up") this.touchDir = { x: 0, y: -1 };
      else if (dir === "down") this.touchDir = { x: 0, y: 1 };
      else if (dir === "left") this.touchDir = { x: -1, y: 0 };
      else if (dir === "right") this.touchDir = { x: 1, y: 0 };
    }

    startLevel(levelConfig) {
      this.stop();
      this.level = levelConfig;
      this.keys = {};
      this.touchDir = { x: 0, y: 0 };
      this.pointerTarget = null;
      this.pointerDragging = false;
      this.particles = [];
      this.floatingTexts = [];
      this.footprints = [];
      this.lowWaterWarned = false;

      // Deep runtime state for this level attempt
      this.state = {
        player: {
          x: levelConfig.playerStart.x,
          y: levelConfig.playerStart.y,
          r: 14,
          speed: 175,
          facing: 1,
          walkCycle: 0,
          moving: false,
          invulnTimer: 0,
          stepAccum: 0
        },
        health: 100,
        water: levelConfig.startWater,
        score: 0,
        elapsed: 0,
        nextStarIndex: 0,
        collectedStars: {},
        usedOases: {},
        activatedSwitches: {},
        openedGates: {},
        falseStarCooldown: 0,
        hintsUsed: { 1: false, 2: false, 3: false },
        hintsCount: 0,
        activeHint: null, // { target, showArrow, timer }
        eclipseActive: false,
        inQuicksand: false,
        inSandstorm: false,
        stormWarning: false,
        shakeTimer: 0,
        hazards: levelConfig.hazards.map((h) => ({
          ...h,
          x: h.x1,
          y: h.y1,
          t: 0,
          dir: 1,
          r: h.type === "stalker" ? 16 : 14,
          animPhase: Math.random() * Math.PI * 2
        }))
      };

      this.running = true;
      this.paused = false;
      this.lastTime = performance.now();
      this._emitHud();

      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;

        if (!this.paused) {
          this.update(dt);
        }
        this.render(now / 1000);
        this.rafId = global.requestAnimationFrame(loop);
      };
      this.rafId = global.requestAnimationFrame(loop);
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    setPaused(isPaused) {
      this.paused = Boolean(isPaused);
      if (!this.paused) {
        this.lastTime = performance.now();
      }
    }

    useHint(tier) {
      if (!this.running || this.paused || !this.state) return null;
      if (this.state.hintsUsed[tier]) return null;

      this.state.hintsUsed[tier] = true;
      this.state.hintsCount += 1;
      DN.Sound.hint();

      const hintData = DN.generateHint(this.level, this.state, tier);
      if (hintData.highlightTarget) {
        this.state.activeHint = {
          target: hintData.highlightTarget,
          showArrow: Boolean(hintData.showArrow),
          timer: hintData.duration || 6
        };
      }
      this._emitHud();
      return hintData;
    }

    tryInteract() {
      if (!this.running || this.paused || !this.state) return false;
      const p = this.state.player;
      for (const sw of this.level.switches) {
        if (this.state.activatedSwitches[sw.id]) continue;
        const dist = Math.hypot(p.x - sw.x, p.y - sw.y);
        if (dist <= 52) {
          this.state.activatedSwitches[sw.id] = true;
          this.state.score += 180;
          DN.Sound.switchActivate();
          this._spawnParticles(sw.x, sw.y, "#f6c945", 18);
          this._spawnFloatingText(sw.x, sw.y - 18, "+180 PTS", "#f6c945");

          if (sw.opensGate) {
            this.state.openedGates[sw.opensGate] = true;
            const gate = this.level.gates.find((g) => g.id === sw.opensGate);
            if (gate) this._spawnParticles(gate.x + gate.w / 2, gate.y + gate.h / 2, "#4ade80", 22);
            this._showFeedback(`${sw.label} activated! Sand Gate opened!`, "success");
          } else if (sw.revealsHidden) {
            this._showFeedback(`${sw.label} aligned! Hidden stars revealed!`, "success");
          } else {
            this._showFeedback(`${sw.label} activated!`, "success");
          }
          this._emitHud();
          return true;
        }
      }
      return false;
    }

    _showFeedback(msg, tone) {
      if (this.callbacks.onFeedback) {
        this.callbacks.onFeedback(msg, tone || "info");
      }
    }

    _spawnFloatingText(x, y, text, color) {
      this.floatingTexts.push({
        x,
        y,
        text,
        color: color || "#00e5ff",
        life: 1.15,
        maxLife: 1.15
      });
    }

    _spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 95;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.4,
          maxLife: 0.85,
          color,
          r: 2 + Math.random() * 2.5
        });
      }
    }

    update(dt) {
      const s = this.state;
      const lvl = this.level;
      const p = s.player;

      s.elapsed += dt;
      if (s.falseStarCooldown > 0) s.falseStarCooldown -= dt;
      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (s.activeHint) {
        s.activeHint.timer -= dt;
        if (s.activeHint.timer <= 0) s.activeHint = null;
      }

      // Time Limit Check (Level 5)
      if (lvl.timeLimit && s.elapsed >= lvl.timeLimit) {
        this._triggerLose("Midnight freeze overtook the desert before you reached the sanctuary!");
        return;
      }

      // Eclipse Cycle (Levels 4 & 5)
      if (lvl.eclipseCycle) {
        const cyclePos = s.elapsed % 12;
        s.eclipseActive = cyclePos >= 8.5;
      }

      // Update drifting ambient sand dust
      for (const d of this.sandDust) {
        d.x += d.speed * dt;
        if (d.x > WORLD.width + 25) d.x = -25;
      }

      // Player Movement Input
      let mx = 0;
      let my = 0;
      if (this.keys["w"] || this.keys["arrowup"]) my -= 1;
      if (this.keys["s"] || this.keys["arrowdown"]) my += 1;
      if (this.keys["a"] || this.keys["arrowleft"]) mx -= 1;
      if (this.keys["d"] || this.keys["arrowright"]) mx += 1;

      if (mx === 0 && my === 0 && (this.touchDir.x !== 0 || this.touchDir.y !== 0)) {
        mx = this.touchDir.x;
        my = this.touchDir.y;
      }

      if (mx === 0 && my === 0 && this.pointerTarget) {
        const dx = this.pointerTarget.x - p.x;
        const dy = this.pointerTarget.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          mx = dx / dist;
          my = dy / dist;
        } else {
          this.pointerTarget = null;
        }
      }

      const len = Math.hypot(mx, my);
      if (len > 0) {
        mx /= len;
        my /= len;
        p.moving = true;
        if (Math.abs(mx) > 0.1) p.facing = mx >= 0 ? 1 : -1;
      } else {
        p.moving = false;
      }

      // Check Quicksand status
      let inQuicksand = false;
      for (const qs of lvl.quicksands) {
        if (Math.hypot(p.x - qs.x, p.y - qs.y) < qs.r) {
          inQuicksand = true;
          break;
        }
      }
      s.inQuicksand = inQuicksand;

      // Check Sand Gust corridors
      let gustForceX = 0;
      let gustForceY = 0;
      let inActiveGust = false;
      for (const g of lvl.sandGusts) {
        const state = this._getGustState(g, s.elapsed);
        if (state === "active" && p.x >= g.x && p.x <= g.x + g.w && p.y >= g.y && p.y <= g.y + g.h) {
          inActiveGust = true;
          gustForceX += g.dirX * 130;
          gustForceY += g.dirY * 130;
        }
      }

      // Check Sandstorms
      let stormForceX = 0;
      let stormDrainExtra = 0;
      let inSandstorm = false;
      let stormWarning = false;
      for (const st of (lvl.sandstorms || [])) {
        const info = this._getSandstormInfo(st, s.elapsed);
        if (info.status === "warning") {
          stormWarning = true;
        } else if (info.status === "active") {
          if (p.x >= info.x && p.x <= info.x + info.width) {
            inSandstorm = true;
            stormForceX += info.dir * 38;
            stormDrainExtra += info.waterDrainExtra || 2.0;
          }
        }
      }
      s.inSandstorm = inSandstorm;
      s.stormWarning = stormWarning;

      const speedMult = (inQuicksand ? 0.48 : 1.0) * (inSandstorm ? 0.82 : 1.0);
      const vx = mx * p.speed * speedMult + gustForceX + stormForceX;
      const vy = my * p.speed * speedMult + gustForceY;

      // Safety push if a shifting dune just rose onto the player
      this._resolveRisingDuneOverlap();

      // Sliding collision X then Y
      this._movePlayerWithCollision(vx * dt, vy * dt);

      if (p.moving) {
        p.walkCycle += dt * 10;
        p.stepAccum += dt;
        DN.Sound.step();
        if (p.stepAccum >= 0.22) {
          p.stepAccum = 0;
          this.footprints.push({ x: p.x, y: p.y + 8, alpha: 0.35 });
          if (this.footprints.length > 35) this.footprints.shift();
        }
      }

      // Fade footprints & particles
      for (let i = this.footprints.length - 1; i >= 0; i--) {
        this.footprints[i].alpha -= dt * 0.14;
        if (this.footprints[i].alpha <= 0) this.footprints.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 24 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      // Survival Resource (Water) Consumption
      let drain = p.moving ? lvl.waterDrainMove : lvl.waterDrainIdle;
      if (inQuicksand) drain *= 2.8;
      if (inActiveGust) drain += 7.5;
      if (inSandstorm) drain += stormDrainExtra;
      s.water = Math.max(0, s.water - drain * dt);

      if (s.water <= 25 && !this.lowWaterWarned) {
        this.lowWaterWarned = true;
        DN.Sound.resourceWarn();
        this._showFeedback("LOW WATER! Find an Oasis or hurry to the exit!", "danger");
      } else if (s.water > 35) {
        this.lowWaterWarned = false;
      }

      if (s.water <= 0) {
        this._triggerLose("You ran out of Water in the freezing desert night!");
        return;
      }

      // Oasis Refills
      for (let i = 0; i < lvl.oases.length; i++) {
        if (s.usedOases[i]) continue;
        const o = lvl.oases[i];
        if (Math.hypot(p.x - o.x, p.y - o.y) < 28) {
          s.usedOases[i] = true;
          s.water = Math.min(100, s.water + o.amount);
          s.score += 100;
          DN.Sound.oasis();
          this._spawnParticles(o.x, o.y, "#38bdf8", 16);
          this._spawnFloatingText(o.x, o.y - 16, `+${o.amount}% H2O`, "#38bdf8");
          this._showFeedback(`${o.label}: +${o.amount}% Water restored!`, "success");
        }
      }

      // Star Checkpoints
      for (let i = 0; i < lvl.stars.length; i++) {
        const star = lvl.stars[i];
        if (s.collectedStars[star.id]) continue;
        if (star.hiddenUntilSwitch && !s.activatedSwitches[star.hiddenUntilSwitch]) continue;

        if (Math.hypot(p.x - star.x, p.y - star.y) < 26) {
          if (i === s.nextStarIndex) {
            s.collectedStars[star.id] = true;
            s.nextStarIndex += 1;
            s.score += 250;
            DN.Sound.star();
            this._spawnParticles(star.x, star.y, "#00e5ff", 20);
            if (s.nextStarIndex >= lvl.stars.length) {
              this._showFeedback("All stars aligned! Head to the Destination Sanctuary!", "success");
            } else {
              this._showFeedback(`Star #${star.id} (${star.label}) activated!`, "success");
            }
          } else {
            this._showFeedback(`Follow the constellation in order! Reach Star #${s.nextStarIndex + 1} first.`, "info");
          }
        }
      }

      // False Stars (Wrong Route Penalty)
      if (s.falseStarCooldown <= 0) {
        for (const fs of lvl.falseStars) {
          if (Math.hypot(p.x - fs.x, p.y - fs.y) < 24) {
            s.falseStarCooldown = 2.6;
            s.water = Math.max(0, s.water - 18);
            s.score = Math.max(0, s.score - 50);
            DN.Sound.hit();
            this._spawnParticles(fs.x, fs.y, "#ef4444", 16);
            this._spawnFloatingText(fs.x, fs.y - 14, "-18% H2O", "#f87171");
            this._showFeedback("FALSE STAR! Wrong route drained 18% Water!", "danger");
            if (s.water <= 0) {
              this._triggerLose("A mirage false star drained your remaining Water!");
              return;
            }
            break;
          }
        }
      }

      // Hazards Update & Collision
      let nearHazard = false;
      for (const h of s.hazards) {
        const speedBonus = h.type === "stalker" && s.eclipseActive ? 1.32 : 1.0;
        const segLen = Math.max(1, Math.hypot(h.x2 - h.x1, h.y2 - h.y1));
        h.t += (h.dir * h.speed * speedBonus * dt) / segLen;
        if (h.t >= 1) { h.t = 1; h.dir = -1; }
        else if (h.t <= 0) { h.t = 0; h.dir = 1; }

        h.x = h.x1 + (h.x2 - h.x1) * h.t;
        h.y = h.y1 + (h.y2 - h.y1) * h.t;
        h.animPhase += dt * 9;

        const dist = Math.hypot(p.x - h.x, p.y - h.y);
        if (dist < 82) nearHazard = true;

        if (dist < p.r + h.r - 2 && p.invulnTimer <= 0) {
          const dmg = h.type === "stalker" ? 45 : 34;
          s.health = Math.max(0, s.health - dmg);
          if (h.type === "snake") s.water = Math.max(0, s.water - 10);
          p.invulnTimer = 1.25;
          s.shakeTimer = 0.25;
          DN.Sound.hit();
          this._spawnParticles(p.x, p.y, "#ef4444", 14);

          // Knockback slightly away from hazard
          const kDist = Math.max(1, dist);
          this._movePlayerWithCollision(((p.x - h.x) / kDist) * 24, ((p.y - h.y) / kDist) * 24);

          const label = h.type === "scorpion" ? "Desert Scorpion" : h.type === "snake" ? "Sidewinder Snake" : "Shadow Stalker";
          this._showFeedback(`Struck by ${label}! -${dmg} HP`, "danger");

          if (s.health <= 0) {
            this._triggerLose(`You were defeated by a nocturnal ${label}!`);
            return;
          }
          if (s.water <= 0) {
            this._triggerLose("A venomous bite drained your last Water!");
            return;
          }
        }
      }

      if (nearHazard) {
        DN.Sound.hazardWarn();
      }

      // Check Destination Win Condition
      const dest = lvl.destination;
      if (Math.hypot(p.x - dest.x, p.y - dest.y) < dest.r + 6) {
        if (s.nextStarIndex >= lvl.stars.length) {
          this._triggerWin();
          return;
        } else {
          this._showFeedback(`Activate all ${lvl.stars.length} navigation stars before entering ${dest.label}!`, "info");
        }
      }

      this._emitHud();
    }

    _getGustState(gust, elapsed) {
      const t = (elapsed + (gust.phase || 0)) % gust.period;
      if (t < gust.warnDur) return "warning";
      if (t < gust.warnDur + gust.activeDur) return "active";
      return "calm";
    }

    _getSandstormInfo(storm, elapsed) {
      const t = (elapsed + (storm.phase || 0)) % storm.period;
      if (t < storm.warnDur) {
        return { status: "warning", dir: storm.dir || 1, width: storm.width };
      }
      if (t < storm.warnDur + storm.activeDur) {
        const prog = (t - storm.warnDur) / storm.activeDur;
        const dir = storm.dir || 1;
        const startX = dir > 0 ? -storm.width : WORLD.width;
        const endX = dir > 0 ? WORLD.width : -storm.width;
        const x = startX + (endX - startX) * prog;
        return {
          status: "active",
          x,
          width: storm.width,
          dir,
          waterDrainExtra: storm.waterDrainExtra || 2.0
        };
      }
      return { status: "calm" };
    }

    _movePlayerWithCollision(dx, dy) {
      const p = this.state.player;
      const solids = this._getSolidRects();

      // X axis with gentle corner-slide assist
      p.x = DN.Utils.clamp(p.x + dx, 20, WORLD.width - 20);
      for (const rect of solids) {
        if (this._circleRectCollide(p.x, p.y, p.r, rect)) {
          p.x -= dx;
          const distTop = Math.abs(p.y - rect.y);
          const distBottom = Math.abs(p.y - (rect.y + rect.h));
          if (distTop < 12 && !this._collidesAny(p.x + dx, p.y - 2, p.r, solids)) {
            p.y = Math.max(WORLD.horizonY + 18, p.y - 2);
          } else if (distBottom < 12 && !this._collidesAny(p.x + dx, p.y + 2, p.r, solids)) {
            p.y = Math.min(WORLD.height - 20, p.y + 2);
          }
          break;
        }
      }

      // Y axis with gentle corner-slide assist
      p.y = DN.Utils.clamp(p.y + dy, WORLD.horizonY + 18, WORLD.height - 20);
      for (const rect of solids) {
        if (this._circleRectCollide(p.x, p.y, p.r, rect)) {
          p.y -= dy;
          const distLeft = Math.abs(p.x - rect.x);
          const distRight = Math.abs(p.x - (rect.x + rect.w));
          if (distLeft < 12 && !this._collidesAny(p.x - 2, p.y + dy, p.r, solids)) {
            p.x = Math.max(20, p.x - 2);
          } else if (distRight < 12 && !this._collidesAny(p.x + 2, p.y + dy, p.r, solids)) {
            p.x = Math.min(WORLD.width - 20, p.x + 2);
          }
          break;
        }
      }
    }

    _collidesAny(x, y, r, solids) {
      for (const rect of solids) {
        if (this._circleRectCollide(x, y, r, rect)) return true;
      }
      return false;
    }

    _getDuneState(dune, elapsed) {
      const t = (elapsed + (dune.phase || 0)) % dune.period;
      if (t < dune.warnDur) return "warning";
      if (t < dune.warnDur + dune.activeDur) return "raised";
      return "dormant";
    }

    _resolveRisingDuneOverlap() {
      const p = this.state.player;
      for (const dune of (this.level.shiftingDunes || [])) {
        if (this._getDuneState(dune, this.state.elapsed) !== "raised") continue;
        if (!this._circleRectCollide(p.x, p.y, p.r, dune)) continue;

        const dLeft = Math.abs(p.x - (dune.x - p.r - 2));
        const dRight = Math.abs(p.x - (dune.x + dune.w + p.r + 2));
        const dTop = Math.abs(p.y - (dune.y - p.r - 2));
        const dBottom = Math.abs(p.y - (dune.y + dune.h + p.r + 2));
        const min = Math.min(dLeft, dRight, dTop, dBottom);

        if (min === dLeft) p.x = Math.max(20, dune.x - p.r - 2);
        else if (min === dRight) p.x = Math.min(WORLD.width - 20, dune.x + dune.w + p.r + 2);
        else if (min === dTop) p.y = Math.max(WORLD.horizonY + 18, dune.y - p.r - 2);
        else p.y = Math.min(WORLD.height - 20, dune.y + dune.h + p.r + 2);
      }
    }

    _getSolidRects() {
      const arr = [...this.level.obstacles];
      for (const g of this.level.gates) {
        if (!this.state.openedGates[g.id]) arr.push(g);
      }
      for (const dune of (this.level.shiftingDunes || [])) {
        if (this._getDuneState(dune, this.state.elapsed) === "raised") {
          arr.push(dune);
        }
      }
      return arr;
    }

    _circleRectCollide(cx, cy, cr, rect) {
      return DN.Utils.circleRectCollide(cx, cy, cr, rect);
    }

    _triggerWin() {
      this.stop();
      const s = this.state;
      const timeBonus = Math.max(0, Math.round((180 - s.elapsed) * 5));
      const waterBonus = Math.round(s.water * 6);
      const healthBonus = Math.round(s.health * 3);
      const hintPenalty = s.hintsCount * 100;
      const finalScore = Math.max(250, s.score + 500 + timeBonus + waterBonus + healthBonus - hintPenalty);

      let starRating = 1;
      if (s.water >= 40 && s.health >= 60 && s.hintsCount <= 1) starRating = 3;
      else if (s.water >= 20 && s.hintsCount <= 2) starRating = 2;

      DN.Sound.win();
      if (this.callbacks.onWin) {
        this.callbacks.onWin({
          levelId: this.level.id,
          score: finalScore,
          time: s.elapsed,
          checkpoints: `${s.nextStarIndex} / ${this.level.stars.length}`,
          waterLeft: Math.round(s.water),
          hintsUsed: s.hintsCount,
          starRating
        });
      }
    }

    _triggerLose(reason) {
      this.stop();
      DN.Sound.lose();
      if (this.callbacks.onLose) {
        this.callbacks.onLose(reason);
      }
    }

    _emitHud() {
      if (!this.callbacks.onHudUpdate || !this.state) return;
      const s = this.state;
      const lvl = this.level;
      const p = s.player;

      let nearSwitch = false;
      for (const sw of lvl.switches) {
        if (!s.activatedSwitches[sw.id] && Math.hypot(p.x - sw.x, p.y - sw.y) <= 52) {
          nearSwitch = true;
          break;
        }
      }

      let envAlert = null;
      if (s.inSandstorm) envAlert = { text: "IN SANDSTORM!", tone: "danger" };
      else if (s.stormWarning) envAlert = { text: "STORM APPROACHING", tone: "warn" };
      else if (s.inQuicksand) envAlert = { text: "QUICKSAND: SLOWED", tone: "danger" };
      else if (s.eclipseActive) envAlert = { text: "SHADOW ECLIPSE", tone: "warn" };
      else if ((lvl.shiftingDunes || []).some((d) => this._getDuneState(d, s.elapsed) === "warning")) {
        envAlert = { text: "DUNES SHIFTING", tone: "warn" };
      }

      const obj = DN.getNextValidObjective(lvl, s);
      this.callbacks.onHudUpdate({
        score: s.score,
        elapsed: s.elapsed,
        timeLimit: lvl.timeLimit,
        health: Math.ceil(s.health),
        water: Math.ceil(s.water),
        starsDone: s.nextStarIndex,
        starsTotal: lvl.stars.length,
        objectiveText: obj.actionText,
        nearSwitch,
        envAlert,
        hintsLeft: 3 - s.hintsCount,
        hintsUsed: s.hintsUsed
      });
    }

    /* ==================== CANVAS RENDERING ==================== */
    render(timeSec) {
      const ctx = this.ctx;
      const lvl = this.level;
      const s = this.state;
      if (!lvl || !s) return;

      ctx.clearRect(0, 0, WORLD.width, WORLD.height);
      ctx.save();
      if (s.shakeTimer > 0) {
        const mag = 5 * (s.shakeTimer / 0.25);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // 1. Night Sky & Horizon
      this._drawNightSky(ctx, lvl, s, timeSec);

      // 2. Desert Terrain & Dunes
      this._drawDesertFloor(ctx, lvl, s, timeSec);

      // 3. Quicksand & Sand Gusts
      this._drawQuicksands(ctx, lvl, timeSec);
      this._drawSandGusts(ctx, lvl, s.elapsed, timeSec);

      // 4. Footprints & Oasis Springs
      this._drawFootprints(ctx);
      this._drawOases(ctx, lvl, s, timeSec);

      // 5. Constellation Lines & Star Checkpoints
      this._drawConstellationAndStars(ctx, lvl, s, timeSec);

      // 6. False Stars
      this._drawFalseStars(ctx, lvl, timeSec);

      // 7. Obstacles, Shifting Dunes, Gates & Switches
      this._drawShiftingDunes(ctx, lvl, s, timeSec);
      this._drawObstaclesAndGates(ctx, lvl, s, timeSec);
      this._drawSwitches(ctx, lvl, s, timeSec);

      // 8. Destination Sanctuary
      this._drawDestination(ctx, lvl, s, timeSec);

      // 9. Nocturnal Hazards
      this._drawHazards(ctx, s, timeSec);

      // 10. Player Character
      this._drawPlayer(ctx, s, timeSec);

      // 11. Sandstorm Front & Visibility Veil
      this._drawSandstorms(ctx, lvl, s, timeSec);

      // 12. Particles, Floating Resource Popups & Active Hint Overlay
      this._drawParticles(ctx);
      this._drawFloatingTexts(ctx);
      this._drawHintOverlay(ctx, s, timeSec);

      // Low Water Edge Vignette Warning
      if (s.water <= 25) {
        const pulse = 0.14 + 0.1 * Math.sin(timeSec * 6);
        ctx.strokeStyle = `rgba(239, 68, 68, ${pulse + 0.2})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, WORLD.horizonY + 5, WORLD.width - 10, WORLD.height - WORLD.horizonY - 10);
      }

      // 13. Shadow Eclipse Atmosphere (Levels 4 & 5)
      if (s.eclipseActive) {
        ctx.fillStyle = "rgba(8, 5, 22, 0.34)";
        ctx.fillRect(0, WORLD.horizonY, WORLD.width, WORLD.height - WORLD.horizonY);
        ctx.fillStyle = "rgba(232, 121, 249, 0.9)";
        ctx.font = "bold 12px Consolas, monospace";
        ctx.textAlign = "right";
        ctx.fillText("SHADOW ECLIPSE ACTIVE", WORLD.width - 14, WORLD.horizonY + 20);
      }
      ctx.restore();
    }

    _drawNightSky(ctx, lvl, s, t) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD.horizonY);
      skyGrad.addColorStop(0, lvl.skyTint[0]);
      skyGrad.addColorStop(1, lvl.skyTint[1]);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, WORLD.width, WORLD.horizonY);

      // Twinkling background stars
      for (const st of this.bgStars) {
        const alpha = 0.4 + 0.5 * Math.sin(t * st.speed + st.phase);
        ctx.fillStyle = `rgba(235, 245, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crescent Moon
      const moonX = 86;
      const moonY = 38;
      ctx.fillStyle = s.eclipseActive ? "#a855f7" : "#f6c945";
      ctx.beginPath();
      ctx.arc(moonX, moonY, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lvl.skyTint[0];
      ctx.beginPath();
      ctx.arc(moonX + 7, moonY - 4, 15, 0, Math.PI * 2);
      ctx.fill();

      // Sky Constellation Guide (mirrors the level's true star route in the night sky)
      const mapX = (wx) => 180 + (wx / WORLD.width) * 600;
      const mapY = (wy) => 14 + ((wy - WORLD.horizonY) / (WORLD.height - WORLD.horizonY)) * 58;

      ctx.save();
      ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      lvl.stars.forEach((st, idx) => {
        const sx = mapX(st.x);
        const sy = mapY(st.y);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
      ctx.restore();

      lvl.stars.forEach((st, idx) => {
        const sx = mapX(st.x);
        const sy = mapY(st.y);
        const done = Boolean(s.collectedStars[st.id]);
        const isNext = idx === s.nextStarIndex;
        if (isNext) {
          const skyPulse = 6 + Math.sin(t * 5) * 2;
          ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(sx, sy, skyPulse, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = done ? "#4ade80" : isNext ? "#00e5ff" : "rgba(235, 245, 255, 0.7)";
        ctx.beginPath();
        ctx.arc(sx, sy, isNext ? 3.8 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Distant Mountain Silhouettes (two layered ridges for depth)
      ctx.fillStyle = "#191336";
      ctx.beginPath();
      ctx.moveTo(0, WORLD.horizonY);
      const backPeaks = [0, 140, 260, 390, 510, 630, 750, 860, 960];
      const backHeights = [18, 46, 26, 48, 28, 44, 22, 46, 24];
      for (let i = 0; i < backPeaks.length; i++) {
        ctx.lineTo(backPeaks[i], WORLD.horizonY - backHeights[i]);
      }
      ctx.lineTo(WORLD.width, WORLD.horizonY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#120f29";
      ctx.beginPath();
      ctx.moveTo(0, WORLD.horizonY);
      const peaks = [0, 95, 190, 310, 420, 540, 660, 770, 880, 960];
      const heights = [24, 38, 18, 42, 22, 36, 16, 40, 25, 20];
      for (let i = 0; i < peaks.length; i++) {
        ctx.lineTo(peaks[i], WORLD.horizonY - heights[i]);
      }
      ctx.lineTo(WORLD.width, WORLD.horizonY);
      ctx.closePath();
      ctx.fill();

      // Subtle horizon glow
      const hGlow = ctx.createLinearGradient(0, WORLD.horizonY - 14, 0, WORLD.horizonY + 8);
      hGlow.addColorStop(0, "rgba(230, 126, 34, 0)");
      hGlow.addColorStop(0.5, "rgba(230, 126, 34, 0.22)");
      hGlow.addColorStop(1, "rgba(230, 126, 34, 0)");
      ctx.fillStyle = hGlow;
      ctx.fillRect(0, WORLD.horizonY - 14, WORLD.width, 22);

      // Horizon Glow Line
      ctx.strokeStyle = "rgba(230, 126, 34, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, WORLD.horizonY);
      ctx.lineTo(WORLD.width, WORLD.horizonY);
      ctx.stroke();
    }

    _drawDesertFloor(ctx, lvl, s, t) {
      const grad = ctx.createLinearGradient(0, WORLD.horizonY, 0, WORLD.height);
      grad.addColorStop(0, lvl.sandTint[0]);
      grad.addColorStop(1, lvl.sandTint[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, WORLD.horizonY, WORLD.width, WORLD.height - WORLD.horizonY);

      // Soft dune wave bands
      ctx.fillStyle = "rgba(235, 210, 173, 0.045)";
      for (let row = 0; row < 4; row++) {
        const baseY = 175 + row * 105;
        ctx.beginPath();
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= WORLD.width; x += 60) {
          const wave = Math.sin(x * 0.01 + row + t * 0.15) * 12;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(WORLD.width, baseY + 45);
        ctx.lineTo(0, baseY + 45);
        ctx.closePath();
        ctx.fill();
      }

      // Drifting sand streaks
      for (const d of this.sandDust) {
        ctx.strokeStyle = `rgba(235, 210, 173, ${d.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.len, d.y + 1.5);
        ctx.stroke();
      }

      // Click/Tap target indicator
      if (this.pointerTarget) {
        ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(this.pointerTarget.x, this.pointerTarget.y, 8 + Math.sin(t * 8) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    _drawQuicksands(ctx, lvl, t) {
      for (const qs of lvl.quicksands) {
        ctx.save();
        ctx.translate(qs.x, qs.y);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, qs.r);
        grad.addColorStop(0, "rgba(25, 14, 10, 0.85)");
        grad.addColorStop(0.7, "rgba(110, 72, 38, 0.55)");
        grad.addColorStop(1, "rgba(110, 72, 38, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, qs.r, 0, Math.PI * 2);
        ctx.fill();

        // Swirling rings
        ctx.strokeStyle = "rgba(235, 210, 173, 0.28)";
        ctx.lineWidth = 1.5;
        ctx.rotate(t * 1.4);
        ctx.beginPath();
        ctx.arc(0, 0, qs.r * 0.62, 0, Math.PI * 1.4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, qs.r * 0.34, Math.PI, Math.PI * 2.4);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawSandGusts(ctx, lvl, elapsed, t) {
      for (const g of lvl.sandGusts) {
        const state = this._getGustState(g, elapsed);
        if (state === "calm") continue;

        ctx.save();
        if (state === "warning") {
          const pulse = 0.16 + 0.12 * Math.sin(t * 14);
          ctx.fillStyle = `rgba(246, 201, 69, ${pulse})`;
          ctx.fillRect(g.x, g.y, g.w, g.h);
          ctx.strokeStyle = "rgba(246, 201, 69, 0.7)";
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(g.x, g.y, g.w, g.h);
          ctx.fillStyle = "#f6c945";
          ctx.font = "bold 11px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("WIND GUST WARNING!", g.x + g.w / 2, g.y + 18);
        } else {
          ctx.fillStyle = "rgba(230, 126, 34, 0.25)";
          ctx.fillRect(g.x, g.y, g.w, g.h);
          ctx.strokeStyle = "rgba(235, 210, 173, 0.65)";
          ctx.lineWidth = 2;
          for (let i = 0; i < 6; i++) {
            const offset = ((t * 180 + i * 35) % g.w);
            const sx = g.dirX < 0 ? g.x + g.w - offset : g.x + offset;
            const sy = g.y + 14 + (i * (g.h - 28)) / 5;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + (g.dirX !== 0 ? g.dirX * 22 : 12), sy + g.dirY * 14);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    _drawSandstorms(ctx, lvl, s, t) {
      const storms = lvl.sandstorms || [];
      if (!storms.length) return;
      const p = s.player;

      for (const st of storms) {
        const info = this._getSandstormInfo(st, s.elapsed);
        if (info.status === "warning") {
          const edgeX = info.dir > 0 ? 0 : WORLD.width - 42;
          const pulse = 0.22 + 0.16 * Math.sin(t * 10);
          ctx.save();
          ctx.fillStyle = `rgba(230, 126, 34, ${pulse})`;
          ctx.fillRect(edgeX, WORLD.horizonY, 42, WORLD.height - WORLD.horizonY);
          ctx.fillStyle = "#f6c945";
          ctx.font = "bold 12px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("SANDSTORM APPROACHING!", WORLD.width / 2, WORLD.horizonY + 22);
          ctx.restore();
        } else if (info.status === "active") {
          ctx.save();
          // Sweeping sandstorm wall
          const grad = ctx.createLinearGradient(info.x, 0, info.x + info.width, 0);
          grad.addColorStop(0, "rgba(180, 110, 52, 0)");
          grad.addColorStop(0.2, "rgba(180, 110, 52, 0.55)");
          grad.addColorStop(0.8, "rgba(165, 98, 45, 0.58)");
          grad.addColorStop(1, "rgba(180, 110, 52, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(info.x, WORLD.horizonY, info.width, WORLD.height - WORLD.horizonY);

          // Swirling dust streaks inside storm front
          ctx.strokeStyle = "rgba(235, 210, 173, 0.45)";
          ctx.lineWidth = 2;
          for (let i = 0; i < 16; i++) {
            const sy = WORLD.horizonY + 20 + ((i * 29 + t * 50) % (WORLD.height - WORLD.horizonY - 35));
            const sx = info.x + ((i * 53 + t * 240 * info.dir) % info.width + info.width) % info.width;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + info.dir * 26, sy + Math.sin(t * 6 + i) * 5);
            ctx.stroke();
          }

          // When storm covers the player, sharply reduce distant desert visibility around lantern
          if (s.inSandstorm) {
            const veil = ctx.createRadialGradient(p.x, p.y, 70, p.x, p.y, 155);
            veil.addColorStop(0, "rgba(92, 56, 32, 0)");
            veil.addColorStop(0.65, "rgba(86, 52, 28, 0.62)");
            veil.addColorStop(1, "rgba(66, 38, 22, 0.88)");
            ctx.fillStyle = veil;
            ctx.fillRect(0, WORLD.horizonY, WORLD.width, WORLD.height - WORLD.horizonY);

            ctx.fillStyle = "#f6c945";
            ctx.font = "bold 12px Segoe UI, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("LOW VISIBILITY — FOLLOW LANTERN & SKY STARS", WORLD.width / 2, WORLD.horizonY + 22);
          }
          ctx.restore();
        }
      }
    }

    _drawFootprints(ctx) {
      for (const fp of this.footprints) {
        ctx.fillStyle = `rgba(18, 10, 6, ${fp.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, 3, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawOases(ctx, lvl, s, t) {
      lvl.oases.forEach((o, idx) => {
        const used = Boolean(s.usedOases[idx]);
        ctx.save();
        ctx.translate(o.x, o.y);

        // Basin
        ctx.fillStyle = used ? "#2b3648" : "#0284c7";
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!used) {
          const ripple = 16 + Math.sin(t * 4) * 3;
          ctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, ripple + 4, ripple * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = "#e0f2fe";
          ctx.font = "bold 11px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("OASIS +H2O", 0, -21);
        } else {
          ctx.fillStyle = "#94a3b8";
          ctx.font = "10px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("USED", 0, -20);
        }
        ctx.restore();
      });
    }

    _drawConstellationAndStars(ctx, lvl, s, t) {
      const p = s.player;

      // Constellation lines between collected stars
      const collectedList = lvl.stars.filter((st) => s.collectedStars[st.id]);
      if (collectedList.length >= 2) {
        ctx.save();
        ctx.strokeStyle = "rgba(0, 229, 255, 0.75)";
        ctx.lineWidth = 2.5;
        ctx.shadowColor = "#00e5ff";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        collectedList.forEach((st, i) => {
          if (i === 0) ctx.moveTo(st.x, st.y);
          else ctx.lineTo(st.x, st.y);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Guided route dotted line for Level 1 (or from last star to next star)
      const nextStar = lvl.stars[s.nextStarIndex];
      if (lvl.guidedRoute && nextStar) {
        const from = s.nextStarIndex > 0 ? lvl.stars[s.nextStarIndex - 1] : p;
        ctx.save();
        ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(nextStar.x, nextStar.y);
        ctx.stroke();
        ctx.restore();
      }

      // Draw each Star Checkpoint
      lvl.stars.forEach((st, idx) => {
        if (st.hiddenUntilSwitch && !s.activatedSwitches[st.hiddenUntilSwitch]) {
          // Faint mystical outline hinting something is missing
          ctx.strokeStyle = "rgba(168, 85, 247, 0.25)";
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.arc(st.x, st.y, 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          return;
        }

        const done = Boolean(s.collectedStars[st.id]);
        const isNext = idx === s.nextStarIndex;
        const dist = Math.hypot(p.x - st.x, p.y - st.y);

        // Obscured haze in Levels 3 & 5
        let alpha = 1;
        if (st.obscured && !done) {
          alpha = dist < 200 ? 1 : 0.28;
        }
        if (s.eclipseActive && !done) {
          alpha *= 0.45;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(st.x, st.y);

        // Glow aura
        const pulse = isNext ? 24 + Math.sin(t * 5) * 4 : 15;
        const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, pulse);
        if (done) {
          aura.addColorStop(0, "rgba(74, 222, 128, 0.7)");
          aura.addColorStop(1, "rgba(74, 222, 128, 0)");
        } else {
          aura.addColorStop(0, "rgba(0, 229, 255, 0.85)");
          aura.addColorStop(1, "rgba(0, 229, 255, 0)");
        }
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.fill();

        // Active target rotating navigation ring
        if (isNext && !done) {
          ctx.save();
          ctx.rotate(t * 1.8);
          ctx.strokeStyle = "rgba(0, 229, 255, 0.75)";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, 19, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 5-point star shape
        this._drawStarShape(ctx, 0, 0, 5, isNext ? 13 : 10, 5, done ? "#4ade80" : "#00e5ff", "#ffffff");

        // Number tag + active label
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(done ? `✓ ${st.id}` : isNext ? `★ ${st.id}` : `${st.id}`, 0, -18);
        ctx.restore();
      });
    }

    _drawFalseStars(ctx, lvl, t) {
      for (const fs of lvl.falseStars) {
        ctx.save();
        ctx.translate(fs.x, fs.y);
        const pulse = 13 + Math.sin(t * 4) * 2;
        const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, pulse);
        aura.addColorStop(0, "rgba(239, 68, 68, 0.5)");
        aura.addColorStop(1, "rgba(239, 68, 68, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.fill();

        this._drawStarShape(ctx, 0, 0, 5, 9, 4, "#f97316", "#fca5a5");
        ctx.restore();
      }
    }

    _drawStarShape(ctx, cx, cy, spikes, outerR, innerR, fill, stroke) {
      let rot = (Math.PI / 2) * 3;
      const step = Math.PI / spikes;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerR);
      for (let i = 0; i < spikes; i++) {
        ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
        rot += step;
        ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
        rot += step;
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    _drawShiftingDunes(ctx, lvl, s, t) {
      for (const dune of (lvl.shiftingDunes || [])) {
        const state = this._getDuneState(dune, s.elapsed);
        ctx.save();
        if (state === "dormant") {
          ctx.strokeStyle = "rgba(212, 163, 115, 0.3)";
          ctx.setLineDash([4, 5]);
          ctx.strokeRect(dune.x, dune.y, dune.w, dune.h);
          ctx.fillStyle = "rgba(235, 210, 173, 0.45)";
          ctx.font = "10px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("LOW SAND", dune.x + dune.w / 2, dune.y + dune.h / 2 + 3);
        } else if (state === "warning") {
          const pulse = 0.22 + 0.18 * Math.sin(t * 14);
          ctx.fillStyle = `rgba(246, 201, 69, ${pulse})`;
          ctx.fillRect(dune.x, dune.y, dune.w, dune.h);
          ctx.strokeStyle = "#f6c945";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(dune.x, dune.y, dune.w, dune.h);
          ctx.fillStyle = "#f6c945";
          ctx.font = "bold 10px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("RISING!", dune.x + dune.w / 2, dune.y + dune.h / 2 + 3);
        } else {
          ctx.fillStyle = "#8a5a32";
          ctx.strokeStyle = "#ebd2ad";
          ctx.lineWidth = 2;
          ctx.beginPath();
          if (typeof ctx.roundRect === "function") {
            ctx.roundRect(dune.x, dune.y, dune.w, dune.h, 8);
          } else {
            ctx.rect(dune.x, dune.y, dune.w, dune.h);
          }
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#fef3c7";
          ctx.font = "bold 10px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("DUNE", dune.x + dune.w / 2, dune.y + dune.h / 2 + 3);
        }
        ctx.restore();
      }
    }

    _drawObstaclesAndGates(ctx, lvl, s) {
      // Static Rocky Formations with drop shadow & ridge detail
      for (const obs of lvl.obstacles) {
        ctx.save();
        ctx.fillStyle = "rgba(6, 8, 18, 0.42)";
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(obs.x + 4, obs.y + 6, obs.w, obs.h, 8);
        } else {
          ctx.rect(obs.x + 4, obs.y + 6, obs.w, obs.h);
        }
        ctx.fill();

        ctx.fillStyle = "#2b2238";
        ctx.strokeStyle = "#67537d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
        } else {
          ctx.rect(obs.x, obs.y, obs.w, obs.h);
        }
        ctx.fill();
        ctx.stroke();

        // Top ridge highlight & rock crack accent
        ctx.fillStyle = "rgba(235, 210, 173, 0.14)";
        ctx.fillRect(obs.x + 5, obs.y + 4, obs.w - 10, 5);
        ctx.strokeStyle = "rgba(15, 10, 26, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(obs.x + obs.w * 0.25, obs.y + obs.h * 0.45);
        ctx.lineTo(obs.x + obs.w * 0.55, obs.y + obs.h * 0.55);
        ctx.lineTo(obs.x + obs.w * 0.72, obs.y + obs.h * 0.38);
        ctx.stroke();
        ctx.restore();
      }

      // Sand Gates
      for (const g of lvl.gates) {
        const open = Boolean(s.openedGates[g.id]);
        ctx.save();
        if (open) {
          ctx.strokeStyle = "rgba(74, 222, 128, 0.45)";
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(g.x, g.y, g.w, g.h);
          ctx.fillStyle = "rgba(74, 222, 128, 0.85)";
          ctx.font = "bold 10px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("OPEN", g.x + g.w / 2, g.y + g.h / 2);
        } else {
          ctx.fillStyle = "#6b3b1e";
          ctx.strokeStyle = "#f6c945";
          ctx.lineWidth = 2;
          ctx.fillRect(g.x, g.y, g.w, g.h);
          ctx.strokeRect(g.x, g.y, g.w, g.h);
          ctx.fillStyle = "#f6c945";
          ctx.font = "bold 10px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("LOCKED", g.x + g.w / 2, g.y + g.h / 2 + 3);
        }
        ctx.restore();
      }
    }

    _drawSwitches(ctx, lvl, s, t) {
      const p = s.player;
      for (const sw of lvl.switches) {
        const active = Boolean(s.activatedSwitches[sw.id]);
        const near = Math.hypot(p.x - sw.x, p.y - sw.y) <= 52;
        ctx.save();
        ctx.translate(sw.x, sw.y);

        if (!active && near) {
          ctx.strokeStyle = "rgba(0, 229, 255, 0.45)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, 52, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Pedestal base
        ctx.fillStyle = active ? "#14532d" : "#3b2c54";
        ctx.strokeStyle = active ? "#4ade80" : near ? "#00e5ff" : "#f6c945";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner rune
        ctx.fillStyle = active ? "#4ade80" : "#f6c945";
        ctx.beginPath();
        ctx.rotate(active ? 0 : t * 1.5);
        ctx.fillRect(-5, -5, 10, 10);
        ctx.restore();

        ctx.fillStyle = active ? "#4ade80" : "#f6c945";
        ctx.font = "bold 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(active ? "ACTIVATED" : near ? "[E] ACTIVATE" : sw.label, sw.x, sw.y - 22);
      }
    }

    _drawDestination(ctx, lvl, s, t) {
      const d = lvl.destination;
      const unlocked = s.nextStarIndex >= lvl.stars.length;

      ctx.save();
      ctx.translate(d.x, d.y);

      const glowR = d.r + 10 + Math.sin(t * 4) * 3;
      const grad = ctx.createRadialGradient(0, 0, 5, 0, 0, glowR);
      if (unlocked) {
        grad.addColorStop(0, "rgba(246, 201, 69, 0.85)");
        grad.addColorStop(1, "rgba(246, 201, 69, 0)");
      } else {
        grad.addColorStop(0, "rgba(148, 163, 184, 0.35)");
        grad.addColorStop(1, "rgba(148, 163, 184, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Sanctuary ring / Final Oasis pool
      if (d.isFinalOasis) {
        ctx.fillStyle = unlocked ? "rgba(14, 165, 233, 0.55)" : "rgba(71, 85, 105, 0.35)";
        ctx.beginPath();
        ctx.ellipse(0, 4, d.r + 2, d.r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();

        // Twin stylized palm fronds on rim
        ctx.strokeStyle = unlocked ? "#4ade80" : "#64748b";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-16, 4); ctx.quadraticCurveTo(-24, -14, -12, -20);
        ctx.moveTo(16, 4); ctx.quadraticCurveTo(24, -14, 12, -20);
        ctx.stroke();
      }

      ctx.strokeStyle = unlocked ? "#f6c945" : "#64748b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, d.r - 4, 0, Math.PI * 2);
      ctx.stroke();

      // Flag / beacon icon
      ctx.fillStyle = unlocked ? "#f6c945" : "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(0, -11);
      ctx.lineTo(6, 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = unlocked ? "#f6c945" : "#cbd5e1";
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(d.label.toUpperCase(), 0, -d.r - 6);
      ctx.restore();
    }

    _drawHazards(ctx, s, t) {
      const p = s.player;
      for (const h of s.hazards) {
        // Subtle patrol track indicator
        ctx.save();
        ctx.strokeStyle = "rgba(239, 68, 68, 0.14)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(h.x1, h.y1);
        ctx.lineTo(h.x2, h.y2);
        ctx.stroke();
        ctx.restore();

        const dist = Math.hypot(p.x - h.x, p.y - h.y);
        const warning = dist < 85;

        ctx.save();
        ctx.translate(h.x, h.y);

        if (warning) {
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.45 + 0.35 * Math.sin(t * 14)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, h.r + 10, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = "#ef4444";
          ctx.font = "bold 13px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("!", 0, -h.r - 12);
        }

        if (h.type === "scorpion") {
          ctx.fillStyle = "#b91c1c";
          ctx.beginPath();
          ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          // Pincers & curved stinger
          ctx.strokeStyle = "#f87171";
          ctx.lineWidth = 2.2;
          const wiggle = Math.sin(h.animPhase) * 2.5;
          ctx.beginPath();
          ctx.moveTo(8, -4); ctx.lineTo(15, -8 + wiggle);
          ctx.moveTo(8, 4); ctx.lineTo(15, 8 - wiggle);
          ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-16, -10, -7, -14);
          ctx.stroke();
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.arc(-7, -14, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (h.type === "snake") {
          ctx.strokeStyle = "#84cc16";
          ctx.lineWidth = 5;
          ctx.lineCap = "round";
          ctx.beginPath();
          for (let seg = -12; seg <= 12; seg += 4) {
            const sy = Math.sin(h.animPhase + seg * 0.35) * 4.5;
            if (seg === -12) ctx.moveTo(seg, sy);
            else ctx.lineTo(seg, sy);
          }
          ctx.stroke();
          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.arc(12, Math.sin(h.animPhase + 4) * 4, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Shadow Stalker
          const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
          glow.addColorStop(0, "rgba(192, 38, 211, 0.9)");
          glow.addColorStop(1, "rgba(15, 5, 30, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#1e1033";
          ctx.strokeStyle = "#e879f9";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Glowing eyes
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(-5, -3, 3, 3);
          ctx.fillRect(2, -3, 3, 3);
        }

        ctx.restore();
      }
    }

    _drawPlayer(ctx, s, t) {
      const p = s.player;
      if (p.invulnTimer > 0 && Math.floor(t * 14) % 2 === 0) {
        return; // Brief damage blink
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      const bob = p.moving ? Math.sin(p.walkCycle) * 2.5 : 0;

      // Shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 12, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lantern soft light aura
      const light = ctx.createRadialGradient(p.facing * 9, -2 + bob, 2, p.facing * 9, -2 + bob, 32);
      light.addColorStop(0, "rgba(0, 229, 255, 0.35)");
      light.addColorStop(1, "rgba(0, 229, 255, 0)");
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(p.facing * 9, -2 + bob, 32, 0, Math.PI * 2);
      ctx.fill();

      // Fluttering scarf behind traveler when moving
      const scarfWave = p.moving ? Math.sin(t * 14) * 3 : 0;
      ctx.strokeStyle = "#f6c945";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-p.facing * 4, -3 + bob);
      ctx.quadraticCurveTo(-p.facing * 12, -1 + scarfWave, -p.facing * 17, 4 + scarfWave);
      ctx.stroke();

      // Traveler cloak
      ctx.fillStyle = "#e67e22";
      ctx.beginPath();
      ctx.moveTo(-10, 10 + bob * 0.4);
      ctx.lineTo(-6, -6 + bob);
      ctx.lineTo(6, -6 + bob);
      ctx.lineTo(10, 10 + bob * 0.4);
      ctx.closePath();
      ctx.fill();

      // Head / Hood
      ctx.fillStyle = "#ebd2ad";
      ctx.beginPath();
      ctx.arc(0, -8 + bob, 7, 0, Math.PI * 2);
      ctx.fill();

      // Cyan Lantern
      ctx.fillStyle = "#00e5ff";
      ctx.beginPath();
      ctx.arc(p.facing * 10, 0 + bob, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawParticles(ctx) {
      for (const pt of this.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    _drawFloatingTexts(ctx) {
      ctx.save();
      ctx.font = "bold 13px Consolas, monospace";
      ctx.textAlign = "center";
      for (const ft of this.floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.restore();
    }

    _drawHintOverlay(ctx, s, t) {
      if (!s.activeHint || !s.activeHint.target) return;
      const target = s.activeHint.target;
      const p = s.player;

      // Pulsing highlight ring on target
      ctx.save();
      const ringR = 24 + Math.sin(t * 7) * 5;
      ctx.strokeStyle = s.activeHint.showArrow ? "#f6c945" : "#00e5ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(target.x, target.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      if (s.activeHint.showArrow) {
        // Golden guidance arrow near player pointing directly toward target
        const angle = Math.atan2(target.y - p.y, target.x - p.x);
        const dist = Math.hypot(target.x - p.x, target.y - p.y);
        if (dist > 38) {
          const ax = p.x + Math.cos(angle) * 34;
          const ay = p.y + Math.sin(angle) * 34;
          ctx.translate(ax, ay);
          ctx.rotate(angle);
          ctx.fillStyle = "#f6c945";
          ctx.strokeStyle = "#140c04";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(-6, -8);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-6, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    destroy() {
      this.stop();
      global.removeEventListener("keydown", this._onKeyDown);
      global.removeEventListener("keyup", this._onKeyUp);
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
      this.canvas.removeEventListener("pointermove", this._onPointerMove);
      global.removeEventListener("pointerup", this._onPointerUp);
    }
  }

  /**
   * Static mini-map / illustration preview renderer for Level Selection & How to Play cards.
   */
  function renderLevelPreview(canvas, level) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const sx = w / WORLD.width;
    const sy = h / WORLD.height;

    const skyH = Math.round(WORLD.horizonY * sy);
    const sky = ctx.createLinearGradient(0, 0, 0, skyH);
    sky.addColorStop(0, level.skyTint[0]);
    sky.addColorStop(1, level.skyTint[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, skyH);

    const floor = ctx.createLinearGradient(0, skyH, 0, h);
    floor.addColorStop(0, level.sandTint[0]);
    floor.addColorStop(1, level.sandTint[1]);
    ctx.fillStyle = floor;
    ctx.fillRect(0, skyH, w, h - skyH);

    // Moon
    ctx.fillStyle = "#f6c945";
    ctx.beginPath();
    ctx.arc(w * 0.1, skyH * 0.5, 5, 0, Math.PI * 2);
    ctx.fill();

    // Obstacles & Gates
    ctx.fillStyle = "#2b2238";
    for (const obs of level.obstacles) {
      ctx.fillRect(obs.x * sx, obs.y * sy, obs.w * sx, obs.h * sy);
    }
    ctx.fillStyle = "#92400e";
    for (const g of (level.gates || [])) {
      ctx.fillRect(g.x * sx, g.y * sy, g.w * sx, g.h * sy);
    }

    // Shifting Dunes preview
    ctx.fillStyle = "rgba(217, 119, 6, 0.55)";
    for (const sd of (level.shiftingDunes || [])) {
      ctx.fillRect(sd.x * sx, sd.y * sy, sd.w * sx, sd.h * sy);
    }

    // Sandstorm haze preview
    if (level.sandstorms && level.sandstorms.length > 0) {
      const stormGrad = ctx.createLinearGradient(w * 0.25, 0, w * 0.65, 0);
      stormGrad.addColorStop(0, "rgba(180, 110, 52, 0)");
      stormGrad.addColorStop(0.5, "rgba(180, 110, 52, 0.45)");
      stormGrad.addColorStop(1, "rgba(180, 110, 52, 0)");
      ctx.fillStyle = stormGrad;
      ctx.fillRect(0, skyH, w, h - skyH);
    }

    // Quicksand
    ctx.fillStyle = "rgba(25, 14, 10, 0.7)";
    for (const qs of level.quicksands) {
      ctx.beginPath();
      ctx.arc(qs.x * sx, qs.y * sy, qs.r * sx, 0, Math.PI * 2);
      ctx.fill();
    }

    // Constellation preview line
    ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    level.stars.forEach((st, i) => {
      if (i === 0) ctx.moveTo(st.x * sx, st.y * sy);
      else ctx.lineTo(st.x * sx, st.y * sy);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Stars
    for (const st of level.stars) {
      ctx.fillStyle = st.hiddenUntilSwitch ? "#c084fc" : "#00e5ff";
      ctx.beginPath();
      ctx.arc(st.x * sx, st.y * sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Destination
    ctx.fillStyle = "#f6c945";
    ctx.beginPath();
    ctx.arc(level.destination.x * sx, level.destination.y * sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  DN.DesertGame = DesertGame;
  DN.renderLevelPreview = renderLevelPreview;
})(window);

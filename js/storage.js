/**
 * storage.js — Progress & Settings Persistence via localStorage
 * Handles strict sequential level unlocking (Level 1 unlocked initially),
 * completed levels, best scores, best completion times, and sound mute state.
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "desert_night_save_v1";

  function createDefaultState() {
    return {
      unlockedLevel: 1,
      completedLevels: {}, // { 1: true, ... }
      bestScores: {},      // { 1: 1250, ... }
      bestTimes: {},       // { 1: 38.4, ... } in seconds
      soundEnabled: true
    };
  }

  function loadProgress() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const completed = parsed.completedLevels && typeof parsed.completedLevels === "object" ? parsed.completedLevels : {};

      // Enforce strict sequential unlocking based on completed levels
      let sequentialUnlocked = 1;
      for (let i = 1; i < 5; i++) {
        if (completed[i]) sequentialUnlocked = i + 1;
        else break;
      }

      return {
        unlockedLevel: sequentialUnlocked,
        completedLevels: completed,
        bestScores: parsed.bestScores && typeof parsed.bestScores === "object" ? parsed.bestScores : {},
        bestTimes: parsed.bestTimes && typeof parsed.bestTimes === "object" ? parsed.bestTimes : {},
        soundEnabled: parsed.soundEnabled !== undefined ? Boolean(parsed.soundEnabled) : true
      };
    } catch (err) {
      return createDefaultState();
    }
  }

  function saveProgress(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      // Ignore storage quota or private-mode errors gracefully
    }
  }

  const Storage = {
    getState() {
      return loadProgress();
    },

    isLevelUnlocked(levelId) {
      const state = loadProgress();
      return levelId <= state.unlockedLevel;
    },

    isLevelCompleted(levelId) {
      const state = loadProgress();
      return Boolean(state.completedLevels[levelId]);
    },

    getHighestLevel() {
      return loadProgress().unlockedLevel;
    },

    getBestScore(levelId) {
      return loadProgress().bestScores[levelId] || 0;
    },

    getBestTime(levelId) {
      const t = loadProgress().bestTimes[levelId];
      return typeof t === "number" ? t : null;
    },

    /**
     * Records a successful level completion and unlocks the next level sequentially.
     */
    recordLevelWin(levelId, score, timeSec) {
      const state = loadProgress();
      state.completedLevels[levelId] = true;

      if (levelId >= state.unlockedLevel && levelId < 5) {
        state.unlockedLevel = levelId + 1;
      }

      if (!state.bestScores[levelId] || score > state.bestScores[levelId]) {
        state.bestScores[levelId] = score;
      }

      if (state.bestTimes[levelId] === undefined || timeSec < state.bestTimes[levelId]) {
        state.bestTimes[levelId] = Number(timeSec.toFixed(1));
      }

      saveProgress(state);
      return state;
    },

    getTotalBestScore() {
      const state = loadProgress();
      let total = 0;
      for (let i = 1; i <= 5; i++) {
        total += state.bestScores[i] || 0;
      }
      return total;
    },

    getTotalBestTime() {
      const state = loadProgress();
      let total = 0;
      for (let i = 1; i <= 5; i++) {
        total += state.bestTimes[i] || 0;
      }
      return total;
    },

    isSoundEnabled() {
      return loadProgress().soundEnabled;
    },

    setSoundEnabled(enabled) {
      const state = loadProgress();
      state.soundEnabled = Boolean(enabled);
      saveProgress(state);
    },

    resetProgress() {
      const sound = this.isSoundEnabled();
      const fresh = createDefaultState();
      fresh.soundEnabled = sound;
      saveProgress(fresh);
      return fresh;
    }
  };

  global.DesertNight = global.DesertNight || {};
  global.DesertNight.Storage = Storage;
})(window);

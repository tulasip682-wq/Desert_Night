/**
 * utils.js — Shared World Constants, Geometry Helpers & Formatters
 */
(function (global) {
  "use strict";

  const WORLD = {
    width: 960,
    height: 580,
    horizonY: 95
  };

  const Utils = {
    clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    },

    distance(ax, ay, bx, by) {
      return Math.hypot(bx - ax, by - ay);
    },

    circleRectCollide(cx, cy, cr, rect) {
      const nearX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
      const nearY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
      const dx = cx - nearX;
      const dy = cy - nearY;
      return dx * dx + dy * dy < cr * cr;
    },

    getCompassDirection(fromX, fromY, toX, toY) {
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
    },

    formatTime(sec) {
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
    }
  };

  global.DesertNight = global.DesertNight || {};
  global.DesertNight.WORLD = WORLD;
  global.DesertNight.Utils = Utils;
})(window);

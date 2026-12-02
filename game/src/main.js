// ---------- Boot & main loop ----------
// NEON BREAKER entry point: wires input to the world, builds the first
// level, and runs the requestAnimationFrame loop (update, then draw).

import { canvas, draw } from './render.js';
import { initInput } from './input.js';
import {
  buildLevel, resetBallAndPaddle, update, primaryAction, togglePause,
  state as nbState, score as nbScore, lives as nbLives, level as nbLevel
} from './world.js';
import { toggleMute } from './audio.js';

initInput(canvas, { primaryAction, togglePause, toggleMute });

buildLevel(0);
resetBallAndPaddle();

// Test hook: lets automated checks read live game state from the page.
window.__nb = {
  get state() { return nbState; },
  get score() { return nbScore; },
  get lives() { return nbLives; },
  get level() { return nbLevel; }
};

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

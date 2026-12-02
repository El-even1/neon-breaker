// ---------- Input ----------
// Keyboard state, mouse position, and every DOM event listener.
// Game reactions (start/launch, pause, mute) arrive as callbacks via
// initInput(), so this module never imports the game world.

import { W } from './config.js';
import { ensureAudio } from './audio.js';

export const keys = {};
export let mouseX = null;

export function initInput(canvas, actions) {
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = (e.clientX - r.left) * (W / r.width);
  });
  canvas.addEventListener('mouseleave', () => { mouseX = null; });
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    handleKeyPress(e.code, actions);
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  canvas.addEventListener('mousedown', () => { ensureAudio(); actions.primaryAction(); });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault(); ensureAudio();
    const r = canvas.getBoundingClientRect();
    mouseX = (e.touches[0].clientX - r.left) * (W / r.width);
    actions.primaryAction();
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    mouseX = (e.touches[0].clientX - r.left) * (W / r.width);
  }, { passive: false });
}

function handleKeyPress(code, actions) {
  ensureAudio();
  if (code === 'KeyM') { actions.toggleMute(); return; }
  if (code === 'KeyP') { actions.togglePause(); return; }
  if (code === 'Space' || code === 'Enter') actions.primaryAction();
}

// ---------- Audio (WebAudio bleeps, no files) ----------
// The whole sound engine: a lazily-created AudioContext, a tiny beep
// synth, the named sound effects, and the mute flag.

let audioCtx = null;
let muted = false;

export function ensureAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; }

function beep(freq, dur, type, vol, slideTo) {
  if (muted || !audioCtx) return;
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol || 0.05, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  paddle:  () => beep(220, 0.06, 'square', 0.05),
  wall:    () => beep(180, 0.05, 'square', 0.04),
  brick:   () => beep(520, 0.07, 'square', 0.05, 760),
  crack:   () => beep(300, 0.05, 'sawtooth', 0.04),
  power:   () => { beep(660, 0.09, 'sine', 0.07); setTimeout(() => beep(990, 0.12, 'sine', 0.07), 70); },
  lose:    () => beep(320, 0.45, 'sawtooth', 0.07, 60),
  launch:  () => beep(440, 0.08, 'square', 0.05, 660),
  level:   () => { beep(523, 0.1, 'square', 0.06); setTimeout(() => beep(784, 0.14, 'square', 0.06), 100); },
  over:    () => { beep(392, 0.18, 'triangle', 0.07); setTimeout(() => beep(262, 0.3, 'triangle', 0.07), 160); }
};

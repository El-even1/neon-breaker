// ---------- Constants ----------
// Playfield geometry, speeds, timings and colour tables for NEON BREAKER.
// Pure data: nothing here touches the DOM, audio or game state.

export const W = 960, H = 640;
export const WALL = 14;                    // side wall thickness (playfield inset)
export const TOP_HUD = 64;                 // HUD band height at top
export const PADDLE_Y = H - 42;
export const PADDLE_H = 14;
export const PADDLE_W_NORMAL = 116;
export const PADDLE_W_WIDE = 184;
export const BALL_R = 8;
export const BASE_BALL_SPEED = 430;
export const MAX_BOUNCE_ANGLE = Math.PI * 0.38;  // ~68 degrees from vertical
export const BRICK_TOP = 118;
export const BRICK_GAP = 5;
export const BRICK_H = 24;
export const POWER_FALL_SPEED = 165;
export const WIDE_DURATION = 12000;        // ms
export const SLOW_DURATION = 9000;         // ms
export const HS_KEY = 'neonBreakerHighScore';

// Brick colours by remaining hit points.
export const HP_COLORS = {
  1: { fill: '#00e5ff', glow: '#00e5ff', dark: '#065a66' },  // cyan
  2: { fill: '#ff00c8', glow: '#ff00c8', dark: '#66004f' },  // magenta
  3: { fill: '#ffe600', glow: '#ffe600', dark: '#665c00' }   // yellow
};

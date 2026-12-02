// ---------- Game world ----------
// All mutable game state and every rule that changes it: level layouts,
// the paddle / balls / bricks / particles / power-ups, the per-frame
// update (movement, collisions, scoring) and the state transitions
// behind the player's primary action and the pause key.
// Nothing here draws; render.js reads this state each frame.

import {
  W, H, WALL, TOP_HUD, PADDLE_Y, PADDLE_H, PADDLE_W_NORMAL, PADDLE_W_WIDE,
  BALL_R, BASE_BALL_SPEED, MAX_BOUNCE_ANGLE, BRICK_TOP, BRICK_GAP, BRICK_H,
  POWER_FALL_SPEED, WIDE_DURATION, SLOW_DURATION, HS_KEY, HP_COLORS
} from './config.js';
import { sfx } from './audio.js';
import { keys, mouseX } from './input.js';

// ---------- Background starfield ----------
export const stars = [];
for (let i = 0; i < 110; i++) {
  stars.push({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.6 + 0.3,
    s: Math.random() * 22 + 6,          // fall speed px/s
    tw: Math.random() * Math.PI * 2     // twinkle phase
  });
}

// ---------- Particles ----------
export let particles = [];
export function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 300;
    particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      life: 1,
      decay: 1.4 + Math.random() * 1.6,
      size: 2 + Math.random() * 3.5,
      color
    });
  }
}
function updateParticles(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 340 * dt;                   // gravity
    p.life -= p.decay * dt;
  }
  particles = particles.filter(p => p.life > 0);
}

// ---------- Bricks & levels ----------
// Layout chars: '.' empty, digits = hit points (1..3)
const LAYOUTS = [
  [
    '..........',
    '.11111111.',
    '.12222221.',
    '.12333321.',
    '.12222221.',
    '.11111111.',
    '..........'
  ],
  [
    '1..1..1..1',
    '.2..22..2.',
    '..3....3..',
    '.2..22..2.',
    '1..1..1..1',
    '..222222..',
    '.11111111.'
  ],
  [
    '3333333333',
    '3........3',
    '3.222222.3',
    '3.2....2.3',
    '3.2.11.2.3',
    '3.222222.3',
    '3333333333'
  ]
];
const POWER_TYPES = [
  { kind: 'wide',  label: 'W', color: '#39ff6a' },
  { kind: 'multi', label: 'M', color: '#00e5ff' },
  { kind: 'slow',  label: 'S', color: '#b26bff' },
  { kind: 'life',  label: '+', color: '#ff5470' }
];

export let bricks = [];
export function buildLevel(levelIdx) {
  bricks = [];
  const layout = LAYOUTS[levelIdx % LAYOUTS.length];
  const rows = layout.length;
  const cols = layout[0].length;
  const fieldW = W - WALL * 2 - 32;
  const bw = (fieldW - BRICK_GAP * (cols - 1)) / cols;
  const x0 = WALL + 16;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = layout[r][c];
      if (ch === '.') continue;
      const hp = parseInt(ch, 10);
      bricks.push({
        x: x0 + c * (bw + BRICK_GAP),
        y: BRICK_TOP + r * (BRICK_H + BRICK_GAP),
        w: bw, h: BRICK_H,
        hp, maxHp: hp,
        alive: true,
        flash: 0
      });
    }
  }
}

// ---------- Game state ----------
export let state = 'title';        // title | playing | paused | gameover | levelclear
export let score = 0;
export let highScore = parseInt(localStorage.getItem(HS_KEY) || '0', 10) || 0;
export let lives = 3;
export let level = 1;              // 1-based, shown in HUD
export let combo = 0;              // bricks broken since ball last touched paddle
export let shake = 0;              // screen shake magnitude
export let levelClearTimer = 0;
export let timeMs = 0;
export let slowUntil = 0;

export const paddle = {
  x: W / 2, w: PADDLE_W_NORMAL, speed: 620,
  wideUntil: 0
};
export let balls = [];
export let powers = [];            // falling power-ups

function makeBall(x, y, angle, speed, stuck) {
  return {
    x, y, r: BALL_R,
    vx: Math.sin(angle) * speed,
    vy: -Math.cos(angle) * speed,
    speed,
    stuck: !!stuck,
    trail: []
  };
}
function ballSpeedForLevel() {
  const loop = Math.floor((level - 1) / LAYOUTS.length);
  return BASE_BALL_SPEED + (level - 1) * 26 + loop * 40;
}
export function resetBallAndPaddle() {
  paddle.x = W / 2;
  paddle.w = PADDLE_W_NORMAL;
  paddle.wideUntil = 0;
  balls = [makeBall(paddle.x, PADDLE_Y - BALL_R - 1, 0.35, ballSpeedForLevel(), true)];
  powers = [];
  combo = 0;
}
export function resetAll() {
  score = 0; lives = 3; level = 1;
  particles = [];
  buildLevel(0);
  resetBallAndPaddle();
}
export function startGame() {
  resetAll();
  state = 'playing';
  sfx.level();
}
export function launchStuckBalls() {
  let launched = false;
  for (const b of balls) if (b.stuck) { b.stuck = false; launched = true; }
  if (launched) sfx.launch();
}
function saveHigh() {
  if (score > highScore) {
    highScore = score;
    localStorage.setItem(HS_KEY, String(highScore));
  }
}

// ---------- State transitions behind input ----------
export function primaryAction() {
  if (state === 'title') startGame();
  else if (state === 'gameover') { resetAll(); state = 'title'; }
  else if (state === 'playing') launchStuckBalls();
}
export function togglePause() {
  if (state === 'playing') state = 'paused';
  else if (state === 'paused') state = 'playing';
}

// ---------- Power-ups ----------
function maybeDropPower(x, y) {
  const roll = Math.random();
  if (roll > 0.16) return;                       // 16% drop chance
  // 'life' is rare; weight the others evenly
  let type;
  const r2 = Math.random();
  if (r2 < 0.06) type = POWER_TYPES[3];
  else type = POWER_TYPES[Math.floor(Math.random() * 3)];
  powers.push({ x, y, vy: POWER_FALL_SPEED, kind: type.kind, label: type.label, color: type.color, spin: 0 });
}
function applyPower(kind) {
  sfx.power();
  if (kind === 'wide') {
    paddle.w = PADDLE_W_WIDE;
    paddle.wideUntil = timeMs + WIDE_DURATION;
  } else if (kind === 'slow') {
    for (const b of balls) {
      const f = 0.62;
      b.vx *= f; b.vy *= f;
    }
    slowUntil = timeMs + SLOW_DURATION;  // speed normalization eases balls back up when it expires
  } else if (kind === 'multi') {
    const src = balls.filter(b => !b.stuck);
    const add = [];
    for (const b of src) {
      const ang = Math.atan2(b.vx, -b.vy);
      for (const da of [-0.45, 0.45]) {
        const sp = Math.hypot(b.vx, b.vy);
        add.push(makeBall(b.x, b.y, ang + da, sp, false));
      }
    }
    balls = balls.concat(add).slice(0, 6);      // cap at 6 balls
  } else if (kind === 'life') {
    lives = Math.min(lives + 1, 6);
  }
}

// ---------- Update ----------
export function update(dt) {
  timeMs += dt * 1000;

  // starfield always drifts
  for (const s of stars) {
    s.y += s.s * dt;
    s.tw += dt * 3;
    if (s.y > H) { s.y = -2; s.x = Math.random() * W; }
  }
  updateParticles(dt);
  if (shake > 0) shake = Math.max(0, shake - dt * 26);

  if (state === 'levelclear') {
    levelClearTimer -= dt;
    if (levelClearTimer <= 0) {
      level++;
      buildLevel((level - 1) % LAYOUTS.length);
      resetBallAndPaddle();
      state = 'playing';
      sfx.level();
    }
    return;
  }
  if (state !== 'playing') return;

  // --- paddle ---
  if (keys['ArrowLeft'])  paddle.x -= paddle.speed * dt;
  if (keys['ArrowRight']) paddle.x += paddle.speed * dt;
  if (mouseX !== null) paddle.x = mouseX;
  const half = paddle.w / 2;
  paddle.x = Math.max(WALL + half, Math.min(W - WALL - half, paddle.x));
  if (paddle.wideUntil && timeMs > paddle.wideUntil) {
    paddle.w = PADDLE_W_NORMAL;
    paddle.wideUntil = 0;
  }

  // --- balls ---
  const targetSpeed = ballSpeedForLevel() * (timeMs < slowUntil ? 0.62 : 1);
  for (const b of balls) {
    if (b.stuck) {
      b.x = paddle.x;
      b.y = PADDLE_Y - b.r - 1;
      continue;
    }
    // gently normalize speed toward target (keeps slow-mo + level ramp consistent)
    const cur = Math.hypot(b.vx, b.vy);
    if (cur > 0) {
      const ns = cur + (targetSpeed - cur) * Math.min(1, dt * 1.5);
      b.vx *= ns / cur; b.vy *= ns / cur;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // trail for glow rendering
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 9) b.trail.shift();

    // walls
    if (b.x - b.r < WALL) { b.x = WALL + b.r; b.vx = Math.abs(b.vx); sfx.wall(); }
    if (b.x + b.r > W - WALL) { b.x = W - WALL - b.r; b.vx = -Math.abs(b.vx); sfx.wall(); }
    if (b.y - b.r < TOP_HUD) { b.y = TOP_HUD + b.r; b.vy = Math.abs(b.vy); sfx.wall(); }

    // paddle collision
    if (b.vy > 0 &&
        b.y + b.r >= PADDLE_Y && b.y - b.r <= PADDLE_Y + PADDLE_H &&
        b.x >= paddle.x - half - b.r && b.x <= paddle.x + half + b.r) {
      const rel = Math.max(-1, Math.min(1, (b.x - paddle.x) / half));
      const ang = rel * MAX_BOUNCE_ANGLE;
      const sp = Math.hypot(b.vx, b.vy);
      b.vx = Math.sin(ang) * sp;
      b.vy = -Math.cos(ang) * sp;
      b.y = PADDLE_Y - b.r - 0.5;
      combo = 0;                       // chain resets when ball returns to paddle
      sfx.paddle();
      burst(b.x, PADDLE_Y, '#00e5ff', 4);
    }

    // brick collisions (circle vs AABB, resolve on smallest penetration axis)
    for (const br of bricks) {
      if (!br.alive) continue;
      const nx = Math.max(br.x, Math.min(b.x, br.x + br.w));
      const ny = Math.max(br.y, Math.min(b.y, br.y + br.h));
      const dx = b.x - nx, dy = b.y - ny;
      if (dx * dx + dy * dy <= b.r * b.r) {
        if (Math.abs(dx) > Math.abs(dy)) b.vx = dx > 0 ? Math.abs(b.vx) : -Math.abs(b.vx);
        else b.vy = dy > 0 ? Math.abs(b.vy) : -Math.abs(b.vy);
        hitBrick(br, b);
        break;                          // one brick per ball per frame
      }
    }
  }

  // remove lost balls / handle life loss
  const before = balls.length;
  balls = balls.filter(b => b.y - b.r <= H + 30);
  if (balls.length === 0 && before > 0) {
    lives--;
    shake = 14;
    sfx.lose();
    burst(paddle.x, PADDLE_Y, '#ff5470', 26);
    saveHigh();
    if (lives <= 0) {
      state = 'gameover';
      sfx.over();
    } else {
      resetBallAndPaddle();
    }
    return;
  }

  // --- falling power-ups ---
  for (const p of powers) {
    p.y += p.vy * dt;
    p.spin += dt * 4;
    if (p.y + 13 >= PADDLE_Y && p.y <= PADDLE_Y + PADDLE_H + 10 &&
        p.x >= paddle.x - half - 14 && p.x <= paddle.x + half + 14) {
      applyPower(p.kind);
      burst(p.x, PADDLE_Y, p.color, 14);
      p.dead = true;
    } else if (p.y > H + 20) {
      p.dead = true;
    }
  }
  powers = powers.filter(p => !p.dead);

  // --- level cleared? ---
  if (bricks.every(br => !br.alive)) {
    score += 250;                        // level clear bonus
    saveHigh();
    state = 'levelclear';
    levelClearTimer = 1.6;
  }
}

function hitBrick(br, b) {
  br.hp--;
  br.flash = 1;
  if (br.hp <= 0) {
    br.alive = false;
    combo++;
    const mult = Math.min(5, 1 + Math.floor(combo / 6));
    score += 50 * mult;
    const col = HP_COLORS[br.maxHp].glow;
    burst(br.x + br.w / 2, br.y + br.h / 2, col, 16);
    maybeDropPower(br.x + br.w / 2, br.y + br.h / 2);
    sfx.brick();
  } else {
    burst(b.x, b.y, '#ffffff', 5);
    sfx.crack();
  }
  saveHigh();
}

// ---------- Rendering ----------
// Owns the canvas and its 2D context and every draw routine: background,
// walls + HUD, bricks, paddle, balls, power-up capsules, particles and
// the title / paused / level-clear / game-over screens. It only reads
// the world; world.js holds all state and rules.

import {
  W, H, WALL, TOP_HUD, PADDLE_Y, PADDLE_H, PADDLE_W_NORMAL,
  WIDE_DURATION, HP_COLORS
} from './config.js';
import {
  state, score, highScore, lives, level, combo, shake, timeMs,
  stars, particles, bricks, balls, powers, paddle
} from './world.js';
import { isMuted } from './audio.js';

export const canvas = document.getElementById('game');
export const ctx = canvas.getContext('2d');

function neonText(text, x, y, size, color, align, font) {
  ctx.save();
  ctx.font = (font || 'bold') + ' ' + size + 'px ' + "'Segoe UI', Arial, sans-serif";
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070818');
  g.addColorStop(0.6, '#0a0a26');
  g.addColorStop(1, '#12081f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // perspective-ish neon grid on the floor
  ctx.save();
  ctx.strokeStyle = 'rgba(64, 0, 128, 0.35)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, H * 0.62); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const y = H * 0.62 + i * i * 3.4 + i * 14;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.restore();

  // stars
  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(s.tw));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe9ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawWallsAndHud() {
  // side walls
  ctx.save();
  ctx.fillStyle = '#1b2452';
  ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 10;
  ctx.fillRect(0, TOP_HUD, WALL, H - TOP_HUD);
  ctx.fillRect(W - WALL, TOP_HUD, WALL, H - TOP_HUD);
  ctx.restore();

  // HUD band
  ctx.fillStyle = 'rgba(10, 12, 34, 0.9)';
  ctx.fillRect(0, 0, W, TOP_HUD);
  ctx.strokeStyle = 'rgba(0,229,255,0.5)';
  ctx.beginPath(); ctx.moveTo(0, TOP_HUD); ctx.lineTo(W, TOP_HUD); ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = "bold 15px 'Consolas', monospace";
  ctx.fillStyle = '#5f6cff';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 22, 20);
  ctx.fillText('HIGH', 232, 20);
  ctx.fillText('LEVEL', 442, 20);
  ctx.fillText('LIVES', 612, 20);

  ctx.font = "bold 26px 'Consolas', monospace";
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 8;
  ctx.fillText(String(score), 22, 46);
  ctx.fillText(String(highScore), 232, 46);
  ctx.fillText(String(level), 442, 46);
  ctx.shadowBlur = 0;

  // lives as glowing balls
  for (let i = 0; i < lives; i++) {
    const x = 622 + i * 26, y = 46;
    ctx.save();
    ctx.shadowColor = '#ff5470'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff8fa3';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // combo indicator
  if (state === 'playing' && combo >= 3) {
    const mult = Math.min(5, 1 + Math.floor(combo / 6));
    neonText('COMBO x' + mult, W - 108, 32, 20, '#ffe600', 'center', 'bold');
  }
  // mute indicator
  const muted = isMuted();
  ctx.font = "13px 'Consolas', monospace";
  ctx.fillStyle = muted ? '#ff5470' : '#3d4670';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? '[M] MUTED' : '[M] SOUND', W - 18, 20);
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBricks() {
  for (const br of bricks) {
    if (!br.alive) continue;
    const c = HP_COLORS[br.hp];
    ctx.save();
    ctx.shadowColor = c.glow;
    ctx.shadowBlur = 14;
    const g = ctx.createLinearGradient(br.x, br.y, br.x, br.y + br.h);
    g.addColorStop(0, c.fill);
    g.addColorStop(1, c.dark);
    ctx.fillStyle = g;
    roundRect(br.x, br.y, br.w, br.h, 5);
    ctx.fill();
    ctx.shadowBlur = 0;
    // glossy top edge + damage cracks (hp < max)
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(br.x + 3, br.y + 2.5, br.w - 6, 3);
    if (br.hp < br.maxHp) {
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(br.x + br.w * 0.25, br.y + 3);
      ctx.lineTo(br.x + br.w * 0.45, br.y + br.h * 0.55);
      ctx.lineTo(br.x + br.w * 0.35, br.y + br.h - 3);
      if (br.hp === 1 && br.maxHp === 3) {
        ctx.moveTo(br.x + br.w * 0.7, br.y + 2);
        ctx.lineTo(br.x + br.w * 0.6, br.y + br.h * 0.6);
      }
      ctx.stroke();
    }
    if (br.flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + (br.flash * 0.55) + ')';
      roundRect(br.x, br.y, br.w, br.h, 5);
      ctx.fill();
      br.flash = Math.max(0, br.flash - 0.08);
    }
    ctx.restore();
  }
}

function drawPaddle() {
  const half = paddle.w / 2;
  const x = paddle.x - half;
  const wide = paddle.w > PADDLE_W_NORMAL + 1;
  ctx.save();
  ctx.shadowColor = wide ? '#39ff6a' : '#00e5ff';
  ctx.shadowBlur = 18;
  const g = ctx.createLinearGradient(x, PADDLE_Y, x, PADDLE_Y + PADDLE_H);
  g.addColorStop(0, '#e8fbff');
  g.addColorStop(0.35, wide ? '#39ff6a' : '#00b8d9');
  g.addColorStop(1, wide ? '#0d5c24' : '#063a66');
  ctx.fillStyle = g;
  roundRect(x, PADDLE_Y, paddle.w, PADDLE_H, 7);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(x + 8, PADDLE_Y + 2.5, paddle.w - 16, 3);
  // end caps
  ctx.fillStyle = '#ff00c8';
  ctx.shadowColor = '#ff00c8'; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(x + 7, PADDLE_Y + PADDLE_H / 2, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + paddle.w - 7, PADDLE_Y + PADDLE_H / 2, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // wide timer bar
  if (paddle.wideUntil) {
    const left = Math.max(0, (paddle.wideUntil - timeMs) / WIDE_DURATION);
    ctx.fillStyle = 'rgba(57,255,106,0.8)';
    ctx.fillRect(x, PADDLE_Y + PADDLE_H + 5, paddle.w * left, 3);
  }
}

function drawBalls() {
  for (const b of balls) {
    // trail
    for (let i = 0; i < b.trail.length; i++) {
      const t = b.trail[i];
      const f = (i + 1) / b.trail.length;
      ctx.save();
      ctx.globalAlpha = f * 0.30;
      ctx.fillStyle = '#00e5ff';
      ctx.beginPath(); ctx.arc(t.x, t.y, b.r * f, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 20;
    const g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r + 1);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#bdf6ff');
    g.addColorStop(1, '#00a8cc');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawPowers() {
  for (const p of powers) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.sin(p.spin) * 0.25);
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(8,10,28,0.95)';
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2;
    roundRect(-15, -13, 30, 26, 9);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.font = "bold 16px 'Consolas', monospace";
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = p.color;
    ctx.fillText(p.label, 0, 1);
    ctx.restore();
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  }
}

function overlayPanel(alpha) {
  ctx.fillStyle = 'rgba(4, 5, 18,' + alpha + ')';
  ctx.fillRect(0, 0, W, H);
}

function drawTitle() {
  overlayPanel(0.55);
  const pulse = 1 + Math.sin(timeMs / 300) * 0.02;
  ctx.save();
  ctx.translate(W / 2, 218);
  ctx.scale(pulse, pulse);
  ctx.font = "900 84px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 34;
  ctx.fillStyle = '#00e5ff';
  ctx.fillText('NEON', 0, -44);
  ctx.shadowColor = '#ff00c8';
  ctx.fillStyle = '#ff00c8';
  ctx.fillText('BREAKER', 0, 40);
  ctx.restore();

  neonText('HIGH SCORE  ' + highScore, W / 2, 330, 22, '#ffe600');
  const blink = Math.sin(timeMs / 280) > -0.25;
  if (blink) neonText('CLICK OR PRESS SPACE TO START', W / 2, 402, 24, '#ffffff');
  ctx.font = "16px 'Consolas', monospace";
  ctx.fillStyle = '#8b96d8';
  ctx.textAlign = 'center';
  ctx.fillText('MOUSE / ARROW KEYS — MOVE      SPACE — LAUNCH', W / 2, 470);
  ctx.fillText('P — PAUSE      M — MUTE', W / 2, 498);
  ctx.fillText('Catch falling capsules:  W = WIDE   M = MULTI-BALL   S = SLOW   + = EXTRA LIFE', W / 2, 540);
}

function drawPaused() {
  overlayPanel(0.6);
  neonText('PAUSED', W / 2, H / 2 - 16, 52, '#00e5ff');
  neonText('PRESS P TO RESUME', W / 2, H / 2 + 40, 20, '#ffffff');
}

function drawLevelClear() {
  overlayPanel(0.45);
  neonText('LEVEL ' + level + ' CLEAR!', W / 2, H / 2 - 20, 48, '#39ff6a');
  neonText('+250 BONUS', W / 2, H / 2 + 34, 22, '#ffe600');
}

function drawGameOver() {
  overlayPanel(0.68);
  neonText('GAME OVER', W / 2, 238, 64, '#ff5470');
  neonText('FINAL SCORE  ' + score, W / 2, 322, 28, '#ffffff');
  neonText('HIGH SCORE  ' + highScore, W / 2, 362, 22, '#ffe600');
  if (score >= highScore && score > 0) neonText('NEW RECORD!', W / 2, 402, 22, '#39ff6a');
  const blink = Math.sin(timeMs / 280) > -0.25;
  if (blink) neonText('CLICK OR PRESS SPACE TO PLAY AGAIN', W / 2, 466, 21, '#00e5ff');
}

export function draw() {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawBackground();
  drawBricks();
  drawPowers();
  drawPaddle();
  drawBalls();
  drawParticles();
  drawWallsAndHud();
  ctx.restore();

  if (state === 'title') drawTitle();
  else if (state === 'paused') drawPaused();
  else if (state === 'levelclear') drawLevelClear();
  else if (state === 'gameover') drawGameOver();
  else if (state === 'playing') {
    // "click to launch" hint while a ball is stuck
    if (balls.some(b => b.stuck) && Math.sin(timeMs / 280) > -0.25) {
      neonText('CLICK OR SPACE TO LAUNCH', W / 2, PADDLE_Y - 52, 18, '#ffffff');
    }
  }
}

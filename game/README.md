# NEON BREAKER

A polished neon-style Breakout / Arkanoid game in a single self-contained
`index.html`. No build step, no external resources — it runs fully offline
in any modern desktop browser. Just open `index.html`.

## How to play

Smash all the bricks with the ball without letting it fall past your paddle.
Clear every brick to advance to the next level. You have 3 lives — lose the
ball, lose a life. Bricks take 1–3 hits depending on their color
(cyan = 1, magenta = 2, yellow = 3). Breaking bricks in a row without the
ball touching your paddle builds a **combo multiplier** (up to x5 score).

Catch falling capsules for power-ups:

| Capsule | Effect |
|---|---|
| **W** | Wide paddle for 12 seconds |
| **M** | Multi-ball — splits each ball into three |
| **S** | Slow ball for 9 seconds |
| **+** | Extra life (rare) |

## Controls

- **Mouse** — move paddle
- **← / → Arrow keys** — move paddle
- **Click / Space** — start game, launch ball, restart
- **P** — pause / resume
- **M** — mute / unmute sound

## Features

- Canvas rendering at a fixed 960×640 internal resolution, responsively scaled
- Paddle-angle ball control (hit near the edge for sharp angles)
- 3 hand-designed brick layouts, then loops with increasing ball speed
- Score, high score (saved in localStorage), lives, level and combo HUD
- Particle explosions, ball trails, screen shake, animated starfield and
  neon grid background
- Retro WebAudio sound effects generated in code — no audio files
- Title, pause, level-clear and game-over screens

---

Built with an AI agent (Muse) for a make.fun bounty.

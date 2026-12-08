// main.js — boot the game, run the loop, and stage screenshot scenes from
// the URL (?shot=start|play|goal|end&seed=1). Plain canvas, no libraries.

import { CANVAS_W, CANVAS_H } from './config.js';
import { createWorld } from './world.js';
import { updateMatch } from './match.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { initInput, endFrame } from './input.js';
import { unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');

const world = createWorld(seed);
window.__game = world;
if (params.get('autopilot') === '1') world.autopilot = true;
initInput(canvas);
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

let shotStaged = false;
if (shot) {
  shotStaged = applyShot(world, shot);
}

// Test-only fast-forward (?test=1): step the match without waiting for
// real time, and drive the keyboard synthetically, so the game can be
// play-tested headlessly. Never active in normal play.
if (params.get('test') === '1') {
  window.__stepFrames = (n) => {
    for (let i = 0; i < n; i++) {
      updateMatch(world, 1 / 60);
      t += 1 / 60;
      render(ctx, world, t);
      endFrame();
    }
  };
  window.__press = (code, down) => {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  };
}

let last = performance.now();
let t = 0;

function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  t += dt;
  if (!shotStaged) updateMatch(world, dt);
  render(ctx, world, t);
  endFrame();
  requestAnimationFrame(frame);
}

// In a screenshot scene the world is staged, not simulated: paint a few
// frames so particles and the crowd settle, then say the shot is ready.
if (shotStaged) {
  // Let confetti drift and the crowd bounce for a beat before the capture.
  for (let i = 0; i < 24; i++) {
    const dt = 1 / 60;
    t += dt;
    if (world.phase === 'goal') {
      for (const pt of world.particles) {
        pt.t += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'confetti') pt.vy += 260 * dt;
      }
    }
    render(ctx, world, t);
  }
  window.__shotReady = true;
  // Keep rendering so the page stays alive for the capture.
  requestAnimationFrame(frame);
} else {
  requestAnimationFrame(frame);
}

// shots.js — deterministic scenes for the four screenshots, staged from the
// URL: ?shot=start|play|goal|end&seed=1. Each one shows the game at its
// best: the title, a live passing move, a goal celebration, full time.

import { CENTER, PITCH } from './config.js';
import { resetKickoff } from './world.js';

function place(world, team, index, x, y) {
  const p = world.players.find((q) => q.team === team && q.index === index);
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  return p;
}

function setClock(world, mm, ss) {
  // The clock reads 90:00 over 120 real seconds.
  world.time = ((mm * 60 + ss) / (90 * 60)) * 120;
}

/** The title screen: both teams lined up, ball on the spot. */
function shotStart(world) {
  world.phase = 'title';
  resetKickoff(world, 0);
  world.score = [0, 0];
  world.time = 0;
}

/** A live move: Azure's midfielder has just threaded a through-pass to the
 *  forward, who is bearing down on goal with the defence scrambling. */
function shotPlay(world) {
  world.phase = 'play';
  world.score = [2, 1];
  setClock(world, 67, 23);
  world.stats = { passes: 14, shots: 6, tackles: 5, goals: [2, 1] };
  resetKickoff(world, 0);
  const mf = place(world, 0, 3, 640, 430);
  const fw = place(world, 0, 4, 905, 330);
  place(world, 0, 1, 560, 250);
  place(world, 0, 2, 520, 520);
  place(world, 1, 0, 1120, 330);
  place(world, 1, 1, 930, 250);
  place(world, 1, 2, 950, 470);
  place(world, 1, 3, 780, 430);
  place(world, 1, 4, 830, 300);
  world.controlled = fw;
  fw.dir = 0;
  // The ball is mid-pass, travelling to the forward, with a visible trail.
  const { ball } = world;
  ball.owner = null;
  ball.target = fw;
  ball.x = 760;
  ball.y = 385;
  ball.z = 0;
  ball.vx = 620;
  ball.vy = -70;
  ball.trail = [];
  for (let i = 14; i >= 1; i--) {
    ball.trail.push({ x: ball.x - ball.vx * 0.022 * i, y: ball.y - ball.vy * 0.022 * i, z: 0 });
  }
  mf.dir = 0.3;
  world.crowdExcite = 0.45;
}

/** The moment after a goal: banner, confetti, the crowd on its feet. */
function shotGoal(world) {
  world.phase = 'goal';
  world.phaseT = 0.9;
  world.score = [3, 1];
  setClock(world, 78, 41);
  world.stats = { passes: 19, shots: 9, tackles: 7, goals: [3, 1] };
  world.goalScorer = 0;
  world.crowdExcite = 1;
  resetKickoff(world, 1);
  const fw = place(world, 0, 4, 1060, 330);
  const mf = place(world, 0, 3, 980, 430);
  place(world, 1, 0, 1130, 360);
  place(world, 1, 1, 1000, 240);
  place(world, 1, 2, 1010, 480);
  fw.dir = -0.4;
  mf.dir = 0;
  world.controlled = fw;
  // Ball in the back of the net, still rolling.
  const { ball } = world;
  ball.owner = null;
  ball.x = PITCH.x + PITCH.w + 14;
  ball.y = CENTER.y - 10;
  ball.z = 12;
  ball.vx = 60;
  ball.vy = -20;
  ball.vz = 0;
  ball.trail = [
    { x: 1140, y: 350, z: 30 },
    { x: 1100, y: 352, z: 44 },
    { x: 1060, y: 348, z: 40 },
  ];
  world.banner = {
    text: 'GOAL!',
    sub: 'Azure Falcons find the net — the crowd is on its feet',
    t: 0.9,
    dur: 2.6,
  };
  // Confetti already in the air.
  for (let i = 0; i < 110; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = 60 + world.rng() * 260;
    world.particles.push({
      kind: 'confetti',
      x: PITCH.x + PITCH.w - 40 + Math.cos(a) * 160 * world.rng(),
      y: CENTER.y - 60 + Math.sin(a) * 130 * world.rng(),
      vx: Math.cos(a) * sp * 0.4,
      vy: Math.sin(a) * sp * 0.3 - 60,
      t: world.rng() * 0.7,
      life: 2.0,
      c: ['#ffd23e', '#ff5d5d', '#5db4ff', '#7dff8a', '#ff9de2'][Math.floor(world.rng() * 5)],
      s: 4 + world.rng() * 5,
    });
  }
}

/** Full time: the final score, the stats and the rematch prompt. */
function shotEnd(world) {
  world.phase = 'fulltime';
  world.phaseT = 0;
  world.score = [3, 2];
  setClock(world, 90, 0);
  world.stats = { passes: 27, shots: 12, tackles: 11, goals: [3, 2] };
  resetKickoff(world, 0);
  place(world, 0, 4, 760, 330);
  place(world, 0, 3, 640, 430);
  place(world, 1, 4, 880, 330);
  // The full-time screen draws its own headline; no banner on top of it.
}

/** Stage a named scene. Returns false for an unknown name. */
export function applyShot(world, name) {
  world.demo = true;
  const shots = { start: shotStart, play: shotPlay, goal: shotGoal, end: shotEnd };
  const fn = shots[name];
  if (!fn) return false;
  fn(world);
  return true;
}

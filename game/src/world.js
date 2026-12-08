// world.js — the whole match state: phase, clock, score, players, ball,
// particles and the crowd's excitement. Created once, reset on kickoff.

import { CENTER, GOAL_Y0, GOAL_Y1, MATCH_REAL_SECONDS, PITCH } from './config.js';
import { mulberry32 } from './rng.js';
import { buildPlayers, formationSpot } from './teams.js';

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    phase: 'title', // title | play | goal | fulltime
    phaseT: 0,
    time: 0, // real seconds of match played
    overtime: false,
    score: [0, 0],
    players: [...buildPlayers(0), ...buildPlayers(1)],
    ball: {
      x: CENTER.x, y: CENTER.y, z: 0,
      vx: 0, vy: 0, vz: 0,
      owner: null, // the player dribbling it, or null while loose
      target: null, // intended receiver of a pass, or null
      lastTouch: 0,
      trail: [],
    },
    controlled: null, // the player the human drives
    kickoffTeam: 0,
    shotCharge: 0,
    shotCharging: false,
    banner: null, // { text, sub, t, dur }
    particles: [],
    crowdExcite: 0.25,
    goalScorer: null,
    stats: { passes: 0, shots: 0, tackles: 0, goals: [0, 0], saves: 0, shotsByTeam: [0, 0] },
    crowd: buildCrowd(rng),
    demo: false, // true while a ?shot= scene is staged
  };
  resetKickoff(world, 0);
  world.controlled = world.players[4]; // the Azure forward starts on the ball
  return world;
}

/** The crowd: fixed seats with a colour and a wave phase, in both stands. */
function buildCrowd(rng) {
  const seats = [];
  const palette = ['#ff5d5d', '#ffd23e', '#5db4ff', '#7dff8a', '#ff9de2', '#ffffff', '#ffb066'];
  for (const stand of [0, 1]) {
    const y0 = stand === 0 ? 70 : 618;
    for (let x = 72; x < 1216; x += 13) {
      for (let y = y0; y < y0 + 34; y += 12) {
        if (rng() < 0.12) continue; // a few empty seats
        seats.push({
          x: x + rng() * 6,
          y: y + rng() * 5,
          c: palette[Math.floor(rng() * palette.length)],
          ph: rng() * Math.PI * 2,
        });
      }
    }
  }
  return seats;
}

/** Line both teams up and put the ball on the spot for the given team. */
export function resetKickoff(world, teamWithBall) {
  const { ball } = world;
  for (const p of world.players) {
    const spot = formationSpot(p.team, p.index, CENTER.x, CENTER.y);
    p.x = spot.x;
    p.y = spot.y;
    p.vx = 0;
    p.vy = 0;
    p.dir = p.team === 0 ? 0 : Math.PI;
    p.hasBall = false;
    p.tackleCd = 0;
    p.tackleT = 0;
    p.diveT = 0;
    if (p.role === 'GK') p.stamina = Math.min(100, p.stamina + 25);
  }
  ball.x = CENTER.x;
  ball.y = CENTER.y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.target = null;
  ball.trail.length = 0;
  const kicker = world.players.find((p) => p.team === teamWithBall && p.role === 'FW');
  ball.owner = kicker;
  kicker.hasBall = true;
  kicker.x = CENTER.x - (teamWithBall === 0 ? 26 : -26);
  kicker.y = CENTER.y;
  world.kickoffTeam = teamWithBall;
  world.shotCharge = 0;
  world.shotCharging = false;
  if (teamWithBall === 0) world.controlled = kicker;
}

/** Match clock text, e.g. "67:23" — 120 real seconds read as 90:00. */
export function clockText(world) {
  const scaled = (world.time / MATCH_REAL_SECONDS) * (90 * 60);
  const m = Math.min(90, Math.floor(scaled / 60));
  const s = Math.floor(scaled % 60);
  const base = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return world.overtime ? `${base}+` : base;
}

/** Is the ball over a goal line inside the mouth? Returns 0, 1 or -1. */
export function goalCheck(world) {
  const { ball } = world;
  if (ball.z > 44) return -1; // over the bar
  if (ball.x < PITCH.x - 4 && ball.y > GOAL_Y0 && ball.y < GOAL_Y1) return 1;
  if (ball.x > PITCH.x + PITCH.w + 4 && ball.y > GOAL_Y0 && ball.y < GOAL_Y1) return 0;
  return -1;
}

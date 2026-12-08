// physics.js — ball and player movement: friction, wall bounces, goal-mouth
// openings, trapping a loose ball and keeping players on the pitch.

import { BALL_R, CENTER, GOAL, GOAL_Y0, GOAL_Y1, PITCH, PLAYER_R, TUNE } from './config.js';
import { goalCheck } from './world.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Integrate one player's velocity, with pitch bounds. */
export function movePlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = clamp(p.x, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R);
  p.y = clamp(p.y, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
  // Gentle separation so players never stack on each other.
  p.vx *= Math.max(0, 1 - TUNE.friction * dt);
  p.vy *= Math.max(0, 1 - TUNE.friction * dt);
}

/** Push two overlapping players apart. */
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

/**
 * Step the ball. Returns 'goal0' | 'goal1' | 'bounce' | null.
 * A ball in the air (z > 0) cannot be trapped and only counts as a goal
 * while it is under the bar.
 */
export function stepBall(world, dt) {
  const { ball } = world;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.dir) * 20;
    ball.y = o.y + Math.sin(o.dir) * 20;
    // A dribbled ball never crosses the line: the goal line is a wall for
    // the carrier, so a goal has to come from a shot or a pass, not from
    // walking the ball over the line.
    ball.x = Math.max(PITCH.x + BALL_R, Math.min(PITCH.x + PITCH.w - BALL_R, ball.x));
    ball.y = Math.max(PITCH.y + BALL_R, Math.min(PITCH.y + PITCH.h - BALL_R, ball.y));
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.trail.length = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) {
    ball.vz -= 520 * dt; // gravity pulls a rising shot back down
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const f = Math.max(0, 1 - TUNE.ballFriction * dt);
  ball.vx *= f;
  ball.vy *= f;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < TUNE.ballStopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Trail for fast balls, so a pass and a shot read at speed.
  ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.pop();

  // Goal first: crossing the line inside the mouth, under the bar. The ball
  // settles in the net instead of flying through it: damp it hard and keep
  // it just over the line, so the next frame does not re-detect it far
  // behind the goal.
  const g = goalCheck(world);
  if (g === 0 || g === 1) {
    ball.vx *= 0.2;
    ball.vy *= 0.2;
    if (g === 0) ball.x = Math.max(ball.x, PITCH.x + PITCH.w - 2);
    else ball.x = Math.min(ball.x, PITCH.x + 2);
    return g === 0 ? 'goal0' : 'goal1';
  }

  // Walls: bounce everywhere except the goal mouths, and behind the goals.
  let bounced = false;
  if (ball.y < PITCH.y + BALL_R) { ball.y = PITCH.y + BALL_R; ball.vy = Math.abs(ball.vy) * 0.72; bounced = true; }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) { ball.y = PITCH.y + PITCH.h - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.72; bounced = true; }
  const inMouth = ball.y > GOAL_Y0 && ball.y < GOAL_Y1;
  if (ball.x < PITCH.x + BALL_R && !inMouth) { ball.x = PITCH.x + BALL_R; ball.vx = Math.abs(ball.vx) * 0.72; bounced = true; }
  if (ball.x > PITCH.x + PITCH.w - BALL_R && !inMouth) { ball.x = PITCH.x + PITCH.w - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.72; bounced = true; }
  // Behind the goal line, outside the mouth, the ball rolls back in play
  // off an invisible board so the arcade flow never stops.
  if (ball.x < PITCH.x - GOAL.depth) { ball.x = PITCH.x - GOAL.depth; ball.vx = Math.abs(ball.vx) * 0.5; bounced = true; }
  if (ball.x > PITCH.x + PITCH.w + GOAL.depth) { ball.x = PITCH.x + PITCH.w + GOAL.depth; ball.vx = -Math.abs(ball.vx) * 0.5; bounced = true; }
  return bounced ? 'bounce' : null;
}

/** Give the loose ball to the first player close enough to trap it. */
export function tryTrap(world) {
  const { ball } = world;
  if (ball.owner || ball.z > 40) return null;
  let best = null;
  let bestD = TUNE.trapRadius;
  for (const p of world.players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    // The keeper's gloves are bigger: a shot on target is catchable.
    // A diving keeper traps too — the dive is the save.
    const reach = p.role === 'GK' ? TUNE.trapRadius + 12 : TUNE.trapRadius;
    if (d < Math.min(bestD, reach)) {
      best = p;
      bestD = d;
    }
  }
  if (!best) return null;
  // A pass finds its receiver first; anyone else can still intercept.
  if (ball.target && ball.target !== best) {
    const d = Math.hypot(best.x - ball.x, best.y - ball.y);
    if (d > TUNE.interceptRadius) return null;
  }
  // A keeper smothering a fast ball on target is a save.
  if (best.role === 'GK') {
    const speed = Math.hypot(ball.vx, ball.vy);
    const towardGoal = best.team === 0 ? ball.vx < -300 : ball.vx > 300;
    if (speed > 380 && towardGoal) world.stats.saves++;
  }
  ball.owner = best;
  best.hasBall = true;
  ball.target = null;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.z = 0;
  ball.trail.length = 0;
  return best;
}

/** Kick the ball loose from a player, in a direction, at a speed. */
export function kickBall(world, from, angle, speed, zSpeed = 0, target = null) {
  const { ball } = world;
  if (ball.owner) {
    ball.owner.hasBall = false;
    ball.owner = null;
  }
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = zSpeed;
  ball.x = from.x + Math.cos(angle) * 22;
  ball.y = from.y + Math.sin(angle) * 22;
  ball.target = target;
  ball.lastTouch = from.team;
  ball.trail.length = 0;
}

export { CENTER };

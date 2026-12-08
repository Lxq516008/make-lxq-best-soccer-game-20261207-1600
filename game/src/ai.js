// ai.js — how the nine players the human does not drive think:
// teammates offer passing lanes and make runs; opponents press the carrier,
// cover the goal and shoot when they smell one. Goalkeepers hold their line
// and dive at shots.

import { CENTER, GOAL_Y0, GOAL_Y1, PITCH, TUNE } from './config.js';
import { formationSpot, playerSpeed } from './teams.js';
import { kickBall } from './physics.js';

function goalX(team) {
  return team === 0 ? PITCH.x + PITCH.w : PITCH.x;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

/** Steer a player toward a point at its current speed. */
function steer(p, tx, ty, dt, mult = 1) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 4) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const sp = playerSpeed(p, false) * mult;
  const nx = (tx - p.x) / d;
  const ny = (ty - p.y) / d;
  p.vx += (nx * sp - p.vx) * Math.min(1, 8 * dt);
  p.vy += (ny * sp - p.vy) * Math.min(1, 8 * dt);
  p.dir = Math.atan2(ny, nx);
}

function attackDir(p) {
  return p.team === 0 ? 0 : Math.PI;
}

/** Pick the best pass: a teammate ahead of the ball, open and in stride. */
function bestPassTarget(world, passer) {
  const mates = world.players.filter((q) => q.team === passer.team && q !== passer);
  let best = null;
  let bestScore = -Infinity;
  const gx = goalX(passer.team);
  for (const m of mates) {
    const dx = m.x - passer.x;
    const dy = m.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 40 || d > 520) continue;
    // Reward forward progress and an open lane.
    const forward = passer.team === 0 ? dx : -dx;
    let openness = 1;
    for (const opp of world.players) {
      if (opp.team === passer.team) continue;
      const od = dist(opp.x, opp.y, m.x, m.y);
      if (od < 70) openness -= 0.45;
    }
    const score = forward * 1.4 - d * 0.35 + openness * 160 + (m.role === 'FW' ? 40 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  void gx;
  return best;
}

function tryShoot(world, shooter) {
  const gx = goalX(shooter.team);
  const gy = CENTER.y + (shooter.y - CENTER.y) * 0.15;
  const d = dist(shooter.x, shooter.y, gx, gy);
  if (d > TUNE.aiShootRange) return false;
  // A defender right in the shooting lane makes the AI pass instead.
  for (const opp of world.players) {
    if (opp.team === shooter.team) continue;
    if (dist(opp.x, opp.y, shooter.x, shooter.y) < 150 &&
        Math.abs(opp.x - shooter.x) < Math.abs(gx - shooter.x) * 0.7 &&
        Math.abs(opp.y - shooter.y) < 45) return false;
  }
  // Aim error grows with distance, so long shots miss more often.
  const err = (d / TUNE.aiShootRange) * 0.13;
  const angle = Math.atan2(gy - shooter.y, gx - shooter.x) + (world.rng() - 0.5) * err * 2;
  kickBall(world, shooter, angle, TUNE.shootBaseSpeed - 60 + world.rng() * 160, 60 + world.rng() * 90);
  shooter.shootCd = 1.2;
  world.stats.shots++;
  world.stats.shotsByTeam[shooter.team]++;
  return true;
}

function updateGoalkeeper(world, gk, dt) {
  const { ball } = world;
  const gx = gk.team === 0 ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
  // Hold the line, shading toward the ball.
  const homeY = CENTER.y + (ball.y - CENTER.y) * 0.42;
  const clampedY = Math.max(GOAL_Y0 + 14, Math.min(GOAL_Y1 - 14, homeY));
  if (gk.diveT > 0) {
    gk.diveT -= dt;
    steer(gk, gk.diveX, gk.diveY, dt, 1.9);
    return;
  }
  // A carrier bearing down on our goal: hold the line and be ready to dive.
  // (Rushing out leaves the net empty, so the keeper stays home and trusts
  // the dive — the tackle is the defenders' job.)
  if (ball.owner && ball.owner.team !== gk.team) {
    const carrier = ball.owner;
    const dGoal = dist(carrier.x, carrier.y, gx, CENTER.y);
    if (dGoal < 200) {
      // Shuffle across the line to cut the angle, never leaving the goal.
      steer(gk, gx, carrier.y * 0.3 + clampedY * 0.7, dt, 1.1);
      gk.dir = attackDir(gk);
      return;
    }
  }
  // A fast ball heading for our goal: dive at its line.
  if (!ball.owner && ball.z < 30) {
    const toGoal = gk.team === 0 ? ball.vx < -260 : ball.vx > 260;
    const near = dist(ball.x, ball.y, gx, clampedY) < 420;
    if (toGoal && near) {
      const t = Math.abs((gx - ball.x) / (ball.vx || 1));
      const iy = ball.y + ball.vy * Math.min(t, 0.6);
      if (iy > GOAL_Y0 - 20 && iy < GOAL_Y1 + 20) {
        gk.diveX = gx + (gk.team === 0 ? -14 : 14);
        gk.diveY = iy;
        gk.diveT = 0.55;
        return;
      }
    }
  }
  steer(gk, gx, clampedY, dt, 0.9);
  gk.dir = attackDir(gk);
}

function updateOutfieldAI(world, p, dt) {
  const { ball } = world;
  const myTeamHasBall = ball.owner && ball.owner.team === p.team;
  const iHaveBall = ball.owner === p;
  const spot = formationSpot(p.team, p.index, ball.x, ball.y);

  if (p.role === 'GK') {
    updateGoalkeeper(world, p, dt);
    return;
  }

  // A loose ball is everyone's job: the nearest outfielder of each team
  // chases it, the rest hold their shape. Without this the ball can sit
  // untouched while both teams wait at their spots.
  if (!ball.owner) {
    const chasers = world.players
      .filter((q) => q.team === p.team && q.role !== 'GK')
      .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
    if (chasers[0] === p) steer(p, ball.x, ball.y, dt, 1.12);
    else steer(p, spot.x, spot.y, dt, 0.85);
    return;
  }

  if (iHaveBall) {
    p.aiTimer -= dt;
    // Dribble up the pitch; shoot in range, pass when pressed.
    const gx = goalX(p.team);
    const gy = CENTER.y;
    const dGoal = dist(p.x, p.y, gx, gy);
    let nearestOpp = Infinity;
    for (const opp of world.players) {
      if (opp.team !== p.team) nearestOpp = Math.min(nearestOpp, dist(p.x, p.y, opp.x, opp.y));
    }
    if (dGoal < TUNE.aiShootRange && p.shootCd <= 0 && world.rng() < TUNE.aiShootChance * dt * 2.2) {
      if (tryShoot(world, p)) return;
    }
    if (nearestOpp < 48 && p.passCd <= 0 && world.rng() < TUNE.aiPassChance * dt) {
      const target = bestPassTarget(world, p);
      if (target) {
        const tx = target.x + target.vx * TUNE.passLead;
        const ty = target.y + target.vy * TUNE.passLead;
        const angle = Math.atan2(ty - p.y, tx - p.x);
        kickBall(world, p, angle, TUNE.passSpeed, 0, target);
        p.passCd = 0.9;
        world.stats.passes++;
        return;
      }
    }
    // Dribble toward goal, veering away from the nearest opponent.
    let tx = gx;
    let ty = gy + (p.y - CENTER.y) * 0.4;
    for (const opp of world.players) {
      if (opp.team !== p.team && dist(p.x, p.y, opp.x, opp.y) < 90) {
        ty += (p.y > opp.y ? 1 : -1) * 70;
      }
    }
    steer(p, tx, ty, dt, 0.95);
    return;
  }

  if (myTeamHasBall) {
    // Support: hold shape, drift into space ahead of the ball.
    const ahead = p.team === 0 ? 70 : -70;
    steer(p, spot.x + ahead * 0.4, spot.y, dt, 0.85);
    return;
  }

  // Defending: the nearest outfielder presses the carrier, the rest cover.
  const carrier = ball.owner;
  const pressers = world.players
    .filter((q) => q.team === p.team && q.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  const isPresser = pressers[0] === p;
  if (isPresser && carrier) {
    steer(p, carrier.x, carrier.y, dt, 1.02);
    // A tackle when close: poke the ball loose toward our goal. A missed
    // tackle leaves the defender stumbling, so tackling is a commitment.
    if (dist(p.x, p.y, carrier.x, carrier.y) < 30 && p.tackleCd <= 0) {
      p.tackleCd = TUNE.tackleCooldown;
      if (world.rng() < TUNE.tackleStealChance) {
        const angle = Math.atan2(carrier.y - p.y, carrier.x - p.x) + Math.PI;
        kickBall(world, carrier, angle, 300, 0, null);
        world.stats.tackles++;
      } else {
        p.vx *= 0.25;
        p.vy *= 0.25;
      }
    }
  } else {
    // Cover the goal side of the ball.
    const gx = p.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const coverX = ball.x + (gx - ball.x) * 0.28;
    steer(p, coverX * 0.5 + spot.x * 0.5, spot.y, dt, 0.9);
  }
}

export function updateAI(world, dt) {
  for (const p of world.players) {
    // The human drives the ringed player — unless autopilot is on, in which
    // case the AI drives everyone (headless balance tests).
    if (p === world.controlled && world.phase === 'play' && !world.autopilot) continue;
    p.aiTimer -= dt * 0.2;
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.shootCd = Math.max(0, p.shootCd - dt);
    p.passCd = Math.max(0, p.passCd - dt);
    updateOutfieldAI(world, p, dt);
  }
}

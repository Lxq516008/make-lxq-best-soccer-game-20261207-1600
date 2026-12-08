// match.js — the match itself: kickoff, the clock, goals and full time, and
// the human's hands on the ball — move, sprint, pass, shoot and tackle.
// Stamina is the resource: sprinting drains it, tired legs lose a step.

import {
  CENTER, GOAL, MATCH_CLOCK_SECONDS, MATCH_REAL_SECONDS,
  OVERTIME_REAL_SECONDS, PITCH, TUNE,
} from './config.js';
import { kickBall, movePlayer, separatePlayers, stepBall, tryTrap } from './physics.js';
import { updateAI } from './ai.js';
import { playerSpeed } from './teams.js';
import { resetKickoff } from './world.js';
import * as input from './input.js';
import { mouse } from './input.js';
import { playBounce, playCheer, playClick, playKick, playWhistle, setCrowd } from './audio.js';

function goalXFor(team) {
  return team === 0 ? PITCH.x + PITCH.w : PITCH.x;
}

function showBanner(world, text, sub, dur = 2.2) {
  world.banner = { text, sub, t: 0, dur };
}

function burstConfetti(world, x, y, n = 90) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = 120 + world.rng() * 320;
    world.particles.push({
      kind: 'confetti',
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 140,
      t: 0,
      life: 1.2 + world.rng() * 1.1,
      c: ['#ffd23e', '#ff5d5d', '#5db4ff', '#7dff8a', '#ff9de2'][Math.floor(world.rng() * 5)],
      s: 4 + world.rng() * 5,
    });
  }
}

function burstDust(world, x, y) {
  for (let i = 0; i < 6; i++) {
    world.particles.push({
      kind: 'dust',
      x, y,
      vx: (world.rng() - 0.5) * 90,
      vy: -20 - world.rng() * 40,
      t: 0, life: 0.45, c: '#ffffff', s: 3 + world.rng() * 3,
    });
  }
}

/** Pick the teammate the pass should find, from a direction or the mouse. */
function pickPassTarget(world, passer, dirX, dirY) {
  const mates = world.players.filter((q) => q.team === passer.team && q !== passer);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - passer.x;
    const dy = m.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 36 || d > 560) continue;
    const align = (dx * dirX + dy * dirY) / (d || 1);
    let openness = 1;
    for (const opp of world.players) {
      if (opp.team === passer.team) continue;
      if (Math.hypot(opp.x - m.x, opp.y - m.y) < 64) openness -= 0.4;
    }
    const score = align * 220 - d * 0.28 + openness * 130 + (m.role === 'FW' ? 30 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

function humanPass(world) {
  const p = world.controlled;
  if (!p || !p.hasBall || p.passCd > 0) return;
  let dirX = Math.cos(p.dir);
  let dirY = Math.sin(p.dir);
  if (mouse.clicked) {
    const d = Math.hypot(mouse.x - p.x, mouse.y - p.y);
    if (d > 20) {
      dirX = (mouse.x - p.x) / d;
      dirY = (mouse.y - p.y) / d;
    }
  }
  const target = pickPassTarget(world, p, dirX, dirY);
  if (!target) return;
  const tx = target.x + target.vx * TUNE.passLead;
  const ty = target.y + target.vy * TUNE.passLead;
  const angle = Math.atan2(ty - p.y, tx - p.x);
  kickBall(world, p, angle, TUNE.passSpeed, 0, target);
  p.passCd = 0.55;
  p.dir = angle;
  world.stats.passes++;
  playKick(0.4);
  burstDust(world, p.x, p.y);
}

function humanShoot(world) {
  const p = world.controlled;
  if (!p || !p.hasBall || p.shootCd > 0) return;
  const charge = world.shotCharge;
  const gx = goalXFor(p.team);
  // Aim at the far corner from the shooter's line, with a little error.
  const gy = CENTER.y + (p.y > CENTER.y ? -1 : 1) * (GOAL.mouth * 0.26) + (world.rng() - 0.5) * 26;
  const angle = Math.atan2(gy - p.y, gx - p.x);
  kickBall(world, p, angle, TUNE.shootBaseSpeed + charge * TUNE.shootChargeSpeed, 40 + charge * TUNE.shootZ);
  p.shootCd = 1.0;
  world.stats.shots++;
  playKick(0.6 + charge * 0.4);
  burstDust(world, p.x, p.y);
}

function humanTackle(world) {
  const p = world.controlled;
  if (!p || p.hasBall || p.tackleCd > 0) return;
  const { ball } = world;
  if (!ball.owner || ball.owner.team === p.team) return;
  p.tackleCd = TUNE.tackleCooldown;
  p.tackleT = 0.22;
  p.vx += Math.cos(p.dir) * TUNE.tackleLunge;
  p.vy += Math.sin(p.dir) * TUNE.tackleLunge;
  const d = Math.hypot(p.x - ball.owner.x, p.y - ball.owner.y);
  if (d < TUNE.tackleRange + 14 && world.rng() < TUNE.tackleStealChance) {
    const angle = Math.atan2(ball.owner.y - p.y, ball.owner.x - p.x) + Math.PI * 0.85;
    kickBall(world, ball.owner, angle, 320, 0, null);
    world.stats.tackles++;
    playKick(0.3);
  }
}

/** Drive the controlled player from the keyboard. */
function updateHuman(world, dt) {
  const p = world.controlled;
  if (!p) return;
  const mv = input.moveVector();
  const wantSprint = (input.isDown('ShiftLeft') || input.isDown('ShiftRight')) && p.stamina > TUNE.staminaSprintFloor;
  const sprinting = wantSprint && (mv.x !== 0 || mv.y !== 0);
  const sp = playerSpeed(p, sprinting);
  p.vx += (mv.x * sp - p.vx) * Math.min(1, 10 * dt);
  p.vy += (mv.y * sp - p.vy) * Math.min(1, 10 * dt);
  if (mv.x !== 0 || mv.y !== 0) p.dir = Math.atan2(mv.y, mv.x);
  if (sprinting) p.stamina = Math.max(0, p.stamina - TUNE.staminaDrain * dt);
  else p.stamina = Math.min(100, p.stamina + (mv.x === 0 && mv.y === 0 ? TUNE.staminaWalkRegen : TUNE.staminaRegen) * dt);
  p.tackleCd = Math.max(0, p.tackleCd - dt);
  p.shootCd = Math.max(0, p.shootCd - dt);
  p.passCd = Math.max(0, p.passCd - dt);
  if (p.tackleT > 0) p.tackleT -= dt;

  // Pass on Space or a mouse click; shoot while X / J is held, release to fire.
  if (input.wasPressed('Space') || mouse.clicked) humanPass(world);
  if (input.wasPressed('KeyX') || input.wasPressed('KeyJ')) {
    if (p.hasBall) {
      world.shotCharging = true;
      world.shotCharge = 0;
    }
  }
  if (world.shotCharging) {
    if (input.isDown('KeyX') || input.isDown('KeyJ')) {
      world.shotCharge = Math.min(1, world.shotCharge + dt / TUNE.shootMaxCharge);
    } else {
      humanShoot(world);
      world.shotCharging = false;
      world.shotCharge = 0;
    }
  }
  if (input.wasPressed('KeyC') || input.wasPressed('KeyK')) humanTackle(world);
}

/** Switch control to the teammate best placed to win the ball back. */
function autoSwitch(world) {
  const { ball } = world;
  if (ball.owner && ball.owner.team === 0) {
    if (world.controlled !== ball.owner) world.controlled = ball.owner;
    return;
  }
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== 0 || p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && best !== world.controlled) world.controlled = best;
}

function onGoal(world, scoringTeam) {
  const scorer = world.ball.lastTouch === scoringTeam
    ? world.players.find((p) => p.team === scoringTeam && p.hasBall) : null;
  void scorer;
  world.score[scoringTeam]++;
  world.stats.goals[scoringTeam]++;
  world.phase = 'goal';
  world.phaseT = 0;
  world.crowdExcite = 1;
  world.goalScorer = scoringTeam;
  const gx = scoringTeam === 0 ? PITCH.x + PITCH.w : PITCH.x;
  burstConfetti(world, gx, CENTER.y, 130);
  burstConfetti(world, CENTER.x, CENTER.y - 120, 60);
  playCheer();
  playWhistle(1);
  setCrowd(1);
  showBanner(world, 'GOAL!', scoringTeam === 0
    ? 'Azure Falcons find the net — the crowd is on its feet'
    : 'Crimson Vipers strike — silence in the Azure end', 2.6);
}

function endMatch(world) {
  world.phase = 'fulltime';
  world.phaseT = 0;
  playWhistle(3);
  setCrowd(world.score[0] > world.score[1] ? 0.8 : 0.35);
  const [a, b] = world.score;
  const result = a > b ? 'AZURE FALCONS WIN' : a < b ? 'CRIMSON VIPERS WIN' : 'DEAD LEVEL — A DRAW';
  showBanner(world, 'FULL TIME', `${a} – ${b} · ${result}`, 999);
}

function updateParticles(world, dt) {
  for (const pt of world.particles) {
    pt.t += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'confetti') pt.vy += 260 * dt;
  }
  world.particles = world.particles.filter((pt) => pt.t < pt.life);
}

function updateCrowd(world, dt) {
  world.crowdExcite = Math.max(world.phase === 'goal' ? 0.9 : 0.22, world.crowdExcite - dt * 0.25);
}

export function startMatch(world) {
  world.phase = 'play';
  world.phaseT = 0;
  world.time = 0;
  world.overtime = false;
  world.score = [0, 0];
  world.stats = { passes: 0, shots: 0, tackles: 0, goals: [0, 0], saves: 0, shotsByTeam: [0, 0] };
  resetKickoff(world, 0);
  playWhistle(1);
  setCrowd(0.3);
  showBanner(world, 'KICK OFF', 'Azure Falcons vs Crimson Vipers — 90:00 on the clock', 2.0);
}

export function updateMatch(world, dt) {
  if (world.banner) {
    world.banner.t += dt;
    if (world.banner.t > world.banner.dur) world.banner = null;
  }
  updateParticles(world, dt);
  updateCrowd(world, dt);

  if (world.phase === 'title') {
    // Idle sway behind the title screen: the ball sits on the spot.
    for (const p of world.players) {
      p.vx *= 0.9;
      p.vy *= 0.9;
    }
    if (input.wasPressed('Enter') || input.wasPressed('Space') || mouse.clicked) {
      playClick();
      startMatch(world);
    }
    return;
  }

  if (world.phase === 'fulltime') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter')) {
      playClick();
      world.phase = 'title';
      world.phaseT = 0;
      resetKickoff(world, 0);
      world.score = [0, 0];
      world.time = 0;
      world.overtime = false;
      world.stats = { passes: 0, shots: 0, tackles: 0, goals: [0, 0], saves: 0, shotsByTeam: [0, 0] };
    }
    return;
  }

  if (world.phase === 'goal') {
    world.phaseT += dt;
    stepBall(world, dt);
    for (const p of world.players) movePlayer(p, dt);
    if (world.phaseT > 2.6) {
      if (world.overtime) {
        // Golden goal: the celebration is the end of the match.
        endMatch(world);
        return;
      }
      const conceding = world.goalScorer === 0 ? 1 : 0;
      resetKickoff(world, conceding);
      world.phase = 'play';
      world.phaseT = 0;
      playWhistle(1);
    }
    return;
  }

  // Play (and golden-goal overtime).
  world.phaseT += dt;
  world.time += dt;
  if (!world.autopilot) updateHuman(world, dt);
  updateAI(world, dt);
  autoSwitch(world);
  for (const p of world.players) movePlayer(p, dt);
  separatePlayers(world.players);
  const ev = stepBall(world, dt);
  if (ev === 'bounce') playBounce();
  const trapped = tryTrap(world);
  if (trapped && trapped.team === 0) world.controlled = trapped;
  if (ev === 'goal0') onGoal(world, 0);
  else if (ev === 'goal1') onGoal(world, 1);

  // The clock: 90:00 ends it, unless level — then golden goal decides it.
  if (!world.overtime && world.time >= MATCH_REAL_SECONDS) {
    if (world.score[0] === world.score[1]) {
      world.overtime = true;
      world.time = MATCH_REAL_SECONDS;
      showBanner(world, 'GOLDEN GOAL', 'Level at 90:00 — next goal wins it', 2.6);
      playWhistle(2);
    } else {
      endMatch(world);
    }
  } else if (world.overtime && world.time >= MATCH_REAL_SECONDS + OVERTIME_REAL_SECONDS) {
    endMatch(world);
  }
}

// Re-exported for the screenshot stager.
export { MATCH_CLOCK_SECONDS };

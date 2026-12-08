// teams.js — builds each side's five players from its formation and keeps them
// in shape: home spots slide toward the ball so the team moves as a unit.

import { FORMATION, NUMBERS, PITCH, TEAMS, TUNE } from './config.js';

export function formationSpot(team, index, ballX, ballY) {
  const [fx, fy] = FORMATION[index];
  // Mirror for the team attacking left.
  const xFrac = team === 0 ? fx : 1 - fx;
  // The block slides toward the ball: press up the pitch, drop back to defend.
  const shiftX = ((ballX - (PITCH.x + PITCH.w / 2)) / PITCH.w) * 0.34;
  const shiftY = ((ballY - (PITCH.y + PITCH.h / 2)) / PITCH.h) * 0.22;
  const x = PITCH.x + xFrac * PITCH.w + shiftX * PITCH.w * 0.5;
  const y = PITCH.y + fy * PITCH.h + shiftY * PITCH.h * 0.5;
  return { x, y };
}

export function buildPlayers(team) {
  const players = [];
  for (let i = 0; i < FORMATION.length; i++) {
    const spot = formationSpot(team, i, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    players.push({
      id: team * 10 + i,
      team,
      index: i,
      role: FORMATION[i][2],
      number: NUMBERS[i],
      x: spot.x,
      y: spot.y,
      vx: 0,
      vy: 0,
      dir: team === 0 ? 0 : Math.PI, // facing the goal they attack
      stamina: 100,
      hasBall: false,
      tackleCd: 0,
      tackleT: 0,
      passCd: 0,
      shootCd: 0,
      aiTimer: Math.random() * 0.4,
      skin: TEAMS[team].skin[i % TEAMS[team].skin.length],
      // Goalkeeper dive state.
      diveX: 0,
      diveY: 0,
      diveT: 0,
    });
  }
  return players;
}

/** Speed of a player right now: sprinting costs stamina, tired legs are slower. */
export function playerSpeed(p, sprinting) {
  let s = TUNE.walkSpeed * (p.hasBall ? TUNE.dribbleMult : 1);
  if (sprinting) s *= TUNE.sprintMult;
  if (p.stamina < 30) s *= TUNE.lowStaminaSpeed;
  if (p.role === 'GK') s *= 0.92;
  return s;
}

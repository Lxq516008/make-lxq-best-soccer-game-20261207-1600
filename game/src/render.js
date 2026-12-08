// render.js — everything the eye sees: the stadium, the striped pitch with
// its markings, the two goals and nets, the crowd, the players in readable
// kits, the ball with its shadow and trail, and the scoreboard, banners and
// title and full-time screens.

import {
  BALL_R, CANVAS_H, CANVAS_W, CENTER, GOAL, GOAL_Y0, GOAL_Y1,
  MATCH_REAL_SECONDS, PITCH, PLAYER_R, TEAMS,
} from './config.js';
import { clockText } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, world, t) {
  // Bowl walls and the crowd, bouncing with excitement on a goal.
  for (const stand of [0, 1]) {
    const y0 = stand === 0 ? 64 : 612;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + 44);
    g.addColorStop(0, '#1d2b4a');
    g.addColorStop(1, '#141d33');
    ctx.fillStyle = g;
    ctx.fillRect(56, y0, 1168, 44);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeRect(56.5, y0 + 0.5, 1168, 44);
  }
  const jump = world.crowdExcite;
  for (const s of world.crowd) {
    const bounce = Math.abs(Math.sin(t * 5 + s.ph)) * jump * 7;
    ctx.fillStyle = s.c;
    ctx.beginPath();
    ctx.arc(s.x, s.y - bounce, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoards(ctx) {
  const ads = [
    ['GOLDEN BOOT BLITZ', '#ffd23e', 190],
    ['MAKE.FUN CUP', '#5db4ff', 490],
    ['AZURE FALCONS', '#7dff8a', 790],
    ['CRIMSON VIPERS', '#ff9de2', 1090],
  ];
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [text, c, x] of ads) {
    ctx.fillStyle = '#0d1526';
    rr(ctx, x - 105, 668, 210, 22, 4);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.fillText(text, x, 680);
  }
}

function drawPitch(ctx) {
  // Mowing stripes.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 12, PITCH.y, PITCH.w / 12 + 1, PITCH.h);
  }
  // Surround.
  ctx.fillStyle = '#247a3d';
  ctx.fillRect(PITCH.x - 10, PITCH.y - 10, PITCH.w + 20, 10);
  ctx.fillRect(PITCH.x - 10, PITCH.y + PITCH.h, PITCH.w + 20, 10);
  // Line markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(CENTER.x, PITCH.y);
  ctx.lineTo(CENTER.x, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and arcs, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), CENTER.y - 132, 150, 264);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), CENTER.y - 78, 62, 156);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, CENTER.y, 62, side === 0 ? -Math.PI / 3.4 : Math.PI - Math.PI / 3.4, side === 0 ? Math.PI / 3.4 : Math.PI + Math.PI / 3.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [
    [PITCH.x, PITCH.y], [PITCH.x + PITCH.w, PITCH.y],
    [PITCH.x, PITCH.y + PITCH.h], [PITCH.x + PITCH.w, PITCH.y + PITCH.h],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    // Net, drawn as a fine grid so the goal reads as a goal.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x0, GOAL_Y0, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let x = x0; x <= x0 + GOAL.depth; x += 7) {
      ctx.beginPath();
      ctx.moveTo(x, GOAL_Y0);
      ctx.lineTo(x, GOAL_Y1);
      ctx.stroke();
    }
    for (let y = GOAL_Y0; y <= GOAL_Y1; y += 7) {
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + GOAL.depth, y);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = GOAL.post;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(PITCH.x + (side === 0 ? 0 : PITCH.w), GOAL_Y0);
    ctx.lineTo(PITCH.x + (side === 0 ? 0 : PITCH.w), GOAL_Y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(PITCH.x + (side === 0 ? 0 : PITCH.w), GOAL_Y0);
    ctx.lineTo(x0, GOAL_Y0);
    ctx.moveTo(PITCH.x + (side === 0 ? 0 : PITCH.w), GOAL_Y1);
    ctx.lineTo(x0, GOAL_Y1);
    ctx.stroke();
  }
}

function drawBall(ctx, world) {
  const { ball } = world;
  // Trail: a fading pass or shot line.
  if (ball.trail.length > 1) {
    for (let i = ball.trail.length - 1; i >= 1; i--) {
      const p = ball.trail[i];
      const a = (1 - i / ball.trail.length) * 0.55;
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ball.trail[i - 1].x, ball.trail[i - 1].y - (ball.trail[i - 1].z || 0) * 0.45);
      ctx.lineTo(p.x, p.y - (p.z || 0) * 0.45);
      ctx.stroke();
    }
  }
  const lift = ball.z * 0.45;
  const by = ball.y - lift;
  // Shadow stays on the grass and shrinks as the ball rises.
  const shScale = Math.max(0.45, 1 - ball.z / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL_R * shScale, (BALL_R * 0.45) * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball: white with black patches, growing a touch as it rises.
  const r = BALL_R * (1 + ball.z / 500);
  const g = ctx.createRadialGradient(ball.x - 3, by - 4, 1, ball.x, by, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#cfd6de');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ball.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(ball.x, by, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r * 0.72, by + Math.sin(a) * r * 0.72, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, world, p, t) {
  const team = TEAMS[p.team];
  const isControlled = world.controlled === p;
  const isCarrier = world.ball.owner === p;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R * 0.8, PLAYER_R * 0.95, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Control ring and arrow.
  if (isControlled && world.phase === 'play') {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 7 + Math.sin(t * 6) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 22);
    ctx.lineTo(p.x - 7, p.y - PLAYER_R - 12);
    ctx.lineTo(p.x + 7, p.y - PLAYER_R - 12);
    ctx.closePath();
    ctx.fill();
  }
  // Body: kit circle with a darker ring, head, number.
  const g = ctx.createRadialGradient(p.x - 4, p.y - 5, 2, p.x, p.y, PLAYER_R);
  g.addColorStop(0, team.kit);
  g.addColorStop(1, team.kitDark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.dir) * (PLAYER_R + 3), p.y + Math.sin(p.dir) * (PLAYER_R + 3));
  ctx.stroke();
  // Head.
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 6);
  // Tackle flash.
  if (p.tackleT > 0) {
    ctx.strokeStyle = 'rgba(255,210,62,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Stamina bar under the controlled player.
  if (isControlled && world.phase === 'play') {
    const w = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, p.x - w / 2, p.y + PLAYER_R + 8, w, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = p.stamina > 30 ? '#7dff8a' : '#ff5d5d';
    rr(ctx, p.x - w / 2, p.y + PLAYER_R + 8, w * (p.stamina / 100), 5, 2.5);
    ctx.fill();
  }
  void isCarrier;
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const a = Math.max(0, 1 - pt.t / pt.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.c;
    if (pt.kind === 'confetti') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.t * 9);
      ctx.fillRect(-pt.s / 2, -pt.s / 4, pt.s, pt.s / 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.s * a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, world) {
  const [a, b] = world.score;
  ctx.fillStyle = 'rgba(8,14,28,0.92)';
  rr(ctx, 440, 8, 400, 56, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  rr(ctx, 440, 8, 400, 56, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Row 1: AZR  2 – 1  CRI
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#7db8ff';
  ctx.fillText('AZR', 512, 28);
  ctx.fillStyle = '#ff8a86';
  ctx.fillText('CRI', 768, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${a}  –  ${b}`, 640, 28);
  // Row 2: clock and half.
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = world.overtime ? '#ffd23e' : '#c8d4e8';
  const half = world.phase === 'fulltime'
    ? 'FULL TIME'
    : world.overtime ? 'GOLDEN GOAL'
    : world.time >= MATCH_REAL_SECONDS / 2 ? '2ND HALF' : '1ST HALF';
  ctx.fillText(`${clockText(world)}  ·  ${half}`, 640, 51);
}

function drawHud(ctx, world) {
  // Top-left: stamina of the controlled player.
  const p = world.controlled;
  if (p && world.phase === 'play') {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8,14,28,0.85)';
    rr(ctx, 64, 10, 300, 46, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`#${p.number} ${p.role} · STAMINA`, 76, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(ctx, 76, 34, 180, 8, 4);
    ctx.fill();
    ctx.fillStyle = p.stamina > 30 ? '#7dff8a' : '#ff5d5d';
    rr(ctx, 76, 34, 180 * (p.stamina / 100), 8, 4);
    ctx.fill();
    ctx.fillStyle = '#c8d4e8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${Math.round(p.stamina)}%`, 264, 38);
  }
  // Top-right: keys.
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#c8d4e8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Move WASD / Arrows · Pass SPACE / Click', 1216, 24);
  ctx.fillText('Shoot hold X · Tackle C · Sprint SHIFT', 1216, 44);
  // Shot power meter while charging.
  if (world.shotCharging && world.phase === 'play') {
    const w = 220;
    const x = CANVAS_W / 2 - w / 2;
    const y = 640;
    ctx.fillStyle = 'rgba(8,14,28,0.9)';
    rr(ctx, x - 10, y - 22, w + 20, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOT POWER — release to strike', CANVAS_W / 2, y - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(ctx, x, y + 2, w, 10, 5);
    ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7dff8a');
    grad.addColorStop(0.6, '#ffd23e');
    grad.addColorStop(1, '#ff5d5d');
    ctx.fillStyle = grad;
    rr(ctx, x, y + 2, w * world.shotCharge, 10, 5);
    ctx.fill();
  }
}

function drawBanner(ctx, world) {
  const b = world.banner;
  if (!b) return;
  const a = b.t < 0.25 ? b.t / 0.25 : b.t > b.dur - 0.4 ? Math.max(0, (b.dur - b.t) / 0.4) : 1;
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Big text with a dark plate so it reads over the pitch.
  ctx.font = '900 64px system-ui, sans-serif';
  const w = ctx.measureText(b.text).width + 90;
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  rr(ctx, CANVAS_W / 2 - w / 2, 268, w, 96, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  rr(ctx, CANVAS_W / 2 - w / 2, 268, w, 96, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(b.text, CANVAS_W / 2, 306);
  if (b.sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(b.sub, CANVAS_W / 2, 340);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world, t) {
  ctx.fillStyle = 'rgba(6,10,22,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('GOLDEN BOOT', CANVAS_W / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('BLITZ', CANVAS_W / 2, 306);
  ctx.fillStyle = '#c8d4e8';
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('5-a-side arcade soccer · through-passes, stamina sprints & 90-second shootouts', CANVAS_W / 2, 372);
  ctx.fillStyle = '#7db8ff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('AZURE FALCONS  vs  CRIMSON VIPERS', CANVAS_W / 2, 414);
  const pulse = 0.65 + Math.sin(t * 3.2) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO KICK OFF', CANVAS_W / 2, 486);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#c8d4e8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Move  WASD / Arrows      Pass  SPACE or Click      Shoot  hold X, release to strike', CANVAS_W / 2, 540);
  ctx.fillText('Tackle  C      Sprint  SHIFT (drains stamina)      First to lead at 90:00 wins — level goes to golden goal', CANVAS_W / 2, 568);
  void world;
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(6,10,22,0.66)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const [a, b] = world.score;
  const winner = a > b ? 'AZURE FALCONS WIN' : a < b ? 'CRIMSON VIPERS WIN' : 'HONOURS EVEN';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText(`${a}  –  ${b}`, CANVAS_W / 2, 316);
  ctx.fillStyle = '#7dff8a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(winner, CANVAS_W / 2, 396);
  ctx.fillStyle = '#c8d4e8';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(
    `Passes ${world.stats.passes}   ·   Shots ${world.stats.shots}   ·   Tackles ${world.stats.tackles}`,
    CANVAS_W / 2, 448,
  );
  const pulse = 0.65 + Math.sin(Date.now() / 300) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('PRESS R FOR A REMATCH', CANVAS_W / 2, 512);
  ctx.globalAlpha = 1;
}

export function render(ctx, world, t) {
  // Stadium background.
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  bg.addColorStop(0, '#0a1226');
  bg.addColorStop(1, '#0d1a30');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawStands(ctx, world, t);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players, ball on top, then particles.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, world, p, t);
  drawBall(ctx, world);
  drawParticles(ctx, world);
  drawScoreboard(ctx, world);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  drawBoards(ctx);
  if (world.phase === 'title') drawTitle(ctx, world, t);
  if (world.phase === 'fulltime') drawFullTime(ctx, world);
}

// config.js — every tuning number and team definition for Golden Boot Blitz.
// One place to tune the match: pitch size, speeds, stamina, clock and teams.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The pitch, in canvas pixels. Goals sit on the left (x = PITCH.x) and right edges.
export const PITCH = { x: 64, y: 108, w: 1152, h: 504 };
export const GOAL = { mouth: 168, depth: 30, post: 7 };
export const GOAL_Y0 = PITCH.y + PITCH.h / 2 - GOAL.mouth / 2;
export const GOAL_Y1 = PITCH.y + PITCH.h / 2 + GOAL.mouth / 2;
export const CENTER = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

// A 120-second real match reads as a 90:00 full match on the clock.
export const MATCH_REAL_SECONDS = 120;
export const MATCH_CLOCK_SECONDS = 90 * 60;
export const OVERTIME_REAL_SECONDS = 30;

export const PLAYER_R = 15;
export const BALL_R = 9;

// Movement and ball tuning.
export const TUNE = {
  walkSpeed: 255,
  sprintMult: 1.45,
  dribbleMult: 0.95,
  accel: 2600,
  friction: 3.2,
  ballFriction: 1.15,
  ballStopSpeed: 14,
  passSpeed: 640,
  passLead: 0.32,
  shootBaseSpeed: 720,
  shootChargeSpeed: 560,
  shootMaxCharge: 0.85,
  shootZ: 150,
  tackleLunge: 560,
  tackleRange: 30,
  tackleCooldown: 1.6,
  tackleStealChance: 0.45,
  trapRadius: 27,
  interceptRadius: 21,
  staminaDrain: 30,
  staminaRegen: 13,
  staminaWalkRegen: 20,
  staminaSprintFloor: 18,
  lowStaminaSpeed: 0.82,
  gkCatchSpeed: 380,
  gkDiveSpeed: 520,
  aiShootRange: 340,
  aiShootChance: 0.8,
  aiPassChance: 1.0,
};

// Two original clubs. Team 0 attacks right, team 1 attacks left.
export const TEAMS = [
  {
    name: 'AZURE FALCONS',
    short: 'AZR',
    kit: '#2f7fe0',
    kitDark: '#175aab',
    trim: '#ffffff',
    skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f7d7ae'],
  },
  {
    name: 'CRIMSON VIPERS',
    short: 'CRI',
    kit: '#e0403c',
    kitDark: '#a8231f',
    trim: '#ffd23e',
    skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f7d7ae'],
  },
];

// Formation spots, as fractions of the pitch, for the team attacking right.
// [x, y, role] — GK, two defenders, one midfielder, one forward.
export const FORMATION = [
  [0.055, 0.5, 'GK'],
  [0.30, 0.26, 'DF'],
  [0.30, 0.74, 'DF'],
  [0.52, 0.5, 'MF'],
  [0.74, 0.5, 'FW'],
];

export const NUMBERS = [1, 4, 5, 8, 10];

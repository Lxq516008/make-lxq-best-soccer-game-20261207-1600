// input.js — keyboard state with edge detection (pressed / released this frame)
// plus a mouse position for click-to-pass. Arrow keys and WASD both move.

const keys = new Set();
const pressed = new Set();
const released = new Set();
export const mouse = { x: 0, y: 0, clicked: false, down: false };

const MOVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (MOVE_KEYS.includes(e.code) || e.code === 'Space') e.preventDefault();
    if (!e.repeat) {
      keys.add(e.code);
      pressed.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    released.add(e.code);
  });
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('pointerdown', (e) => {
    mouse.down = true;
    mouse.clicked = true;
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });
}

export function isDown(code) {
  return keys.has(code);
}

export function wasPressed(code) {
  return pressed.has(code);
}

export function wasReleased(code) {
  return released.has(code);
}

/** Movement vector from WASD / arrows, normalized. */
export function moveVector() {
  let x = 0;
  let y = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}

/** Clear the per-frame edge sets. Call once per frame after updates. */
export function endFrame() {
  pressed.clear();
  released.clear();
  mouse.clicked = false;
}

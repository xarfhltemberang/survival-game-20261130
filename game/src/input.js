// Keyboard and mouse: WASD/arrows to move, E or mouse to gather,
// click or Space to strike, F to eat, 1-4 to build, P to pause, R to restart.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    gather: false,
    mouseHeld: false,
    mouseActive: false,
    mouseX: 0, mouseY: 0,
    pressed: new Set(), // keys pressed since last frame, consumed by main
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'gather',
};

export function attachInput(input, canvas, onAction) {
  window.addEventListener('keydown', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) { input[dir] = true; event.preventDefault(); }
    if (!event.repeat) input.pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    onAction(event.code);
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) input[dir] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      input.mouseHeld = true;
      onAction('MouseClick');
    }
  });
  window.addEventListener('mouseup', () => { input.mouseHeld = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

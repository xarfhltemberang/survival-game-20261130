// Emberfall — entry point. Wires input, the loop and the staged screenshot
// scenes together, and keeps the game running at a fixed simulation step.
import { VIEW } from './config.js';
import { build, recipeByKey } from './crafting.js';
import { ensurePack, stepWolves } from './enemies.js';
import { attachInput, createInput } from './input.js';
import { attack, createPlayer, eatBerry, stepPlayer } from './player.js';
import { createCamera, render } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

// Fit the 1280x800 playfield into any window without stretching it:
// letterbox on a dark background instead of squashing the art.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW.width * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW.height * scale) / 2)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const world = createWorld();
world.camera = createCamera();
world.player = createPlayer(world);
const input = createInput();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

function announce(text) {
  status.textContent = text;
}

function onAction(code) {
  if (shot) return; // staged scenes do not take input
  if (!world.started) {
    if (code === 'Enter' || code === 'MouseClick' || code === 'Space') {
      world.started = true;
      announce('Emberfall started. Gather wood, stone and berries before dark.');
    }
    return;
  }
  if (world.over) {
    if (code === 'KeyR') restart();
    return;
  }
  if (code === 'KeyP') {
    world.paused = !world.paused;
    announce(world.paused ? 'Paused.' : 'Resumed.');
    return;
  }
  if (world.paused) return;
  if (code === 'KeyF') eatBerry(world, world.player);
  if (code === 'Space' || code === 'MouseClick') attack(world, world.player);
  const recipe = recipeByKey(code.replace('Digit', ''));
  if (recipe) build(world, world.player, recipe.id);
}

function restart() {
  const fresh = createWorld();
  fresh.camera = world.camera;
  fresh.player = createPlayer(fresh);
  Object.assign(world, fresh);
  world.started = true;
  announce('A new day in the vale.');
}

attachInput(input, canvas, onAction);

if (shot) {
  stageShot(shot, world);
  // Staged scenes hold still: render one settled frame, no simulation.
  render(ctx, world);
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (world.started && !world.paused && !world.over) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        stepWorld(world, STEP);
        stepPlayer(world, world.player, input, STEP);
        stepWolves(world, world.player, STEP);
        ensurePack(world, world.player);
        input.pressed.clear();
      }
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Expose a little state for playtests and debugging.
window.__emberfall = { world, input };

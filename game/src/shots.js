// Staged screenshot scenes (?shot=day|night|build|danger). Each one sets the
// world up through the game's own rules — the same spawn, gather and build
// functions real play uses — so every shot is a real render of the game.
import { build, recipeById } from './crafting.js';
import { spawnWolf } from './enemies.js';
import { createPlayer, strikeResource } from './player.js';
import { addFloater, addToast, nearestResource } from './world.js';

function give(player, wood, stone, berry) {
  player.inventory.wood = wood;
  player.inventory.stone = stone;
  player.inventory.berry = berry;
}

/** Fell the nearest tree and rock, pick a bush: real gathering, staged by hand. */
function gatherSome(world, player) {
  for (let i = 0; i < 3; i += 1) {
    const tree = nearestResource(world, player.x, player.y, 4000);
    if (tree) { tree.hp = 1; strikeResource(world, player, tree); }
  }
  const rock = world.resources.find((r) => r.kind === 'rock' && r.hp > 0);
  if (rock) { rock.hp = 1; strikeResource(world, player, rock); }
  const bush = world.resources.find((r) => r.kind === 'bush' && r.hp > 0);
  if (bush) { bush.hp = 1; strikeResource(world, player, bush); }
}

function placePlayer(world, player, x, y) {
  player.x = x;
  player.y = y;
  world.camera.x = Math.max(0, Math.min(2600 - 1280, x - 640));
  world.camera.y = Math.max(0, Math.min(1900 - 800, y - 400));
}

function setTime(world, cycle) {
  world.cycle = cycle;
  world.duskWarned = true;
}

/** Build the named scene and return the screen state to draw. */
export function stageShot(name, world) {
  const player = createPlayer(world);
  world.player = player;
  world.started = true;
  world.weather = 'clear';
  world.rain = [];
  world.toasts = [];
  world.floaters = [];
  const cx = world.clearing.x;
  const cy = world.clearing.y;

  if (name === 'night') {
    // Night at the campfire: wolves circle the light, torch lit, hunger low.
    setTime(world, 0.78);
    give(player, 7, 4, 3);
    placePlayer(world, player, cx + 60, cy + 90);
    player.angle = Math.PI * 0.75;
    player.inventory.torch = 1;
    player.hasTorch = true;
    player.health = 82;
    player.hunger = 41;
    player.warmth = 58;
    build(world, player, 'campfire');
    spawnWolf(world, cx - 170, cy - 60);
    spawnWolf(world, cx + 230, cy - 140);
    spawnWolf(world, cx + 120, cy + 260);
    world.wolves[0].angle = Math.atan2(player.y - world.wolves[0].y, player.x - world.wolves[0].x);
    addToast(world, 'Night — wolves hunt. Stay by the fire!', '#ff9a7a');
    return;
  }
  if (name === 'build') {
    // Late afternoon: campfire and lean-to built, spear crafted, stores full.
    setTime(world, 0.44);
    give(player, 16, 10, 8);
    placePlayer(world, player, cx + 40, cy + 130);
    player.angle = -Math.PI / 2;
    player.health = 96;
    player.hunger = 78;
    player.warmth = 100;
    build(world, player, 'campfire');
    player.angle = Math.PI * 0.15;
    build(world, player, 'leanto');
    build(world, player, 'spear');
    player.inventory.torch = 1;
    player.hasTorch = true;
    world.floaters = []; // toasts already tell the story; keep the camp clear
    addToast(world, 'Campfire + lean-to built — the camp is ready for night', '#d8f7c9');
    return;
  }
  if (name === 'danger') {
    // A wolf lunges at dusk while the survivor swings the axe, health low.
    setTime(world, 0.58);
    give(player, 6, 4, 1);
    placePlayer(world, player, cx, cy + 60);
    player.health = 34;
    player.hunger = 52;
    player.warmth = 71;
    player.swing = 0.6;
    player.hurtFlash = 0.12;
    const wolf = spawnWolf(world, cx + 78, cy + 24);
    wolf.angle = Math.atan2(player.y - wolf.y, player.x - wolf.x);
    wolf.hp = 38;
    const wolf2 = spawnWolf(world, cx - 210, cy - 120);
    wolf2.angle = Math.atan2(player.y - wolf2.y, player.x - wolf2.x);
    player.angle = Math.atan2(wolf.y - player.y, wolf.x - player.x);
    player.angle = Math.PI; // face away so the campfire lands behind the fight
    build(world, player, 'campfire');
    player.angle = Math.atan2(wolf.y - player.y, wolf.x - player.x);
    world.floaters = []; // clear the build floater so the fight reads clean
    addToast(world, 'A wolf lunges! Strike back (Space)', '#ff8a7a');
    addFloater(world, wolf.x, wolf.y - 30, '-22', '#ffb3a0');
    return;
  }
  // Default: 'day' — bright morning, mid-gather at a tree with a full HUD.
  setTime(world, 0.16);
  give(player, 5, 3, 4);
  placePlayer(world, player, cx - 30, cy + 120);
  gatherSome(world, player);
  const tree = nearestResource(world, player.x, player.y, 4000);
  if (tree) {
    placePlayer(world, player, tree.x - 55, tree.y + 70);
    player.gatherTarget = tree;
    player.gatherProgress = 0.62;
    player.angle = Math.atan2(tree.y - player.y, tree.x - player.x);
    tree.hp = 2;
  }
  player.health = 100;
  player.hunger = 86;
  player.warmth = 100;
  addFloater(world, player.x + 60, player.y - 60, '+3 Wood', '#ffe9a8');
  addToast(world, 'Gather wood, stone and berries — build before dark', '#d8f7c9');
}

// The survivor: movement, gathering, fighting, eating and the slow drain
// of hunger and warmth that makes every choice a trade-off.
import { PLAYER, RESOURCE, WORLD } from './config.js';
import { addFloater, addToast, dist, inLake, isDay, isNight, nearestResource, nearestStructure } from './world.js';
import { playChop, playEat, playHurt, playPickup } from './audio.js';

export function createPlayer(world) {
  return {
    x: world.clearing.x,
    y: world.clearing.y + 40,
    angle: -Math.PI / 2,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    warmth: PLAYER.maxWarmth,
    inventory: { wood: 2, stone: 1, berry: 2, torch: 0, spear: 0 },
    hasTorch: false,
    gatherTarget: null,
    gatherProgress: 0,
    attackCooldown: 0,
    swing: 0, // 0..1 swing animation
    hurtFlash: 0,
    moving: false,
  };
}

/** Step the player one frame: move, drain stats, gather, swing, regen. */
export function stepPlayer(world, player, input, dt) {
  if (world.over) return;
  const speed = PLAYER.speed * (player.hunger < 20 ? 0.8 : 1);
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  player.moving = mx !== 0 || my !== 0;
  if (player.moving) {
    const len = Math.hypot(mx, my);
    const nx = player.x + (mx / len) * speed * dt;
    const ny = player.y + (my / len) * speed * dt;
    if (!blocked(world, nx, player.y)) player.x = nx;
    if (!blocked(world, player.x, ny)) player.y = ny;
    player.angle = Math.atan2(my, mx);
  }
  // Face the mouse when it has moved recently; keyboard-only players face travel.
  if (input.mouseActive) player.angle = Math.atan2(input.mouseY - player.y + world.camera.y, input.mouseX - player.x + world.camera.x);

  // Hunger always falls; a full belly heals, an empty one kills.
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrain * dt);
  if (player.hunger <= 0) {
    player.health -= PLAYER.starveDamage * dt;
    if (Math.random() < dt * 0.4) addToast(world, 'Starving! Eat berries (F).', '#ff8a7a');
  } else if (player.hunger > 50) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.healthRegenFed * dt);
  }

  // Cold: night drains warmth unless a fire or a lit torch is close.
  const nearFire = nearestStructure(world, player.x, player.y, 'campfire');
  const warm = isDay(world) || (nearFire && nearFire.distance < 170) || player.hasTorch;
  const rain = world.weather === 'rain';
  if (isNight(world) && !warm) {
    player.warmth = Math.max(0, player.warmth - PLAYER.coldDrain * (rain ? 1.5 : 1) * dt);
  } else if (warm) {
    player.warmth = Math.min(PLAYER.maxWarmth, player.warmth + (isDay(world) ? PLAYER.warmthRegenDay : 4) * dt);
  }
  if (player.warmth <= 0) {
    player.health -= PLAYER.freezeDamage * dt;
    if (Math.random() < dt * 0.4) addToast(world, 'Freezing! Get to a campfire.', '#9fc4ff');
  }

  // A lean-to nearby mends the survivor.
  const shelter = nearestStructure(world, player.x, player.y, 'leanto');
  if (shelter && shelter.distance < 150) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.healthRegenNearFire * dt);
  }
  if (nearFire && nearFire.distance < 170) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.healthRegenNearFire * dt);
  }

  if (player.attackCooldown > 0) player.attackCooldown -= dt;
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt * 3.2);
  if (player.hurtFlash > 0) player.hurtFlash -= dt;

  // Gathering: hold E (or hold the mouse) beside a resource.
  const target = nearestResource(world, player.x, player.y, PLAYER.gatherRange);
  player.gatherTarget = target;
  if ((input.gather || input.mouseHeld) && target) {
    const def = RESOURCE[target.kind];
    player.gatherProgress += dt / def.hitTime;
    if (player.gatherProgress >= 1) {
      player.gatherProgress = 0;
      strikeResource(world, player, target);
    }
  } else {
    player.gatherProgress = 0;
  }

  if (player.health <= 0) {
    player.health = 0;
    world.over = true;
    addToast(world, `The vale claims another — you survived ${world.day} day${world.day === 1 ? '' : 's'}.`, '#ff8a7a');
  }
}

function blocked(world, x, y) {
  if (x < 30 || y < 30 || x > WORLD.width - 30 || y > WORLD.height - 30) return true;
  if (inLake(world, x, y, 6)) return true;
  for (const r of world.resources) {
    if (r.kind === 'tree' && r.hp > 0 && dist(x, y, r.x, r.y) < 26 * r.size) return true;
    if (r.kind === 'rock' && r.hp > 0 && dist(x, y, r.x, r.y) < 30 * r.size) return true;
  }
  for (const s of world.structures) {
    if (s.kind === 'campfire' && dist(x, y, s.x, s.y) < 30) return true;
    if (s.kind === 'leanto' && dist(x, y, s.x, s.y) < 46) return true;
  }
  return false;
}

/** One strike on a resource: shake it, yield on the last hit, then regrow. */
export function strikeResource(world, player, resource) {
  const def = RESOURCE[resource.kind];
  resource.hp -= 1;
  playChop(resource.kind);
  world.shake = Math.max(world.shake, 2.5);
  if (resource.hp > 0) {
    addFloater(world, resource.x, resource.y - 34, '…', '#fff');
    return;
  }
  resource.regrow = def.regrowSeconds;
  for (const [item, count] of Object.entries(def.yield)) {
    player.inventory[item] = (player.inventory[item] || 0) + count;
    world.gathered[item] = (world.gathered[item] || 0) + count;
    addFloater(world, resource.x, resource.y - 40, `+${count} ${item}`, '#ffe9a8');
  }
  playPickup();
  const names = { tree: 'Wood', rock: 'Stone', bush: 'Berries', mushroom: 'Mushroom' };
  addToast(world, `${names[resource.kind]} gathered — it will regrow`, '#d8f7c9');
}

/** Swing the axe or spear: hits the nearest wolf inside the arc. */
export function attack(world, player) {
  if (player.attackCooldown > 0 || world.over) return;
  player.attackCooldown = PLAYER.attackCooldown;
  player.swing = 1;
  const damage = player.inventory.spear > 0 ? PLAYER.spearDamage : PLAYER.axeDamage;
  let hit = null;
  let bestD = PLAYER.attackRange;
  for (const wolf of world.wolves) {
    if (wolf.hp <= 0) continue;
    const d = dist(player.x, player.y, wolf.x, wolf.y);
    if (d > bestD) continue;
    const angleTo = Math.atan2(wolf.y - player.y, wolf.x - player.x);
    let diff = Math.abs(angleTo - player.angle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < PLAYER.attackArc / 2) { hit = wolf; bestD = d; }
  }
  if (hit) {
    hit.hp -= damage;
    hit.stagger = 0.35;
    const dx = hit.x - player.x;
    const dy = hit.y - player.y;
    const len = Math.hypot(dx, dy) || 1;
    hit.x += (dx / len) * 34;
    hit.y += (dy / len) * 34;
    world.shake = Math.max(world.shake, 5);
    addFloater(world, hit.x, hit.y - 26, `-${damage}`, '#ffb3a0');
    playHurt();
    if (hit.hp <= 0) {
      world.wolvesBeaten += 1;
      addToast(world, 'Wolf driven off — the pack remembers', '#ffd27a');
      addFloater(world, hit.x, hit.y - 44, 'Wolf fled!', '#ffd27a');
    }
  } else {
    playChop('swing');
  }
}

/** Eat a berry: hunger back, a little health. Berries are the only food. */
export function eatBerry(world, player) {
  if (player.inventory.berry <= 0) {
    addToast(world, 'No berries — pick them from bushes', '#ff9a7a');
    return;
  }
  if (player.hunger >= PLAYER.maxHunger - 1) {
    addToast(world, 'Already full', '#d8f7c9');
    return;
  }
  player.inventory.berry -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 26);
  player.health = Math.min(PLAYER.maxHealth, player.health + 5);
  addFloater(world, player.x, player.y - 34, '+26 food', '#ffb3c9');
  playEat();
}

export function hurtPlayer(world, player, damage) {
  player.health -= damage;
  player.hurtFlash = 0.35;
  world.shake = Math.max(world.shake, 6);
  playHurt();
}

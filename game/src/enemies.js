// The threat: grey wolves that hunt after dark, circle the firelight,
// and flee at dawn or when beaten. They are why the fire matters.
import { WOLF } from './config.js';
import { addFloater, addToast, dist, isDay, isNight, nearestStructure, packSize } from './world.js';
import { hurtPlayer } from './player.js';
import { playGrowl } from './audio.js';

export function spawnWolf(world, x, y) {
  const wolf = {
    x, y,
    hp: WOLF.hp,
    angle: Math.random() * Math.PI * 2,
    speed: WOLF.speed * (0.9 + Math.random() * 0.25),
    biteCooldown: 0,
    stagger: 0,
    phase: Math.random() * Math.PI * 2,
    state: 'hunt', // hunt | circle | flee
  };
  world.wolves.push(wolf);
  return wolf;
}

/** Keep the night stocked: spawn at the dark edges until the pack is full. */
export function ensurePack(world, player) {
  if (!isNight(world)) return;
  const want = packSize(world);
  const alive = world.wolves.filter((w) => w.hp > 0).length;
  if (alive >= want) return;
  const angle = Math.random() * Math.PI * 2;
  const r = 520 + Math.random() * 220;
  let x = player.x + Math.cos(angle) * r;
  let y = player.y + Math.sin(angle) * r;
  x = Math.max(50, Math.min(2550, x));
  y = Math.max(50, Math.min(1850, y));
  spawnWolf(world, x, y);
  if (Math.random() < 0.5) {
    addToast(world, 'A howl answers from the dark…', '#ff9a7a');
    playGrowl();
  }
}

export function stepWolves(world, player, dt) {
  const fire = nearestStructure(world, player.x, player.y, 'campfire');
  for (let i = world.wolves.length - 1; i >= 0; i -= 1) {
    const wolf = world.wolves[i];
    if (wolf.hp <= 0) {
      world.wolves.splice(i, 1);
      continue;
    }
    if (wolf.stagger > 0) { wolf.stagger -= dt; continue; }
    if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
    const d = dist(wolf.x, wolf.y, player.x, player.y);
    const fireD = fire ? dist(wolf.x, wolf.y, fire.structure.x, fire.structure.y) : Infinity;

    // Dawn sends the pack home; a beaten wolf runs.
    if (isDay(world) || wolf.hp < WOLF.hp * 0.3) wolf.state = 'flee';
    else if (fire && fireD < 130) wolf.state = 'circle';
    else wolf.state = 'hunt';

    let tx = player.x;
    let ty = player.y;
    let speed = wolf.speed;
    if (wolf.state === 'flee') {
      const away = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      tx = wolf.x + Math.cos(away) * 300;
      ty = wolf.y + Math.sin(away) * 300;
      speed = wolf.speed * 1.35;
    } else if (wolf.state === 'circle' && fire) {
      const a = Math.atan2(wolf.y - fire.structure.y, wolf.x - fire.structure.x) + dt * 0.7;
      tx = fire.structure.x + Math.cos(a) * 150;
      ty = fire.structure.y + Math.sin(a) * 150;
      speed = wolf.speed * 0.55;
    }
    // A lit torch makes a wolf keep its distance.
    if (player.hasTorch && d < WOLF.torchKeepAway && wolf.state === 'hunt') {
      const away = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      tx = wolf.x + Math.cos(away) * 200;
      ty = wolf.y + Math.sin(away) * 200;
      speed = wolf.speed * 0.7;
    }
    const angle = Math.atan2(ty - wolf.y, tx - wolf.x);
    wolf.angle = angle;
    wolf.x += Math.cos(angle) * speed * dt;
    wolf.y += Math.sin(angle) * speed * dt;
    wolf.phase += dt * 9;

    // Bite when close enough.
    if (d < 34 && wolf.biteCooldown <= 0 && wolf.state === 'hunt') {
      wolf.biteCooldown = WOLF.biteCooldown;
      hurtPlayer(world, player, WOLF.biteDamage);
      addFloater(world, player.x, player.y - 30, `-${WOLF.biteDamage}`, '#ff8a7a');
    }
  }
}

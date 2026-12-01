// The vale itself: terrain, resources, built structures, weather and the clock.
// World holds the state; the rules that change it live in player.js, enemies.js
// and crafting.js, and render.js draws it.
import { DAY, RESOURCE, WORLD, WOLF } from './config.js';
import { mulberry32, range } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_MUSHROOM = 'mushroom';

export function createWorld(seed = WORLD.seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    time: 0, // seconds since the run began
    cycle: 0.08, // position in the day-night cycle, 0..1 (starts mid-morning)
    day: 1,
    elapsed: 0,
    weather: 'clear', // clear | rain | fog
    weatherTimer: 40,
    rain: [],
    clouds: [],
    resources: [],
    structures: [], // campfire | leanto
    wolves: [],
    floaters: [], // floating "+3 Wood" texts
    toasts: [], // short messages at the top of the screen
    shake: 0,
    over: false,
    started: false,
    paused: false,
    gathered: { wood: 0, stone: 0, berry: 0 },
    built: 0,
    wolvesBeaten: 0,
    player: null,
  };
  // A lake in the north-west, a clearing where the survivor wakes.
  world.lake = { x: 420, y: 330, rx: 300, ry: 190 };
  world.clearing = { x: WORLD.width / 2, y: WORLD.height / 2, r: 170 };
  for (let i = 0; i < 7; i += 1) {
    world.clouds.push({ x: rng() * WORLD.width, y: rng() * WORLD.height * 0.5, s: range(rng, 90, 190), v: range(rng, 4, 11) });
  }
  const scatter = (kind, count, minGap) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard += 1;
      const x = range(rng, 70, WORLD.width - 70);
      const y = range(rng, 70, WORLD.height - 70);
      if (inLake(world, x, y, 40)) continue;
      if (dist(x, y, world.clearing.x, world.clearing.y) < world.clearing.r) continue;
      if (world.resources.some((r) => dist(x, y, r.x, r.y) < minGap)) continue;
      const def = RESOURCE[kind];
      world.resources.push({
        kind, x, y,
        hp: def.hits, maxHp: def.hits,
        phase: rng() * Math.PI * 2,
        size: range(rng, 0.85, 1.25),
        regrow: 0,
      });
      placed += 1;
    }
  };
  scatter(KIND_TREE, WORLD.treeCount, 52);
  scatter(KIND_ROCK, WORLD.rockCount, 60);
  scatter(KIND_BUSH, WORLD.bushCount, 58);
  scatter(KIND_MUSHROOM, WORLD.mushroomCount, 46);
  return world;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function inLake(world, x, y, pad = 0) {
  const dx = (x - world.lake.x) / (world.lake.rx + pad);
  const dy = (y - world.lake.y) / (world.lake.ry + pad);
  return dx * dx + dy * dy < 1;
}

export function isNight(world) {
  return world.cycle >= DAY.duskEnd && world.cycle < DAY.nightEnd;
}

export function isDusk(world) {
  return world.cycle >= DAY.dayEnd && world.cycle < DAY.duskEnd;
}

export function isDay(world) {
  return !isNight(world) && !isDusk(world);
}

/** 0 = pitch black night, 1 = full daylight; dusk/dawn blend in between. */
export function daylight(world) {
  const c = world.cycle;
  if (c < DAY.dayEnd) return 1;
  if (c < DAY.duskEnd) return 1 - (c - DAY.dayEnd) / (DAY.duskEnd - DAY.dayEnd) * 0.75;
  if (c < DAY.nightEnd) return 0.25;
  return 0.25 + (c - DAY.nightEnd) / (1 - DAY.nightEnd) * 0.75;
}

/** Advance the clock, weather, regrowth and floating text. */
export function stepWorld(world, dt) {
  world.time += dt;
  world.elapsed += dt;
  const prevCycle = world.cycle;
  world.cycle = (world.cycle + dt / DAY.lengthSeconds) % 1;
  if (prevCycle > world.cycle) {
    world.day += 1;
    addToast(world, `Day ${world.day} — the vale wakes again`, '#ffd27a');
  }
  if (isDusk(world) && !world.duskWarned) {
    world.duskWarned = true;
    addToast(world, 'Dusk falls — wolves hunt after dark. Build a fire.', '#ff9a7a');
  }
  if (isDay(world)) world.duskWarned = false;

  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    world.weatherTimer = range(Math.random, 35, 70);
    const roll = Math.random();
    world.weather = roll < 0.55 ? 'clear' : roll < 0.8 ? 'rain' : 'fog';
    if (world.weather === 'rain') addToast(world, 'Rain moves in — the cold bites harder', '#9fc4ff');
  }
  for (const cloud of world.clouds) {
    cloud.x += cloud.v * dt;
    if (cloud.x > WORLD.width + 220) cloud.x = -220;
  }
  if (world.weather === 'rain') {
    for (let i = 0; i < 3; i += 1) {
      world.rain.push({ x: Math.random() * WORLD.width, y: -10, v: range(Math.random, 420, 620) });
    }
  }
  for (let i = world.rain.length - 1; i >= 0; i -= 1) {
    const drop = world.rain[i];
    drop.y += drop.v * dt;
    drop.x -= drop.v * dt * 0.22;
    if (drop.y > WORLD.height) world.rain.splice(i, 1);
  }
  for (const r of world.resources) {
    if (r.hp <= 0) {
      r.regrow -= dt;
      if (r.regrow <= 0) { r.hp = r.maxHp; r.regrow = 0; }
    }
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const f = world.floaters[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
  for (let i = world.toasts.length - 1; i >= 0; i -= 1) {
    const t = world.toasts[i];
    t.life -= dt;
    if (t.life <= 0) world.toasts.splice(i, 1);
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
}

export function addFloater(world, x, y, text, color = '#ffe9a8') {
  world.floaters.push({ x, y, text, color, life: 1.4 });
}

export function addToast(world, text, color = '#fff') {
  world.toasts.push({ text, color, life: 4.2 });
  if (world.toasts.length > 3) world.toasts.shift();
}

/** Resources of a kind still standing, nearest first. */
export function nearestResource(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const r of world.resources) {
    if (r.hp <= 0) continue;
    const d = dist(x, y, r.x, r.y);
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}

export function nearestStructure(world, x, y, kind) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.structures) {
    if (kind && s.kind !== kind) continue;
    const d = dist(x, y, s.x, s.y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best ? { structure: best, distance: bestD } : null;
}

/** How many wolves the night should hold: the pack grows with each day survived. */
export function packSize(world) {
  return Math.min(6, WOLF.basePack + (world.day - 1));
}

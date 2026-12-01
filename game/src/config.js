// Emberfall tuning: every number that shapes the survival loop lives here,
// so the day-night rhythm, hunger, cold and wolf pressure can be balanced in one place.
export const WORLD = {
  width: 2600,
  height: 1900,
  seed: 20261130,
  treeCount: 110,
  rockCount: 48,
  bushCount: 34,
  mushroomCount: 22,
};

export const DAY = {
  /** Real seconds for one full day-night cycle. */
  lengthSeconds: 200,
  /** Fraction of the cycle that is daylight (0..1 of the cycle). */
  dayEnd: 0.52,
  duskEnd: 0.60,
  nightEnd: 0.95,
};

export const PLAYER = {
  radius: 16,
  speed: 185,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
  /** Hunger lost per second while awake and moving. */
  hungerDrain: 0.55,
  /** Warmth lost per second at night away from fire or torch. */
  coldDrain: 3.2,
  warmthRegenDay: 2.0,
  healthRegenFed: 1.6,
  healthRegenNearFire: 2.5,
  starveDamage: 2.2,
  freezeDamage: 3.0,
  gatherRange: 78,
  attackRange: 76,
  attackArc: 1.9,
  axeDamage: 22,
  spearDamage: 38,
  attackCooldown: 0.42,
};

export const RESOURCE = {
  tree: { hits: 3, yield: { wood: 3 }, hitTime: 0.55, regrowSeconds: 45 },
  rock: { hits: 3, yield: { stone: 2 }, hitTime: 0.55, regrowSeconds: 60 },
  bush: { hits: 1, yield: { berry: 3 }, hitTime: 0.4, regrowSeconds: 30 },
  mushroom: { hits: 1, yield: { berry: 1 }, hitTime: 0.3, regrowSeconds: 25 },
};

export const RECIPES = [
  { key: '1', id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, hint: 'light + warmth' },
  { key: '2', id: 'torch', name: 'Torch', cost: { wood: 2 }, hint: 'carry light' },
  { key: '3', id: 'spear', name: 'Spear', cost: { wood: 3, stone: 2 }, hint: 'stronger hits' },
  { key: '4', id: 'leanto', name: 'Lean-to', cost: { wood: 8, stone: 4 }, hint: 'restores health' },
];

export const WOLF = {
  radius: 15,
  hp: 60,
  speed: 128,
  biteDamage: 9,
  biteCooldown: 1.1,
  /** Wolves shy away from a lit torch this far. */
  torchKeepAway: 110,
  /** Night spawns: base + one per day survived. */
  basePack: 2,
};

export const VIEW = { width: 1280, height: 800 };

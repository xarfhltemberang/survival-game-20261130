// Crafting and building: turn what was gathered into what keeps you alive.
// Every recipe spends one resource to answer one danger — the core trade-off.
import { RECIPES } from './config.js';
import { addFloater, addToast, nearestStructure } from './world.js';
import { playBuild } from './audio.js';

export function canAfford(player, recipe) {
  return Object.entries(recipe.cost).every(([item, n]) => (player.inventory[item] || 0) >= n);
}

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function recipeByKey(key) {
  return RECIPES.find((r) => r.key === key);
}

/** Spend the cost and place the build. Returns true when it was built. */
export function build(world, player, recipeId) {
  const recipe = recipeById(recipeId);
  if (!recipe) return false;
  if (!canAfford(player, recipe)) {
    const missing = Object.entries(recipe.cost)
      .filter(([item, n]) => (player.inventory[item] || 0) < n)
      .map(([item, n]) => `${n - (player.inventory[item] || 0)} more ${item}`)
      .join(', ');
    addToast(world, `Need ${missing} for a ${recipe.name}`, '#ff9a7a');
    return false;
  }
  for (const [item, n] of Object.entries(recipe.cost)) player.inventory[item] -= n;

  if (recipe.id === 'torch') {
    player.hasTorch = true;
    player.inventory.torch = 1;
    addToast(world, 'Torch lit — its flame keeps wolves at bay', '#ffd27a');
  } else if (recipe.id === 'spear') {
    player.inventory.spear = 1;
    addToast(world, 'Spear crafted — your strikes hit much harder', '#ffd27a');
  } else {
    const angle = player.angle;
    const bx = player.x + Math.cos(angle) * 56;
    const by = player.y + Math.sin(angle) * 56;
    const existing = nearestStructure(world, bx, by, recipe.id === 'campfire' ? 'campfire' : 'leanto');
    if (existing && existing.distance < 60) {
      addToast(world, 'Too close to another build', '#ff9a7a');
      for (const [item, n] of Object.entries(recipe.cost)) player.inventory[item] += n;
      return false;
    }
    world.structures.push({
      kind: recipe.id === 'campfire' ? 'campfire' : 'leanto',
      x: bx, y: by, angle,
      lit: true,
      flame: Math.random() * Math.PI * 2,
    });
    addToast(world, `${recipe.name} built — ${recipe.hint}`, '#d8f7c9');
  }
  world.built += 1;
  addFloater(world, player.x, player.y - 40, recipe.name, '#ffe9a8');
  playBuild();
  return true;
}

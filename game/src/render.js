// Everything the eye sees: the vale, its creatures and light, and a HUD
// drawn in the same wood-and-ember art. All art is procedural canvas —
// no image files, no network.
import { DAY, PLAYER, RECIPES, VIEW, WORLD, WOLF } from './config.js';
import { canAfford } from './crafting.js';
import { daylight, dist, isDay, isDusk, isNight } from './world.js';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW.width;
lightCanvas.height = VIEW.height;
const lightCtx = lightCanvas.getContext('2d');

export function createCamera() {
  return { x: 0, y: 0 };
}

function updateCamera(world, camera) {
  const p = world.player;
  const tx = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
  const ty = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
  camera.x += (tx - camera.x) * 0.12;
  camera.y += (ty - camera.y) * 0.12;
}

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(8,10,14,0.72)';
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 7);
  ctx.fill();
  ctx.fillStyle = '#2a2f3a';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(10, w * frac), h, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 8, y + h / 2 + 1);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTree(ctx, r, t) {
  const s = r.size;
  const sway = Math.sin(t * 0.8 + r.phase) * 2;
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(r.x - 5 * s, r.y - 6, 10 * s, 26);
  const greens = ['#2e6b34', '#357a3a', '#2a5f2f'];
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.arc(r.x + sway * (i + 1) * 0.3, r.y - 18 - i * 20 * s, (30 - i * 6) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (r.hp < r.maxHp) {
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('●'.repeat(r.hp), r.x, r.y - 78 * s);
  }
}

function drawRock(ctx, r) {
  const s = r.size;
  ctx.fillStyle = '#7d838d';
  ctx.beginPath();
  ctx.moveTo(r.x - 26 * s, r.y + 10);
  ctx.lineTo(r.x - 14 * s, r.y - 20 * s);
  ctx.lineTo(r.x + 8 * s, r.y - 24 * s);
  ctx.lineTo(r.x + 26 * s, r.y + 8);
  ctx.lineTo(r.x + 12 * s, r.y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9aa0aa';
  ctx.beginPath();
  ctx.moveTo(r.x - 14 * s, r.y - 20 * s);
  ctx.lineTo(r.x + 8 * s, r.y - 24 * s);
  ctx.lineTo(r.x + 2 * s, r.y - 6);
  ctx.closePath();
  ctx.fill();
  if (r.hp < r.maxHp) {
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('●'.repeat(r.hp), r.x, r.y - 34 * s);
  }
}

function drawBush(ctx, r, t) {
  const s = r.size;
  ctx.fillStyle = '#2f6b2e';
  ctx.beginPath();
  ctx.arc(r.x, r.y - 4, 22 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d8a3a';
  ctx.beginPath();
  ctx.arc(r.x - 10 * s, r.y - 10, 13 * s, 0, Math.PI * 2);
  ctx.arc(r.x + 11 * s, r.y - 8, 12 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5484d';
  for (let i = 0; i < 5; i += 1) {
    const a = r.phase + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(r.x + Math.cos(a) * 13 * s, r.y - 6 + Math.sin(a) * 8 * s, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMushroom(ctx, r) {
  ctx.fillStyle = '#e8dcc8';
  ctx.fillRect(r.x - 2, r.y - 10, 4, 12);
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.arc(r.x, r.y - 10, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(r.x - 4, r.y - 14, 2, 0, Math.PI * 2);
  ctx.arc(r.x + 3, r.y - 16, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawCampfire(ctx, s, t) {
  ctx.fillStyle = '#6f6f74';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 12, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(s.x - 12, s.y - 4, 24, 5);
  ctx.fillRect(s.x - 10, s.y - 8, 20, 5);
  const flick = Math.sin(t * 9 + s.flame) * 3 + Math.sin(t * 23) * 2;
  ctx.fillStyle = '#ff7a2a';
  ctx.beginPath();
  ctx.moveTo(s.x - 11, s.y - 4);
  ctx.quadraticCurveTo(s.x - 8, s.y - 30 - flick, s.x, s.y - 38 - flick);
  ctx.quadraticCurveTo(s.x + 8, s.y - 30 - flick, s.x + 11, s.y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(s.x - 6, s.y - 4);
  ctx.quadraticCurveTo(s.x - 4, s.y - 20 - flick * 0.6, s.x, s.y - 26 - flick * 0.6);
  ctx.quadraticCurveTo(s.x + 4, s.y - 20 - flick * 0.6, s.x + 6, s.y - 4);
  ctx.closePath();
  ctx.fill();
}

function drawLeanto(ctx, s) {
  ctx.strokeStyle = '#6b4a26';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s.x - 42, s.y + 22);
  ctx.lineTo(s.x, s.y - 34);
  ctx.lineTo(s.x + 42, s.y + 22);
  ctx.stroke();
  ctx.strokeStyle = '#8a5f31';
  ctx.lineWidth = 4;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(s.x + i * 16, s.y - 26 + Math.abs(i) * 12);
    ctx.lineTo(s.x + i * 16, s.y + 20);
    ctx.stroke();
  }
  ctx.fillStyle = '#3d6b34';
  ctx.beginPath();
  ctx.moveTo(s.x - 44, s.y + 20);
  ctx.lineTo(s.x, s.y - 36);
  ctx.lineTo(s.x + 44, s.y + 20);
  ctx.closePath();
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawWolf(ctx, w, t, night) {
  const bob = Math.sin(w.phase) * 2;
  ctx.save();
  ctx.translate(w.x, w.y + bob * 0.3);
  ctx.rotate(w.angle);
  ctx.fillStyle = '#8d939e';
  ctx.beginPath();
  ctx.ellipse(-14, 0, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a808c';
  ctx.beginPath();
  ctx.moveTo(-30, -4);
  ctx.quadraticCurveTo(-44, -8 + bob, -42, 4);
  ctx.quadraticCurveTo(-34, 6, -30, 4);
  ctx.closePath();
  ctx.fill();
  // Head, ears, snout.
  ctx.fillStyle = '#8d939e';
  ctx.beginPath();
  ctx.arc(14, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, -9);
  ctx.lineTo(11, -18);
  ctx.lineTo(15, -9);
  ctx.moveTo(16, -9);
  ctx.lineTo(20, -17);
  ctx.lineTo(22, -8);
  ctx.fill();
  ctx.fillStyle = '#6e747f';
  ctx.beginPath();
  ctx.ellipse(24, 1, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes: red glow after dark, amber by day.
  ctx.fillStyle = night ? '#ff3b30' : '#ffb020';
  ctx.beginPath();
  ctx.arc(16, -4, 2.2, 0, Math.PI * 2);
  ctx.arc(16, 4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Running legs.
  ctx.strokeStyle = '#7a808c';
  ctx.lineWidth = 3;
  const leg = Math.sin(w.phase) * 5;
  ctx.beginPath();
  ctx.moveTo(-8, 6); ctx.lineTo(-8 + leg, 14);
  ctx.moveTo(4, 6); ctx.lineTo(4 - leg, 14);
  ctx.moveTo(-16, -6); ctx.lineTo(-16 - leg, -14);
  ctx.moveTo(2, -6); ctx.lineTo(2 + leg, -14);
  ctx.stroke();
  ctx.restore();
  if (w.hp < WOLF.hp) {
    ctx.fillStyle = 'rgba(8,10,14,0.7)';
    ctx.fillRect(w.x - 18, w.y - 34, 36, 6);
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(w.x - 17, w.y - 33, 34 * (w.hp / WOLF.hp), 4);
  }
}

function drawPlayer(ctx, p, t) {
  const bob = p.moving ? Math.sin(t * 11) * 2 : Math.sin(t * 2) * 1;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(p.angle);
  // Cloak.
  ctx.fillStyle = p.hurtFlash > 0 ? '#a33' : '#2e6f6a';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.quadraticCurveTo(2, -15, -14, -11);
  ctx.quadraticCurveTo(-18, 0, -14, 11);
  ctx.quadraticCurveTo(2, 15, 16, 0);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#245c57';
  ctx.beginPath();
  ctx.arc(6, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(11, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Axe or spear, swinging.
  const swing = p.swing > 0 ? Math.sin(p.swing * Math.PI) * -1.1 : 0;
  ctx.save();
  ctx.translate(10, 8);
  ctx.rotate(swing + 0.5);
  if (p.inventory.spear > 0) {
    ctx.strokeStyle = '#7a4a22';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(22, 0); ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(30, -4); ctx.lineTo(30, 4); ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = '#7a4a22';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(9, -6); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Torch flame in the off hand.
  if (p.hasTorch) {
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath();
    ctx.arc(-6, -14, 5 + Math.sin(t * 12) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(-6, -14, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Gather progress ring.
  if (p.gatherTarget && p.gatherProgress > 0) {
    const g = p.gatherTarget;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(g.x, g.y - 52, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(g.x, g.y - 52, 14, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2); ctx.stroke();
  }
}

function drawHud(ctx, world, player) {
  const p = player;
  ctx.textBaseline = 'alphabetic';
  // --- Top-left: survival bars.
  bar(ctx, 20, 18, 250, 22, p.health / PLAYER.maxHealth, '#e5484d', 'HEALTH', `${Math.ceil(p.health)}`);
  bar(ctx, 20, 48, 250, 22, p.hunger / PLAYER.maxHunger, '#f08c2e', 'HUNGER', `${Math.ceil(p.hunger)}`);
  bar(ctx, 20, 78, 250, 22, p.warmth / PLAYER.maxWarmth, '#4f9cf0', 'WARMTH', `${Math.ceil(p.warmth)}`);
  ctx.fillStyle = 'rgba(8,10,14,0.72)';
  roundRect(ctx, 20, 110, 250, 30, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const goal = world.built === 0
    ? 'Gather wood & stone — build a campfire (1)'
    : isNight(world) ? 'Night: stay by the fire, fight the wolves' : 'Gather, build, eat — survive the night';
  ctx.fillText(goal, 30, 130);

  // --- Top-centre: day dial.
  const cx = VIEW.width / 2;
  ctx.fillStyle = 'rgba(8,10,14,0.72)';
  roundRect(ctx, cx - 130, 14, 260, 86, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${world.day}`, cx, 40);
  const label = isDay(world) ? '☀ Daytime' : isDusk(world) ? '◐ Dusk — night soon' : '☾ Night — wolves hunt';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = isNight(world) ? '#9fc4ff' : '#ffd27a';
  ctx.fillText(label, cx, 62);
  // Sun/moon arc, below the label so nothing overlaps.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, 94, 24, Math.PI, 0); ctx.stroke();
  const ang = Math.PI + world.cycle * Math.PI;
  const ox = cx + Math.cos(ang) * 24;
  const oy = 94 + Math.sin(ang) * 24;
  ctx.fillStyle = isNight(world) ? '#e8ecf4' : '#ffd23e';
  ctx.beginPath(); ctx.arc(ox, oy, 6, 0, Math.PI * 2); ctx.fill();

  // --- Top-right: inventory.
  const inv = [
    { key: 'WOOD', n: p.inventory.wood, color: '#a4713b' },
    { key: 'STONE', n: p.inventory.stone, color: '#9aa0aa' },
    { key: 'BERRY', n: p.inventory.berry, color: '#e5484d' },
    { key: 'TORCH', n: p.inventory.torch, color: '#ff9a2a' },
    { key: 'SPEAR', n: p.inventory.spear, color: '#c8ccd4' },
  ];
  ctx.fillStyle = 'rgba(8,10,14,0.72)';
  roundRect(ctx, VIEW.width - 300, 14, 280, 62, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', VIEW.width - 288, 32);
  let ix = VIEW.width - 288;
  for (const item of inv) {
    ctx.fillStyle = item.color;
    ctx.beginPath(); ctx.arc(ix + 10, 52, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${item.n}`, ix + 22, 57);
    ix += 54;
  }
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('F = eat berry', VIEW.width - 288, 74);

  // --- Bottom: crafting bar.
  const bw = 250;
  const total = RECIPES.length * (bw + 12) - 12;
  let bx = (VIEW.width - total) / 2;
  for (const recipe of RECIPES) {
    const afford = canAfford(p, recipe);
    ctx.fillStyle = afford ? 'rgba(20,26,20,0.82)' : 'rgba(8,10,14,0.72)';
    roundRect(ctx, bx, VIEW.height - 66, bw, 52, 9);
    ctx.fill();
    ctx.strokeStyle = afford ? '#7ec96f' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, bx, VIEW.height - 66, bw, 52, 9);
    ctx.stroke();
    ctx.fillStyle = afford ? '#d8f7c9' : '#9aa0aa';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${recipe.key}] ${recipe.name}`, bx + 12, VIEW.height - 44);
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '12px system-ui, sans-serif';
    const cost = Object.entries(recipe.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
    ctx.fillText(`${cost} — ${recipe.hint}`, bx + 12, VIEW.height - 24);
    bx += bw + 12;
  }

  // --- Controls, under the goal line (clear of the crafting bar).
  ctx.fillStyle = 'rgba(8,10,14,0.6)';
  roundRect(ctx, 20, 148, 420, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD move · E gather · Space attack · F eat · P pause', 30, 166);

  // --- Toasts.
  ctx.textAlign = 'center';
  let ty = 108;
  for (const toast of world.toasts) {
    ctx.globalAlpha = Math.min(1, toast.life);
    ctx.fillStyle = 'rgba(8,10,14,0.72)';
    const w = ctx.measureText(toast.text).width + 28;
    roundRect(ctx, VIEW.width / 2 - w / 2, ty, w, 28, 8);
    ctx.fill();
    ctx.fillStyle = toast.color;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(toast.text, VIEW.width / 2, ty + 19);
    ty += 34;
  }
  ctx.globalAlpha = 1;

  // --- Floating pickups (world space, drawn last in HUD pass for clarity).
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(f.text, f.x - world.camera.x, f.y - world.camera.y);
  }
  ctx.globalAlpha = 1;
}

function drawOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(6,8,12,0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (!world.started) {
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('EMBERFALL', VIEW.width / 2, 260);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Survive the Ashen Vale', VIEW.width / 2, 306);
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Gather wood, stone and berries by day. Build a campfire before dark.', VIEW.width / 2, 360);
    ctx.fillText('Wolves hunt at night — fire and a spear are your friends.', VIEW.width / 2, 388);
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press ENTER or click to begin', VIEW.width / 2, 460);
    ctx.fillStyle = '#9aa0aa';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('WASD move · E gather · Space attack · F eat berries · 1–4 build · P pause', VIEW.width / 2, 500);
    return;
  }
  if (world.over) {
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('THE VALE CLAIMS YOU', VIEW.width / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`You survived ${world.day} day${world.day === 1 ? '' : 's'} · ${world.gathered.wood + world.gathered.stone + world.gathered.berry} resources gathered · ${world.wolvesBeaten} wolves driven off · ${world.built} things built`, VIEW.width / 2, 356);
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press R to try again', VIEW.width / 2, 420);
    return;
  }
  if (world.paused) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 380);
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P to keep surviving', VIEW.width / 2, 420);
  }
}

/** One full frame: world, creatures, weather, light, HUD, overlays. */
export function render(ctx, world) {
  const camera = world.camera;
  updateCamera(world, camera);
  const t = world.time;
  const night = isNight(world);
  const light = daylight(world);
  const sx = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  const sy = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  ctx.save();
  ctx.translate(-camera.x + sx, -camera.y + sy);

  // Ground: mottled grass.
  ctx.fillStyle = '#4a7a3d';
  ctx.fillRect(camera.x - 20, camera.y - 20, VIEW.width + 40, VIEW.height + 40);
  const gx0 = Math.floor(camera.x / 90);
  const gy0 = Math.floor(camera.y / 90);
  for (let gx = gx0; gx < gx0 + VIEW.width / 90 + 2; gx += 1) {
    for (let gy = gy0; gy < gy0 + VIEW.height / 90 + 2; gy += 1) {
      const h = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
      if (h < 0.22) {
        ctx.fillStyle = h < 0.11 ? '#55863f' : '#40692f';
        ctx.beginPath();
        ctx.ellipse(gx * 90 + 45, gy * 90 + 45, 46, 30, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Clearing dirt.
  ctx.fillStyle = '#8a6f4d';
  ctx.beginPath();
  ctx.ellipse(world.clearing.x, world.clearing.y, world.clearing.r, world.clearing.r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#96794f';
  ctx.beginPath();
  ctx.ellipse(world.clearing.x, world.clearing.y, world.clearing.r * 0.7, world.clearing.r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Lake.
  ctx.fillStyle = '#2f6f9e';
  ctx.beginPath();
  ctx.ellipse(world.lake.x, world.lake.y, world.lake.rx, world.lake.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f86b8';
  ctx.beginPath();
  ctx.ellipse(world.lake.x, world.lake.y, world.lake.rx * 0.8, world.lake.ry * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const yy = world.lake.y - 60 + i * 55 + Math.sin(t * 1.3 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(world.lake.x - 140 + i * 40, yy);
    ctx.quadraticCurveTo(world.lake.x - 40 + i * 30, yy + 6, world.lake.x + 120 - i * 30, yy);
    ctx.stroke();
  }

  // Resources, structures, wolves, player — sorted by y so nearer things overlap.
  const drawables = [];
  for (const r of world.resources) if (r.hp > 0) drawables.push({ y: r.y, draw: () => {
    if (r.kind === 'tree') drawTree(ctx, r, t);
    else if (r.kind === 'rock') drawRock(ctx, r);
    else if (r.kind === 'bush') drawBush(ctx, r, t);
    else drawMushroom(ctx, r);
  }});
  for (const s of world.structures) drawables.push({ y: s.y, draw: () => {
    if (s.kind === 'campfire') drawCampfire(ctx, s, t);
    else drawLeanto(ctx, s);
  }});
  for (const w of world.wolves) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, t, night) });
  drawables.push({ y: world.player.y, draw: () => drawPlayer(ctx, world.player, t) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Clouds drift and shade the ground.
  for (const cloud of world.clouds) {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, cloud.s, cloud.s * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rain (world space, before the camera transform is restored).
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,200,230,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of world.rain) {
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 6, drop.y + 16);
    }
    ctx.stroke();
  }
  ctx.restore();

  // --- Night lighting: darkness with warm holes around every flame.
  lightCtx.clearRect(0, 0, VIEW.width, VIEW.height);
  const dark = 0.78 * (1 - light);
  if (dark > 0.02) {
    lightCtx.fillStyle = `rgba(6,10,26,${dark})`;
    lightCtx.fillRect(0, 0, VIEW.width, VIEW.height);
    lightCtx.globalCompositeOperation = 'destination-out';
    const holes = [];
    for (const s of world.structures) {
      if (s.kind === 'campfire') holes.push({ x: s.x - camera.x, y: s.y - camera.y, r: 210 });
    }
    if (world.player.hasTorch) holes.push({ x: world.player.x - camera.x, y: world.player.y - camera.y, r: 150 });
    for (const h of holes) {
      const g = lightCtx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.6, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      lightCtx.fill();
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
  }
  // Warm fire glow on top of the dark.
  if (dark > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of world.structures) {
      if (s.kind !== 'campfire') continue;
      const g = ctx.createRadialGradient(s.x - camera.x, s.y - camera.y, 4, s.x - camera.x, s.y - camera.y, 120);
      g.addColorStop(0, 'rgba(255,150,50,0.20)');
      g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x - camera.x, s.y - camera.y, 120, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Fog.
  if (world.weather === 'fog') {
    ctx.fillStyle = 'rgba(200,210,220,0.14)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  // Hurt flash.
  if (world.player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(229,72,77,${world.player.hurtFlash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  drawHud(ctx, world, world.player);
  if (!world.started || world.over || world.paused) drawOverlay(ctx, world);
}

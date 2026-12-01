// All drawing: the hollow, its creatures, the firelight, and the HUD.
import { WORLD, PALETTE, RECIPES, costText, canAfford } from "./config.js";
import { daylight, isNight, lightSources } from "./world.js";

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawGround(ctx, world, cam) {
  const light = daylight(world);
  ctx.fillStyle = PALETTE.grassDay;
  ctx.fillRect(0, 0, cam.w, cam.h);
  const tile = WORLD.tile;
  const startX = Math.floor(cam.x / tile) * tile;
  const startY = Math.floor(cam.y / tile) * tile;
  for (let x = startX; x < cam.x + cam.w + tile; x += tile) {
    for (let y = startY; y < cam.y + cam.h + tile; y += tile) {
      if (((x / tile) + (y / tile)) % 2 === 0) {
        ctx.fillStyle = "rgba(60,95,50,0.35)";
        ctx.fillRect(x - cam.x, y - cam.y, tile, tile);
      }
      // Deterministic speckles and wildflowers so the meadow is not a bare grid.
      const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const sx = x - cam.x + 8 + hash * 30;
      const sy = y - cam.y + 10 + ((hash * 7) % 1) * 28;
      if (hash > 0.82) {
        circle(ctx, sx, sy, 2.2, "#e8d27a");
        circle(ctx, sx + 5, sy + 3, 1.8, "#e8a3b8");
      } else if (hash > 0.55) {
        ctx.fillStyle = "rgba(40,70,35,0.5)";
        ctx.fillRect(sx, sy, 3, 2);
      }
    }
  }
  ctx.fillStyle = PALETTE.dirt;
  for (const c of world.clearings) {
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(c.x - cam.x, c.y - cam.y, c.r, c.r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(40,60,35,0.8)";
  ctx.lineWidth = 6;
  ctx.strokeRect(-cam.x, -cam.y, WORLD.width, WORLD.height);
  return light;
}

function drawTree(ctx, r, x, y, time) {
  const sway = Math.sin(time * 1.2 + r.sway) * 2;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath(); ctx.ellipse(x, y + 8, 20 * r.scale, 7 * r.scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.trunk;
  ctx.fillRect(x - 4 * r.scale, y - 6 * r.scale, 8 * r.scale, 14 * r.scale);
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * r.scale;
    const top = y - (18 + i * 15) * r.scale;
    ctx.fillStyle = i % 2 ? PALETTE.pineLight : PALETTE.pine;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + sway * (i + 1) * 0.4, top + 18 * r.scale);
    ctx.lineTo(x + sway * (i + 1) * 0.4, top);
    ctx.lineTo(x + w / 2 + sway * (i + 1) * 0.4, top + 18 * r.scale);
    ctx.closePath(); ctx.fill();
  }
}

function drawRock(ctx, r, x, y) {
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath(); ctx.ellipse(x, y + 6, 18 * r.scale, 6 * r.scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(x - 16 * r.scale, y + 6 * r.scale);
  ctx.lineTo(x - 8 * r.scale, y - 12 * r.scale);
  ctx.lineTo(x + 6 * r.scale, y - 15 * r.scale);
  ctx.lineTo(x + 16 * r.scale, y + 4 * r.scale);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.moveTo(x, y - 14 * r.scale); ctx.lineTo(x + 16 * r.scale, y + 4 * r.scale); ctx.lineTo(x, y + 6 * r.scale);
  ctx.closePath(); ctx.fill();
}

function drawBush(ctx, r, x, y) {
  circle(ctx, x - 8 * r.scale, y, 11 * r.scale, PALETTE.pineLight);
  circle(ctx, x + 8 * r.scale, y, 11 * r.scale, PALETTE.pine);
  circle(ctx, x, y - 7 * r.scale, 12 * r.scale, PALETTE.pineLight);
  ctx.fillStyle = PALETTE.berry;
  for (const [dx, dy] of [[-8, -4], [4, -9], [9, 2], [-2, 3], [0, -2]]) {
    circle(ctx, x + dx * r.scale, y + dy * r.scale, 2.6 * r.scale, PALETTE.berry);
  }
}

function drawGrassTuft(ctx, r, x, y, time) {
  ctx.strokeStyle = "#7fae56";
  ctx.lineWidth = 2;
  const sway = Math.sin(time * 2 + r.sway) * 2;
  for (const dx of [-6, -2, 2, 6]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * r.scale, y + 5 * r.scale);
    ctx.quadraticCurveTo(x + dx * r.scale, y - 6 * r.scale, x + (dx + sway) * r.scale, y - 11 * r.scale);
    ctx.stroke();
  }
}

function drawBuild(ctx, b, x, y, time) {
  if (b.id === "campfire") {
    ctx.fillStyle = PALETTE.rockDark;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      circle(ctx, x + Math.cos(a) * 15, y + Math.sin(a) * 9, 4, PALETTE.rockDark);
    }
    ctx.strokeStyle = PALETTE.trunk;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 10, y + 4); ctx.lineTo(x + 10, y - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 10, y + 4); ctx.lineTo(x - 10, y - 2); ctx.stroke();
    const flicker = 1 + Math.sin(time * 11 + b.x) * 0.18;
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + 3);
    ctx.quadraticCurveTo(x, y - 30 * flicker, x + 11, y + 3);
    ctx.quadraticCurveTo(x, y + 8, x - 11, y + 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 2);
    ctx.quadraticCurveTo(x, y - 18 * flicker, x + 5, y + 2);
    ctx.quadraticCurveTo(x, y + 6, x - 5, y + 2);
    ctx.fill();
  } else if (b.id === "wall") {
    ctx.fillStyle = "#7a5a38";
    ctx.fillRect(x - 22, y - 8, 44, 16);
    ctx.strokeStyle = "#5d4429";
    ctx.lineWidth = 2;
    for (const dx of [-14, -4, 6, 16]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y - 8); ctx.lineTo(x + dx, y + 8); ctx.stroke();
    }
    ctx.fillStyle = "#8a6b4a";
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 8); ctx.lineTo(x - 14, y - 16); ctx.lineTo(x - 6, y - 8); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 8); ctx.lineTo(x + 14, y - 16); ctx.lineTo(x + 22, y - 8); ctx.closePath(); ctx.fill();
  } else if (b.id === "shelter") {
    ctx.fillStyle = "#6e5133";
    ctx.beginPath();
    ctx.moveTo(x - 30, y + 14); ctx.lineTo(x, y - 26); ctx.lineTo(x + 30, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#86663f";
    ctx.beginPath();
    ctx.moveTo(x, y - 26); ctx.lineTo(x + 30, y + 14); ctx.lineTo(x + 8, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2c2118";
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 14); ctx.lineTo(x, y - 4); ctx.lineTo(x + 9, y + 14); ctx.closePath(); ctx.fill();
  } else if (b.id === "torch") {
    ctx.strokeStyle = PALETTE.trunk;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y - 10); ctx.stroke();
    const flicker = 1 + Math.sin(time * 13 + b.y) * 0.2;
    circle(ctx, x, y - 14, 6 * flicker, PALETTE.fire);
    circle(ctx, x, y - 14, 3 * flicker, PALETTE.fireCore);
  }
}

function drawWolf(ctx, wolf, x, y, night) {
  const facing = wolf.vx < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath(); ctx.ellipse(0, 10, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = wolf.hurt > 0 ? "#8a4a4a" : PALETTE.wolf;
  ctx.beginPath(); ctx.ellipse(0, 0, 19, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.wolfDark;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-17, -2); ctx.quadraticCurveTo(-26, -8, -24, -14); ctx.stroke();
  ctx.fillStyle = PALETTE.wolf;
  ctx.beginPath(); ctx.ellipse(17, -6, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(11, -11); ctx.lineTo(13, -18); ctx.lineTo(17, -11); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, -11); ctx.lineTo(21, -17); ctx.lineTo(23, -10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.wolfDark;
  ctx.fillRect(-12, 7, 5, 8); ctx.fillRect(8, 7, 5, 8);
  ctx.fillStyle = night ? "#ffd75e" : "#1c1c1c";
  circle(ctx, 19, -7, 1.8, night ? "#ffd75e" : "#1c1c1c");
  ctx.restore();
  if (wolf.health < 40) {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x - 16, y - 26, 32, 4);
    ctx.fillStyle = "#d95f4b";
    ctx.fillRect(x - 16, y - 26, 32 * Math.max(0, wolf.health / 46), 4);
  }
}

function drawPlayer(ctx, player, x, y, time) {
  const bob = Math.sin(player.walkPhase * 10) * 2;
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = player.hurt > 0 ? "#d95f4b" : PALETTE.coat;
  ctx.beginPath(); ctx.ellipse(x, y + 2 + bob * 0.3, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, x, y - 13 + bob * 0.3, 8, PALETTE.skin);
  ctx.fillStyle = "#5d4429";
  ctx.beginPath(); ctx.arc(x, y - 15 + bob * 0.3, 8, Math.PI, Math.PI * 2); ctx.fill();
  // Axe swings toward the aim direction.
  const swingAngle = player.aim + (player.swing > 0 ? (0.5 - player.swing) * 2.2 : 0.5);
  const hx = x + Math.cos(swingAngle) * 12;
  const hy = y + Math.sin(swingAngle) * 12;
  ctx.strokeStyle = PALETTE.trunk;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(swingAngle) * 14, hy + Math.sin(swingAngle) * 14); ctx.stroke();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.arc(hx + Math.cos(swingAngle) * 15, hy + Math.sin(swingAngle) * 15, 5, swingAngle - 0.7, swingAngle + 0.7);
  ctx.fill();
  if (player.swing > 0) {
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 34, player.aim - 0.9, player.aim + 0.9);
    ctx.stroke();
  }
}

function drawLighting(ctx, world, cam) {
  const light = daylight(world);
  if (light > 0.92) return;
  const darkness = (1 - light) * 0.78;
  ctx.save();
  ctx.fillStyle = `rgba(8,12,30,${darkness.toFixed(3)})`;
  ctx.fillRect(0, 0, cam.w, cam.h);
  ctx.globalCompositeOperation = "destination-out";
  // Punch soft holes of light by drawing on an offscreen pass is costly; instead
  // overlay warm glows that read as light against the dark wash.
  ctx.globalCompositeOperation = "source-over";
  for (const src of lightSources(world)) {
    const x = src.x - cam.x;
    const y = src.y - cam.y;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, src.r);
    glow.addColorStop(0, "rgba(255,190,90,0.34)");
    glow.addColorStop(0.55, "rgba(255,170,80,0.13)");
    glow.addColorStop(1, "rgba(255,170,80,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, src.r, 0, Math.PI * 2); ctx.fill();
  }
  const px = world.player.x - cam.x;
  const py = world.player.y - cam.y;
  const own = ctx.createRadialGradient(px, py, 4, px, py, 120);
  own.addColorStop(0, "rgba(255,230,170,0.16)");
  own.addColorStop(1, "rgba(255,230,170,0)");
  ctx.fillStyle = own;
  ctx.beginPath(); ctx.arc(px, py, 120, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRain(ctx, world, cam, time) {
  if (world.rain <= 0) return;
  ctx.strokeStyle = "rgba(180,210,255,0.5)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = ((i * 137 + time * 420) % (cam.w + 40)) - 20;
    const y = ((i * 89 + time * 640) % (cam.h + 30)) - 15;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 13);
  }
  ctx.stroke();
}

function bar(ctx, x, y, w, frac, colour, label) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(x, y, w, 13);
  ctx.fillStyle = colour;
  ctx.fillRect(x + 1, y + 1, (w - 2) * Math.max(0, Math.min(1, frac)), 11);
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 10px system-ui, sans-serif";
  ctx.fillText(label, x + 5, y + 10);
}

function itemIcon(ctx, item, x, y) {
  if (item === "wood") {
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(x - 8, y - 3, 16, 6);
    circle(ctx, x + 8, y, 3, "#a97c50");
  } else if (item === "stone") {
    circle(ctx, x, y, 6, PALETTE.rock);
    circle(ctx, x - 2, y - 2, 3, "#b6bcc4");
  } else if (item === "fiber") {
    ctx.strokeStyle = "#7fae56";
    ctx.lineWidth = 2;
    for (const dx of [-4, 0, 4]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y + 5); ctx.quadraticCurveTo(x + dx, y - 4, x + dx + 2, y - 7); ctx.stroke();
    }
  } else {
    circle(ctx, x - 3, y, 4, PALETTE.berry);
    circle(ctx, x + 3, y + 1, 4, "#e06a88");
    circle(ctx, x, y - 4, 3, PALETTE.berry);
  }
}

function drawHud(ctx, game) {
  const { world, cam } = game;
  const p = world.player;
  // Status panel
  ctx.fillStyle = PALETTE.hud;
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(14, 12, 236, 96, 10); ctx.fill(); ctx.stroke();
  bar(ctx, 26, 22, 212, p.health / 100, "#d95f4b", `HEALTH ${Math.ceil(p.health)}`);
  bar(ctx, 26, 42, 212, p.hunger / 100, "#e8a33d", `HUNGER ${Math.ceil(p.hunger)}`);
  bar(ctx, 26, 62, 212, p.stamina / 100, "#7fae56", `STAMINA ${Math.ceil(p.stamina)}`);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillText(`Day ${world.day} · Nights survived ${world.nightsSurvived} · Wolves down ${world.kills}`, 26, 96);
  // Day dial
  const cx = cam.w / 2;
  ctx.fillStyle = PALETTE.hud;
  ctx.beginPath(); ctx.roundRect(cx - 110, 12, 220, 52, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(isNight(world) ? "NIGHT — wolves are out" : world.clock > 0.48 ? "DUSK — build before dark" : "DAY — gather and build", cx, 28);
  ctx.strokeStyle = "rgba(243,234,210,0.4)";
  ctx.beginPath(); ctx.arc(cx, 60, 24, Math.PI, Math.PI * 2); ctx.stroke();
  const angle = Math.PI + world.clock * Math.PI;
  const sunX = cx + Math.cos(angle) * 24;
  const sunY = 60 + Math.sin(angle) * 24;
  circle(ctx, sunX, sunY, 5, isNight(world) ? "#dfe6ff" : "#ffd75e");
  ctx.textAlign = "left";
  // Inventory
  const invY = cam.h - 118;
  ctx.fillStyle = PALETTE.hud;
  ctx.beginPath(); ctx.roundRect(14, invY, 252, 104, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText("INVENTORY  (F eats berries)", 26, invY + 18);
  const items = [["wood", "Wood"], ["stone", "Stone"], ["fiber", "Fiber"], ["berries", "Berries"]];
  items.forEach(([item, label], i) => {
    const x = 26 + (i % 2) * 118;
    const y = invY + 32 + Math.floor(i / 2) * 34;
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.beginPath(); ctx.roundRect(x, y, 108, 28, 6); ctx.fill();
    itemIcon(ctx, item, x + 16, y + 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(`${label} ${world.inventory[item]}`, x + 30, y + 18);
  });
  // Build menu
  const menuW = RECIPES.length * 128;
  const menuX = cam.w - menuW - 14;
  const menuY = cam.h - 92;
  ctx.fillStyle = PALETTE.hud;
  ctx.beginPath(); ctx.roundRect(menuX, menuY, menuW, 78, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText("BUILD — press a number, click to place", menuX + 10, menuY + 16);
  RECIPES.forEach((recipe, i) => {
    const x = menuX + 8 + i * 128;
    const afford = canAfford(world.inventory, recipe.cost);
    ctx.fillStyle = game.buildMode === recipe.id ? "rgba(255,209,102,0.28)" : "rgba(255,255,255,0.06)";
    ctx.beginPath(); ctx.roundRect(x, menuY + 24, 118, 46, 6); ctx.fill();
    ctx.fillStyle = afford ? PALETTE.text : "#9a8f74";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(`${recipe.key} ${recipe.name}`, x + 7, menuY + 40);
    ctx.font = "10px system-ui, sans-serif";
    ctx.fillText(costText(recipe.cost), x + 7, menuY + 55);
  });
  // Objective message
  if (world.messageTimer > 0) {
    ctx.fillStyle = PALETTE.hud;
    ctx.beginPath(); ctx.roundRect(cx - 250, 72, 500, 30, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = "13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(world.message, cx, 91);
    ctx.textAlign = "left";
  }
  drawMinimap(ctx, game);
  drawThreatArrows(ctx, game);
}

function drawMinimap(ctx, game) {
  const { world, cam } = game;
  const w = 150;
  const h = 100;
  const x = cam.w - w - 14;
  const y = 12;
  ctx.fillStyle = "rgba(20,34,22,0.85)";
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  const sx = (wx) => x + (wx / WORLD.width) * w;
  const sy = (wy) => y + (wy / WORLD.height) * h;
  for (const b of world.builds) circle(ctx, sx(b.x), sy(b.y), 2.5, "#ffd75e");
  for (const wolf of world.wolves) circle(ctx, sx(wolf.x), sy(wolf.y), 2.5, "#ff6b5e");
  circle(ctx, sx(world.player.x), sy(world.player.y), 3.5, "#ffffff");
  ctx.fillStyle = PALETTE.muted;
  ctx.font = "9px system-ui, sans-serif";
  ctx.fillText("HOLLOW MAP", x + 8, y + 12);
}

function drawThreatArrows(ctx, game) {
  const { world, cam } = game;
  for (const wolf of world.wolves) {
    const sx = wolf.x - cam.x;
    const sy = wolf.y - cam.y;
    if (sx >= 0 && sx <= cam.w && sy >= 0 && sy <= cam.h) continue;
    const cx = cam.w / 2;
    const cy = cam.h / 2;
    const angle = Math.atan2(sy - cy, sx - cx);
    const ax = cx + Math.cos(angle) * (cam.w / 2 - 36);
    const ay = cy + Math.sin(angle) * (cam.h / 2 - 36);
    ctx.fillStyle = "#ff6b5e";
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(10, 0); ctx.lineTo(-6, -6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

export function drawScene(ctx, game) {
  const { world, cam, time } = game;
  drawGround(ctx, world, cam);
  const sorted = [...world.resources].sort((a, b) => a.y - b.y);
  for (const r of sorted) {
    if (r.hitsLeft <= 0) continue;
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    if (x < -60 || y < -80 || x > cam.w + 60 || y > cam.h + 60) continue;
    if (r.kind === "tree") drawTree(ctx, r, x, y, time);
    else if (r.kind === "rock") drawRock(ctx, r, x, y);
    else if (r.kind === "bush") drawBush(ctx, r, x, y);
    else drawGrassTuft(ctx, r, x, y, time);
  }
  for (const b of world.builds) drawBuild(ctx, b, b.x - cam.x, b.y - cam.y, time);
  if (game.buildMode) {
    const gx = game.mouseWorld.x - cam.x;
    const gy = game.mouseWorld.y - cam.y;
    ctx.strokeStyle = game.buildValid ? "rgba(255,209,102,0.9)" : "rgba(255,107,94,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(gx, gy, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.arc(world.player.x - cam.x, world.player.y - cam.y, 150, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.stroke();
  }
  for (const wolf of world.wolves) drawWolf(ctx, wolf, wolf.x - cam.x, wolf.y - cam.y, isNight(world));
  drawPlayer(ctx, world.player, world.player.x - cam.x, world.player.y - cam.y, time);
  for (const p of world.particles) circle(ctx, p.x - cam.x, p.y - cam.y, 2.5, p.colour);
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const f of world.floaters) {
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y - (1.4 - f.life) * 26);
  }
  ctx.textAlign = "left";
  drawLighting(ctx, world, cam);
  drawRain(ctx, world, cam, time);
  drawHud(ctx, game);
  if (game.mode === "title") drawTitle(ctx, game);
  if (game.mode === "over") drawGameOver(ctx, game);
  if (game.mode === "paused") drawPaused(ctx, game);
}

function panel(ctx, cam, w, h) {
  ctx.fillStyle = "rgba(8,14,10,0.72)";
  ctx.fillRect(0, 0, cam.w, cam.h);
  ctx.fillStyle = "rgba(20,32,22,0.96)";
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.beginPath(); ctx.roundRect(cam.w / 2 - w / 2, cam.h / 2 - h / 2, w, h, 14); ctx.fill(); ctx.stroke();
}

function drawTitle(ctx, game) {
  const { cam } = game;
  panel(ctx, cam, 560, 330);
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.fireCore;
  ctx.font = "bold 38px Georgia, serif";
  ctx.fillText("THORNLIGHT HOLLOW", cam.w / 2, cam.h / 2 - 108);
  ctx.fillStyle = PALETTE.text;
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillText("Gather by day. Build before dark. Keep the fire lit.", cam.w / 2, cam.h / 2 - 76);
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillStyle = PALETTE.muted;
  const lines = [
    "WASD / arrows — move        Mouse — aim        Click or Space — chop & fight",
    "E — gather nearest        Shift — sprint        F — eat berries",
    "1–4 — choose a build, then click to place it        P — pause",
    "Wolves hunt at night. Firelight and thorn walls keep you alive.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, cam.w / 2, cam.h / 2 - 36 + i * 24));
  ctx.fillStyle = PALETTE.fire;
  ctx.beginPath(); ctx.roundRect(cam.w / 2 - 110, cam.h / 2 + 76, 220, 42, 10); ctx.fill();
  ctx.fillStyle = "#2c1c08";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText("ENTER THE HOLLOW", cam.w / 2, cam.h / 2 + 103);
  ctx.textAlign = "left";
}

function drawGameOver(ctx, game) {
  const { cam, world } = game;
  panel(ctx, cam, 480, 260);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ff8a7a";
  ctx.font = "bold 32px Georgia, serif";
  ctx.fillText("THE HOLLOW CLAIMS YOU", cam.w / 2, cam.h / 2 - 62);
  ctx.fillStyle = PALETTE.text;
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(`You survived ${world.nightsSurvived} night${world.nightsSurvived === 1 ? "" : "s"} and reached day ${world.day}.`, cam.w / 2, cam.h / 2 - 24);
  ctx.fillText(`Gathered ${world.gathered} · Built ${world.built} · Wolves down ${world.kills}`, cam.w / 2, cam.h / 2 + 4);
  ctx.fillStyle = PALETTE.fire;
  ctx.beginPath(); ctx.roundRect(cam.w / 2 - 100, cam.h / 2 + 34, 200, 40, 10); ctx.fill();
  ctx.fillStyle = "#2c1c08";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("TRY AGAIN (R)", cam.w / 2, cam.h / 2 + 60);
  ctx.textAlign = "left";
}

function drawPaused(ctx, game) {
  const { cam } = game;
  panel(ctx, cam, 340, 150);
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText("Paused", cam.w / 2, cam.h / 2 - 8);
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillText("Press P to keep surviving.", cam.w / 2, cam.h / 2 + 22);
  ctx.textAlign = "left";
}

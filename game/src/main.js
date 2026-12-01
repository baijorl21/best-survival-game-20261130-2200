// Thornlight Hollow: game loop, survival rules, building, and screenshot scenes.
import { WORLD, PLAYER, WOLF, RECIPES, RESOURCE_KINDS, DAY_LENGTH, canAfford, payCost } from "./config.js";
import { makeRandom, seedFromQuery, shotFromQuery } from "./random.js";
import { createWorld, isNight, spawnWolf, nearestResource, addFloater, burst, lightSources } from "./world.js";
import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import { drawScene } from "./render.js";

const canvas = document.getElementById("game");
canvas.width = 1280;
canvas.height = 720;
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const input = createInput(canvas);
const audio = createAudio();
const random = makeRandom(seedFromQuery());

const game = {
  world: createWorld(random),
  cam: { x: 0, y: 0, w: canvas.width, h: canvas.height },
  mode: "title",
  buildMode: "",
  buildValid: false,
  mouseWorld: { x: 0, y: 0 },
  time: 0,
  wasNight: false,
};

function say(text) {
  game.world.message = text;
  game.world.messageTimer = 5;
  status.textContent = text;
}

function reset() {
  game.world = createWorld(random);
  game.mode = "playing";
  game.buildMode = "";
  game.wasNight = false;
  say("Gather wood and stone before dark.");
}

function cameraFollow() {
  const p = game.world.player;
  game.cam.x = Math.max(0, Math.min(WORLD.width - game.cam.w, p.x - game.cam.w / 2));
  game.cam.y = Math.max(0, Math.min(WORLD.height - game.cam.h, p.y - game.cam.h / 2));
}

function gather(resource) {
  const world = game.world;
  const kind = RESOURCE_KINDS[resource.kind];
  resource.hitsLeft -= 1;
  audio.chop();
  burst(world, resource.x, resource.y, resource.kind === "tree" ? "#7fae56" : "#c9bd9d", 6);
  if (resource.hitsLeft <= 0) {
    world.inventory[kind.yields] += kind.amount;
    world.gathered += kind.amount;
    addFloater(world, resource.x, resource.y - 24, `+${kind.amount} ${kind.yields}`);
    audio.pickup();
    resource.regrow = resource.kind === "bush" || resource.kind === "grass" ? 25 : 55;
    if (world.gathered >= 6 && world.built === 0) say("Press 1 for a campfire, then click to place it.");
  } else {
    addFloater(world, resource.x, resource.y - 24, `${kind.label} ${resource.hitsLeft} hits left`, "#f3ead2");
  }
}

function swing() {
  const world = game.world;
  const p = world.player;
  if (p.swingCooldown > 0) return;
  p.swing = 0.5;
  p.swingCooldown = PLAYER.swingCooldown;
  p.stamina = Math.max(0, p.stamina - 4);
  const aimX = p.x + Math.cos(p.aim) * PLAYER.swingReach;
  const aimY = p.y + Math.sin(p.aim) * PLAYER.swingReach;
  for (const wolf of world.wolves) {
    if (Math.hypot(wolf.x - aimX, wolf.y - aimY) < 42) {
      wolf.health -= 16;
      wolf.hurt = 0.25;
      wolf.vx += Math.cos(p.aim) * 160;
      wolf.vy += Math.sin(p.aim) * 160;
      audio.wolfHit();
      burst(world, wolf.x, wolf.y, "#d95f4b", 7);
      if (wolf.health <= 0) {
        world.kills += 1;
        addFloater(world, wolf.x, wolf.y - 20, "Wolf driven off!");
        world.inventory.berries += 1;
      }
    }
  }
  world.wolves = world.wolves.filter((wolf) => wolf.health > 0);
  const resource = nearestResource(world, aimX, aimY, 46) ?? nearestResource(world, p.x, p.y, 52);
  if (resource) gather(resource);
}

function tryBuild() {
  const world = game.world;
  const recipe = RECIPES.find((r) => r.id === game.buildMode);
  if (!recipe || !game.buildValid) return;
  if (!canAfford(world.inventory, recipe.cost)) {
    say(`Not enough for a ${recipe.name}.`);
    return;
  }
  payCost(world.inventory, recipe.cost);
  world.builds.push({ id: recipe.id, x: game.mouseWorld.x, y: game.mouseWorld.y, health: recipe.id === "wall" ? 60 : 999 });
  world.built += 1;
  audio.build();
  addFloater(world, game.mouseWorld.x, game.mouseWorld.y - 26, `${recipe.name} built`);
  if (recipe.id === "campfire") say("Firelight heals you and holds wolves back.");
  if (!canAfford(world.inventory, recipe.cost)) game.buildMode = "";
}

function eatBerries() {
  const world = game.world;
  if (world.inventory.berries <= 0) {
    say("No berries. Berry bushes grow in the clearings.");
    return;
  }
  world.inventory.berries -= 1;
  world.player.hunger = Math.min(PLAYER.maxHunger, world.player.hunger + 34);
  world.player.health = Math.min(PLAYER.maxHealth, world.player.health + 6);
  audio.eat();
  addFloater(world, world.player.x, world.player.y - 30, "+34 hunger", "#e06a88");
}

function updatePlayer(dt) {
  const world = game.world;
  const p = world.player;
  const move = input.moveVector();
  const sprinting = input.keys.has("shift") && p.stamina > 2 && move.moving;
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.speed;
  p.vx = move.x * speed;
  p.vy = move.y * speed;
  p.x = Math.max(20, Math.min(WORLD.width - 20, p.x + p.vx * dt));
  p.y = Math.max(20, Math.min(WORLD.height - 20, p.y + p.vy * dt));
  if (move.moving) {
    p.facing = move.x < 0 ? -1 : 1;
    p.walkPhase += dt * (sprinting ? 1.6 : 1.1);
  }
  p.stamina = Math.max(0, Math.min(PLAYER.maxStamina, p.stamina + (sprinting ? -16 : 11) * dt));
  p.aim = Math.atan2(game.mouseWorld.y - p.y, game.mouseWorld.x - p.x);
  p.swing = Math.max(0, p.swing - dt * 2.4);
  p.swingCooldown = Math.max(0, p.swingCooldown - dt);
  p.hurt = Math.max(0, p.hurt - dt);
  const hungerRate = world.rain > 0 ? 0.62 : 0.45;
  p.hunger = Math.max(0, p.hunger - hungerRate * dt * (sprinting ? 1.6 : 1));
  if (p.hunger <= 0) p.health -= 1.6 * dt;
  const nearFire = lightSources(world).some((l) => Math.hypot(l.x - p.x, l.y - p.y) < 120);
  const nearShelter = world.builds.some((b) => b.id === "shelter" && Math.hypot(b.x - p.x, b.y - p.y) < 70);
  if (p.hunger > 25 && (nearFire || nearShelter)) {
    p.health = Math.min(PLAYER.maxHealth, p.health + (nearShelter ? 3.2 : 1.7) * dt);
  }
  if (input.mouse.down || input.keys.has(" ")) swing();
  if (input.takePressed("e")) {
    const resource = nearestResource(world, p.x, p.y, 64);
    if (resource) gather(resource);
    else say("Nothing to gather here. Stand by a tree, rock, bush, or grass.");
  }
  if (input.takePressed("f")) eatBerries();
  for (const recipe of RECIPES) {
    if (input.takePressed(recipe.key)) {
      game.buildMode = game.buildMode === recipe.id ? "" : recipe.id;
      if (game.buildMode) say(`${recipe.name}: ${recipe.blurb} Click to place.`);
    }
  }
  if (input.takePressed("escape")) game.buildMode = "";
  if (game.buildMode && input.takeClick()) tryBuild();
  if (p.health <= 0) {
    game.mode = "over";
    say("The hollow claims you.");
  }
}

function updateWolves(dt) {
  const world = game.world;
  const p = world.player;
  const fires = lightSources(world);
  for (const wolf of world.wolves) {
    wolf.biteCooldown = Math.max(0, wolf.biteCooldown - dt);
    wolf.hurt = Math.max(0, wolf.hurt - dt);
    const dx = p.x - wolf.x;
    const dy = p.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    const fireDist = fires.reduce((best, l) => Math.min(best, Math.hypot(l.x - wolf.x, l.y - wolf.y)), Infinity);
    const heldBack = fireDist < 150 && !wolf.bold;
    const speed = WOLF.speed * (isNight(world) ? 1.12 : 0.85);
    if (dist < WOLF.sight && !heldBack) {
      wolf.vx += (dx / dist) * speed * dt * 3.2;
      wolf.vy += (dy / dist) * speed * dt * 3.2;
    } else if (heldBack && dist < 260) {
      wolf.prowl += dt * 1.7;
      wolf.vx += Math.cos(wolf.prowl) * 26 * dt;
      wolf.vy += Math.sin(wolf.prowl) * 26 * dt;
    } else {
      wolf.prowl += dt * 0.6;
      wolf.vx += Math.cos(wolf.prowl) * 10 * dt;
      wolf.vy += Math.sin(wolf.prowl) * 10 * dt;
    }
    // Thorn walls block and wound wolves that press against them.
    for (const b of world.builds) {
      if (b.id !== "wall") continue;
      const bd = Math.hypot(b.x - wolf.x, b.y - wolf.y);
      if (bd < 34) {
        wolf.vx += ((wolf.x - b.x) / (bd || 1)) * 220 * dt;
        wolf.vy += ((wolf.y - b.y) / (bd || 1)) * 220 * dt;
        b.health -= 5 * dt;
        if (Math.random() < dt * 2) burst(world, b.x, b.y, "#8a6b4a", 2);
      }
    }
    wolf.vx *= 0.9;
    wolf.vy *= 0.9;
    wolf.x = Math.max(24, Math.min(WORLD.width - 24, wolf.x + wolf.vx * dt));
    wolf.y = Math.max(24, Math.min(WORLD.height - 24, wolf.y + wolf.vy * dt));
    if (dist < WOLF.radius + PLAYER.radius + 4 && wolf.biteCooldown <= 0) {
      wolf.biteCooldown = WOLF.biteCooldown;
      p.health -= WOLF.bite;
      p.hurt = 0.3;
      audio.hurt();
      burst(world, p.x, p.y, "#d95f4b", 6);
      say("A wolf bites! Fight with click, or fall back to firelight.");
    }
  }
  world.builds = world.builds.filter((b) => b.health > 0);
}

function updateWorld(dt) {
  const world = game.world;
  const previous = world.clock;
  world.clock = (world.clock + dt / DAY_LENGTH) % 1;
  if (previous > world.clock) {
    world.day += 1;
    world.nightsSurvived += 1;
    audio.dawn();
    say(`Dawn of day ${world.day}. You survived the night.`);
  }
  const night = isNight(world);
  if (night && !game.wasNight) {
    audio.night();
    say("Night falls. Wolves are hunting — stay near firelight.");
    const pack = 2 + Math.min(3, world.nightsSurvived);
    for (let i = 0; i < pack; i++) spawnWolf(world, random, i === 0 && world.nightsSurvived >= 1);
  }
  if (!night && game.wasNight && world.clock > 0.9) {
    world.wolves = world.wolves.slice(0, 1);
  }
  game.wasNight = night;
  world.spawnTimer -= dt;
  if (night && world.spawnTimer <= 0) {
    world.spawnTimer = 18;
    if (world.wolves.length < 3 + world.nightsSurvived) spawnWolf(world, random);
  }
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.rain = world.rain > 0 ? 0 : 14;
    world.rainTimer = world.rain > 0 ? 14 : 55;
    if (world.rain > 0) say("Rain rolls over the hollow. Hunger falls faster.");
  }
  if (world.rain > 0) world.rain -= dt;
  for (const r of world.resources) {
    if (r.hitsLeft <= 0 && r.regrow > 0) {
      r.regrow -= dt;
      if (r.regrow <= 0) r.hitsLeft = RESOURCE_KINDS[r.kind].hits;
    }
  }
  for (const f of world.floaters) f.life -= dt;
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  world.messageTimer = Math.max(0, world.messageTimer - dt);
}

function updateBuildGhost() {
  const world = game.world;
  game.mouseWorld.x = game.cam.x + input.mouse.x;
  game.mouseWorld.y = game.cam.y + input.mouse.y;
  if (!game.buildMode) {
    game.buildValid = false;
    return;
  }
  const dist = Math.hypot(game.mouseWorld.x - world.player.x, game.mouseWorld.y - world.player.y);
  const blocked = world.builds.some((b) => Math.hypot(b.x - game.mouseWorld.x, b.y - game.mouseWorld.y) < 34)
    || world.resources.some((r) => r.hitsLeft > 0 && Math.hypot(r.x - game.mouseWorld.x, r.y - game.mouseWorld.y) < 26);
  game.buildValid = dist < 150 && dist > 24 && !blocked;
}

function step(dt) {
  game.time += dt;
  if (game.mode === "title") {
    if (input.takeClick() || input.takePressed("enter")) {
      audio.unlock();
      reset();
    }
    cameraFollow();
    input.endFrame();
    return;
  }
  if (game.mode === "over") {
    if (input.takePressed("r") || input.takeClick()) reset();
    input.endFrame();
    return;
  }
  if (input.takePressed("p")) game.mode = game.mode === "paused" ? "playing" : "paused";
  if (game.mode === "paused") {
    input.endFrame();
    return;
  }
  updateBuildGhost();
  updatePlayer(dt);
  updateWolves(dt);
  updateWorld(dt);
  cameraFollow();
  input.endFrame();
}

// Screenshot scenes: real game states posed through the same update and draw path.
function poseShot(name) {
  const world = game.world;
  const p = world.player;
  game.mode = "playing";
  world.inventory = { wood: 9, stone: 6, fiber: 5, berries: 4 };
  world.gathered = 18;
  world.built = 4;
  world.builds = [
    { id: "campfire", x: p.x - 70, y: p.y + 46, health: 999 },
    { id: "shelter", x: p.x + 96, y: p.y + 58, health: 999 },
    { id: "wall", x: p.x - 150, y: p.y - 30, health: 60 },
    { id: "wall", x: p.x + 150, y: p.y - 30, health: 60 },
    { id: "torch", x: p.x + 40, y: p.y - 80, health: 999 },
  ];
  // Arrange a readable camp clearing: trees, stone, and berries near the player.
  const spots = [
    ["tree", -210, -120], ["tree", 230, -150], ["tree", -260, 90], ["tree", 280, 60],
    ["rock", -170, 140], ["rock", 190, 150], ["bush", -120, -170], ["bush", 130, -190],
    ["grass", -60, 170], ["grass", 80, 190],
  ];
  for (const [kind, dx, dy] of spots) {
    const r = world.resources.find((item) => item.kind === kind && Math.hypot(item.x - p.x, item.y - p.y) > 320);
    if (r) { r.x = p.x + dx; r.y = p.y + dy; r.hitsLeft = RESOURCE_KINDS[kind].hits; }
  }
  if (name === "cover") {
    world.clock = 0.34;
    p.health = 88; p.hunger = 72;
    p.aim = -0.5;
    p.swing = 0.3;
    spawnWolf(world, random);
    const wolf = world.wolves[0];
    wolf.x = p.x + 250; wolf.y = p.y - 90; wolf.vx = -40;
    addFloater(world, p.x - 70, p.y + 10, "+2 wood");
    say("Day 1 — camp built, wolves circling. Keep the fire lit.");
  } else if (name === "night") {
    world.clock = 0.78;
    world.day = 2; world.nightsSurvived = 1;
    p.health = 76; p.hunger = 58;
    p.aim = 0.4;
    for (let i = 0; i < 3; i++) spawnWolf(world, random, i === 0);
    world.wolves[0].x = p.x - 260; world.wolves[0].y = p.y - 60;
    world.wolves[1].x = p.x + 280; world.wolves[1].y = p.y + 90;
    world.wolves[2].x = p.x + 120; world.wolves[2].y = p.y - 210;
    say("Night 2 — the pack tests your thorn walls.");
  } else if (name === "gather") {
    world.clock = 0.2;
    p.health = 94; p.hunger = 80;
    p.swing = 0.3;
    const tree = nearestResource(world, p.x, p.y, 4000);
    if (tree) {
      tree.kind = "tree"; tree.hitsLeft = 2;
      tree.x = p.x + 44; tree.y = p.y - 10;
      p.aim = Math.atan2(tree.y - p.y, tree.x - p.x);
      addFloater(world, tree.x, tree.y - 30, "+2 wood");
    }
    game.buildMode = "wall";
    game.mouseWorld.x = p.x - 90;
    game.mouseWorld.y = p.y + 70;
    game.buildValid = true;
    say("Chop pines for wood, then place a thorn wall (2).");
  } else if (name === "dawn") {
    world.clock = 0.04;
    world.day = 3; world.nightsSurvived = 2; world.kills = 3;
    p.health = 64; p.hunger = 41;
    p.aim = -0.2;
    world.rain = 10;
    say("Dawn of day 3. You survived the night — gather again.");
  }
  cameraFollow();
}

const shot = shotFromQuery();
if (shot) poseShot(shot);
else cameraFollow();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) step(dt);
  else game.time += dt;
  drawScene(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

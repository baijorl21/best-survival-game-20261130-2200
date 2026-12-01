// World generation: the hollow itself, its resources, builds, and wolves.
import { WORLD, RESOURCE_KINDS, WOLF } from "./config.js";

export function createWorld(random) {
  const resources = [];
  const scatter = (kind, count, margin) => {
    for (let i = 0; i < count; i++) {
      resources.push({
        kind,
        x: random.range(margin, WORLD.width - margin),
        y: random.range(margin, WORLD.height - margin),
        hitsLeft: RESOURCE_KINDS[kind].hits,
        scale: random.range(0.85, 1.2),
        sway: random.range(0, Math.PI * 2),
        regrow: 0,
      });
    }
  };
  scatter("tree", 90, 60);
  scatter("rock", 42, 60);
  scatter("bush", 34, 60);
  scatter("grass", 60, 50);
  const clearings = [];
  for (let i = 0; i < 26; i++) {
    clearings.push({ x: random.range(0, WORLD.width), y: random.range(0, WORLD.height), r: random.range(30, 90) });
  }
  return {
    resources,
    clearings,
    builds: [],
    wolves: [],
    floaters: [],
    particles: [],
    player: {
      x: WORLD.width / 2, y: WORLD.height / 2,
      vx: 0, vy: 0, facing: 1, aim: 0,
      health: 100, hunger: 86, stamina: 100,
      swing: 0, swingCooldown: 0, hurt: 0, walkPhase: 0,
    },
    inventory: { wood: 0, stone: 0, fiber: 0, berries: 1 },
    clock: 0.12, // fraction of the day cycle; 0 is dawn
    day: 1,
    nightsSurvived: 0,
    rain: 0,
    rainTimer: 40,
    spawnTimer: 6,
    message: "Gather wood and stone before dark.",
    messageTimer: 6,
    kills: 0,
    gathered: 0,
    built: 0,
  };
}

export function isNight(world) {
  return world.clock > 0.58 && world.clock < 0.97;
}

export function daylight(world) {
  // 1 at noon, 0 at midnight, smooth through dawn and dusk.
  const t = world.clock;
  if (t < 0.08) return 0.25 + t * 6;
  if (t < 0.5) return 1;
  if (t < 0.62) return 1 - (t - 0.5) * 7;
  if (t < 0.92) return 0.08;
  return 0.08 + (t - 0.92) * 2;
}

export function spawnWolf(world, random, bold = false) {
  const angle = random.range(0, Math.PI * 2);
  const dist = random.range(430, 560);
  const x = Math.max(30, Math.min(WORLD.width - 30, world.player.x + Math.cos(angle) * dist));
  const y = Math.max(30, Math.min(WORLD.height - 30, world.player.y + Math.sin(angle) * dist));
  world.wolves.push({
    x, y, vx: 0, vy: 0,
    health: WOLF.health + world.nightsSurvived * 4,
    biteCooldown: 0, hurt: 0, bold, prowl: random.range(0, Math.PI * 2),
  });
}

export function nearestResource(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const r of world.resources) {
    if (r.hitsLeft <= 0) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestDist) { best = r; bestDist = d; }
  }
  return best;
}

export function addFloater(world, x, y, text, colour = "#ffe08a") {
  world.floaters.push({ x, y, text, colour, life: 1.4 });
}

export function burst(world, x, y, colour, count = 8) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 30 + Math.random() * 70;
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: 0.6, colour });
  }
}

export function lightSources(world) {
  const lights = [];
  for (const b of world.builds) {
    if (b.id === "campfire") lights.push({ x: b.x, y: b.y, r: 210 });
    if (b.id === "torch") lights.push({ x: b.x, y: b.y, r: 110 });
  }
  return lights;
}

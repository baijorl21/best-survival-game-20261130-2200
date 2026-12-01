// Thornlight Hollow: tuning constants, recipes, and the colour palette.
export const WORLD = { width: 2400, height: 1600, tile: 48 };
export const DAY_LENGTH = 150; // seconds for one full day + night cycle
export const DAY_FRACTION = 0.58; // share of the cycle that counts as daylight
export const PLAYER = {
  radius: 15,
  speed: 215,
  sprintSpeed: 310,
  maxHealth: 100,
  maxHunger: 100,
  maxStamina: 100,
  swingReach: 58,
  swingCooldown: 0.34,
};
export const WOLF = { radius: 16, speed: 118, health: 42, bite: 9, biteCooldown: 0.9, sight: 520 };
export const RECIPES = [
  { id: "campfire", name: "Campfire", key: "1", cost: { wood: 3, stone: 2 }, blurb: "Light, warmth, healing. Wolves keep back." },
  { id: "wall", name: "Thorn Wall", key: "2", cost: { wood: 2 }, blurb: "Blocks wolves. Build a ring before dark." },
  { id: "shelter", name: "Lean-to Shelter", key: "3", cost: { wood: 5, fiber: 3 }, blurb: "Rest here to heal twice as fast." },
  { id: "torch", name: "Standing Torch", key: "4", cost: { wood: 1, fiber: 1 }, blurb: "A small pool of light anywhere." },
];
export const RESOURCE_KINDS = {
  tree: { yields: "wood", hits: 3, amount: 2, radius: 17, label: "Pine tree" },
  rock: { yields: "stone", hits: 3, amount: 2, radius: 15, label: "Stone outcrop" },
  bush: { yields: "berries", hits: 1, amount: 2, radius: 14, label: "Berry bush" },
  grass: { yields: "fiber", hits: 1, amount: 2, radius: 12, label: "Grass tuft" },
};
export const PALETTE = {
  grassDay: "#5d8a4a",
  grassDark: "#4c7440",
  grassNight: "#22331f",
  dirt: "#8a6b4a",
  pine: "#2e5d3a",
  pineLight: "#3f7d4c",
  trunk: "#6b4a2f",
  rock: "#8d9299",
  rockDark: "#6e747c",
  berry: "#c94f6d",
  fire: "#ffb347",
  fireCore: "#ffe08a",
  wolf: "#4a4f57",
  wolfDark: "#33373d",
  skin: "#e8b48c",
  coat: "#b5533c",
  hud: "rgba(16,24,18,0.82)",
  hudEdge: "rgba(255,224,138,0.35)",
  text: "#f3ead2",
  muted: "#c9bd9d",
};
export function costText(cost) {
  return Object.entries(cost).map(([item, n]) => `${n} ${item}`).join(" + ");
}
export function canAfford(inventory, cost) {
  return Object.entries(cost).every(([item, n]) => (inventory[item] ?? 0) >= n);
}
export function payCost(inventory, cost) {
  for (const [item, n] of Object.entries(cost)) inventory[item] -= n;
}

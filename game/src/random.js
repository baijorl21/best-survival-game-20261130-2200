// A tiny seeded random generator so every run and screenshot is reproducible.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    range(min, max) { return min + next() * (max - min); },
    int(min, max) { return Math.floor(min + next() * (max - min + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
  };
}
export function seedFromQuery() {
  const params = new URLSearchParams(location.search);
  const raw = Number(params.get("seed") ?? 7);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 7;
}
export function shotFromQuery() {
  const params = new URLSearchParams(location.search);
  return params.get("shot") ?? "";
}

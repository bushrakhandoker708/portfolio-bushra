import { PLANETS, energy, escapes, flight } from "./physics.js";

/*
 * Escape Earth: 1,024 launch speeds, 0.02 km/s apart, and the search that finds the slowest one
 * that escapes. The speeds, the outcome and the paths are PhyCode's (physics.js, unchanged).
 */
export const EARTH = PLANETS.earth;
export const COUNT = 1024;
export const speedOf = (i) => (i + 1) / 50;
export const flies = (i) => escapes(EARTH, speedOf(i));

/** One launch: it keeps every speed that can still be the slowest escape. */
export const narrow = ([low, high], at) => (flies(at) ? [low, Math.min(high, at)] : [Math.max(low, at + 1), high]);
export const middle = ([low, high]) => Math.floor((low + high) / 2);
export const left = ([low, high]) => high - low + 1;

/** The launches of a search that always takes the middle speed. */
export function search() {
  const launches = []; let open = [0, COUNT - 1];
  while (open[0] < open[1]) { const at = middle(open); const before = open; open = narrow(open, at); launches.push({ at, v: speedOf(at), ok: flies(at), before, after: open }); }
  return { launches, answer: open[0] };
}

/** The path of a launch as an SVG path. Units are Earth radii, the Earth's centre is at 0 0 and up is up. */
export function trace(v, far = 7, every = 1) {
  const f = flight(EARTH, v, 45, far);
  const points = f.points.filter((_, i) => i % every === 0 || i === f.points.length - 1);
  return { ...f, d: `M${points.map(([x, y]) => `${x.toFixed(3)} ${(-y).toFixed(3)}`).join("L")}` };
}

/** The highest point of a launch at 45 degrees that falls back, in km above the ground. From energy and angular momentum. */
export function summit(v) {
  if (energy(EARTH, v) >= 0) return Infinity;
  const u2 = (v * v * EARTH.radius) / EARTH.mu; const a = 1 / (2 - u2); const e = Math.sqrt(Math.max(0, 1 - (u2 / 2) / a));
  return (a * (1 + e) - 1) * EARTH.radius;
}
export { energy };

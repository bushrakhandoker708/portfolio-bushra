import { SIZE, seeded } from "./digit";

/*
 * Reverse diffusion that needs no trained network. If the whole world held only
 * these ten drawings, the best possible denoiser could be written down: weigh
 * each drawing by how likely it is to have produced the noisy image, and take
 * the average. Running the usual DDPM update with that denoiser turns pure noise
 * into one of the ten. A network trained on 54,000 images approximates the same
 * kind of average for a world far too large to list.
 */
export const STEPS = 200;

const arc = (cx, cy, rx, ry, from, to, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const P = Math.PI;
const STROKES = [
  [arc(14, 14, 5.4, 7.6, 0, 2 * P, 28)],
  [[[10.6, 9.6], [14.8, 6.2], [14.4, 21.8]]],
  [[...arc(13.8, 10.6, 4.7, 4.4, -2.9, 0.75), [9, 21.6], [19.4, 21.4]]],
  [[...arc(13.2, 10, 4.5, 3.8, -2.6, 1.45), ...arc(13, 17.6, 5.2, 4.3, -1.35, 2.5)]],
  [[[12, 6.2], [8.8, 15.6], [19.6, 15.4]], [[16.6, 9.8], [15.6, 22]]],
  [[[19.4, 6.2], [10.4, 6.8], [9.5, 13], ...arc(13.1, 16.9, 5.6, 5, -2.35, 2.2, 18)]],
  [[[17.4, 5.8], [12.6, 9.6], ...arc(14, 17, 4.9, 4.8, -2.9, 3.6, 24)]],
  [[[8.8, 7], [19.6, 6.8], [12.8, 22]]],
  [arc(14, 10, 4, 3.7, 0, 2 * P, 22), arc(14, 17.8, 4.9, 4.1, 0, 2 * P, 22)],
  [arc(13.6, 10.8, 4.5, 4.5, 0, 2 * P, 22), [[18, 11], [16.8, 22]]],
];

function draw(lines) {
  const out = new Float64Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) {
    let near = Infinity;
    for (const pts of lines) for (let i = 1; i < pts.length; i += 1) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      near = Math.min(near, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
    }
    out[y * SIZE + x] = Math.max(0, Math.min(1, 2.05 - near));
  }
  return out;
}

let cached;
export const digits = () => (cached ??= STROKES.map(draw));

/** Cosine schedule (Nichol and Dhariwal, 2021): nothing of the image is left at the last step. */
const keepAt = (t) => Math.max(1e-5, Math.cos(((t / STEPS + 0.008) / 1.008) * (P / 2)) ** 2 / Math.cos((0.008 / 1.008) * (P / 2)) ** 2);

/** Belief in each drawing given the noisy image, and the average they imply. Values run −1 to 1. */
export function denoise(x, t, worlds) {
  const keep = keepAt(t);
  const a = Math.sqrt(keep);
  const s2 = Math.max(1e-6, 1 - keep);
  const log = worlds.map((w) => {
    let d = 0;
    for (let i = 0; i < x.length; i += 1) d += (x[i] - a * w[i]) ** 2;
    return -d / (2 * s2);
  });
  const top = Math.max(...log);
  const raw = log.map((v) => Math.exp(v - top));
  const sum = raw.reduce((p, v) => p + v, 0);
  const belief = raw.map((v) => v / sum);
  const guess = new Float64Array(x.length);
  worlds.forEach((w, k) => { if (belief[k] > 1e-9) for (let i = 0; i < x.length; i += 1) guess[i] += belief[k] * w[i]; });
  return { belief, guess };
}

/** The whole journey from noise (frame 0) to a drawing (frame 200), kept so it can be scrubbed. */
export function journey(seed) {
  const r = seeded(seed);
  const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * P * r());
  const worlds = digits().map((d) => d.map((v) => v * 2 - 1));
  let x = Float64Array.from({ length: SIZE * SIZE }, normal);
  const frames = [];
  const show = (v) => Float32Array.from(v, (p) => (p + 1) / 2);
  for (let t = STEPS; t >= 1; t -= 1) {
    const { belief, guess } = denoise(x, t, worlds);
    frames.push({ x: show(x), guess: show(guess), belief });
    const now = keepAt(t);
    const before = t > 1 ? keepAt(t - 1) : 1;
    const beta = Math.min(0.999, 1 - now / before);
    const c0 = (Math.sqrt(before) * beta) / (1 - now);
    const ct = (Math.sqrt(1 - beta) * (1 - before)) / (1 - now);
    const spread = Math.sqrt((beta * (1 - before)) / (1 - now));
    x = x.map((v, i) => c0 * guess[i] + ct * v + (t > 1 ? spread * normal() : 0));
  }
  const last = denoise(x, 0, worlds);
  frames.push({ x: show(x), guess: show(last.guess), belief: last.belief });
  return frames;
}

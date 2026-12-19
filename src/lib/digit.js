/*
 * A small image laboratory for the diffusion page. Everything here works on one
 * 28 × 28 glyph drawn by this file. It is not an MNIST image and nothing is
 * produced by a trained model: it shows how noise and the two measures behave.
 */
export const SIZE = 28;

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal values, the same ones every time. */
export function gaussians(n, seed = 5) {
  const r = seeded(seed);
  return Float64Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()));
}

/** A handwritten-looking 5, drawn as a thick anti-aliased line. Values run 0–1. */
export function glyph() {
  const points = [[19.4, 6.2], [10.4, 6.8], [9.5, 13]];
  for (let i = 0; i <= 18; i += 1) {
    const a = -2.35 + (i / 18) * 4.55;
    points.push([13.1 + Math.cos(a) * 5.6, 16.9 + Math.sin(a) * 5]);
  }
  const image = new Float64Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      let near = Infinity;
      for (let i = 1; i < points.length; i += 1) {
        const [ax, ay] = points[i - 1];
        const [bx, by] = points[i];
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
        near = Math.min(near, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
      }
      image[y * SIZE + x] = Math.max(0, Math.min(1, 2.05 - near));
    }
  }
  return image;
}

/** Share of the original signal left at step t, for an illustrative linear schedule of 200 steps. */
export function signalAt(t, steps = 200, from = 1e-4, to = 0.02) {
  let keep = 1;
  for (let i = 0; i < t; i += 1) keep *= 1 - (from + ((to - from) * i) / (steps - 1));
  return keep;
}

/** Forward process: the clean image scaled down with noise added, in the usual −1…1 range, returned as 0…1. */
export function corrupt(image, noise, t) {
  const keep = signalAt(t);
  const a = Math.sqrt(keep);
  const b = Math.sqrt(1 - keep);
  return image.map((v, i) => Math.max(0, Math.min(1, (a * (v * 2 - 1) + b * noise[i] + 1) / 2)));
}

export function mse(a, b, include = () => true) {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (!include(i)) continue;
    sum += (a[i] - b[i]) ** 2;
    n += 1;
  }
  return n ? sum / n : 0;
}

/** Mean structural similarity over every 7 × 7 window (uniform weights, data range 1). */
export function ssim(a, b, win = 7) {
  const c1 = 0.01 ** 2;
  const c2 = 0.03 ** 2;
  const n = win * win;
  let total = 0;
  let count = 0;
  for (let y = 0; y <= SIZE - win; y += 1) {
    for (let x = 0; x <= SIZE - win; x += 1) {
      let sa = 0; let sb = 0; let aa = 0; let bb = 0; let ab = 0;
      for (let j = 0; j < win; j += 1) {
        for (let i = 0; i < win; i += 1) {
          const p = a[(y + j) * SIZE + x + i];
          const q = b[(y + j) * SIZE + x + i];
          sa += p; sb += q; aa += p * p; bb += q * q; ab += p * q;
        }
      }
      const ma = sa / n;
      const mb = sb / n;
      const va = aa / n - ma * ma;
      const vb = bb / n - mb * mb;
      const cov = ab / n - ma * mb;
      total += ((2 * ma * mb + c1) * (2 * cov + c2)) / ((ma * ma + mb * mb + c1) * (va + vb + c2));
      count += 1;
    }
  }
  return total / count;
}

/*
 * Three ways to damage the glyph, each scaled to the same mean squared error.
 * Same MSE by construction; SSIM is then measured, not chosen.
 */
export const DAMAGES = [
  { id: "fade", label: "Fade the strokes", note: "Every stroke gets lighter. Shapes stay where they were." },
  { id: "speckle", label: "Speckle the background", note: "Faint noise where the page should be empty. The strokes are untouched." },
  { id: "blur", label: "Blur the edges", note: "Ink spreads into its surroundings and fine detail goes." },
];

export function damage(image, kind, target = 0.008) {
  let delta;
  if (kind === "fade") delta = image.map((v) => -v);
  if (kind === "speckle") {
    const noise = gaussians(image.length, 21);
    delta = image.map((v, i) => (v === 0 ? Math.abs(noise[i]) : 0));
  }
  if (kind === "blur") {
    delta = image.map((v, i) => {
      const x = i % SIZE;
      const y = (i / SIZE) | 0;
      let sum = 0;
      let n = 0;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
        const px = x + dx;
        const py = y + dy;
        if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) continue;
        const w = Math.exp(-(dx * dx + dy * dy) / 3);
        sum += image[py * SIZE + px] * w;
        n += w;
      }
      return sum / n - v;
    });
  }
  const power = delta.reduce((s, v) => s + v * v, 0) / delta.length;
  const k = Math.sqrt(target / power);
  return image.map((v, i) => v + delta[i] * k);
}

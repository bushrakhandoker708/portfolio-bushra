/*
 * The arithmetic of the diffusion study, kept apart from the pages that show it.
 * Nothing here is a measurement: it is the schedule the code defines, and what follows from
 * the recorded scores by plain algebra.
 */
export const STEPS = 200;
/** β rises in a straight line from 0.0001 to 0.02, as torch.linspace(1e-4, 0.02, 200) does. */
export const betas = Array.from({ length: STEPS }, (_, t) => 1e-4 + ((0.02 - 1e-4) * t) / (STEPS - 1));
/** ᾱ at step t is the product of every 1 − β up to and including t. The first step is 0. */
export const alphaBars = betas.reduce((a, b) => { a.push((a.length ? a[a.length - 1] : 1) * (1 - b)); return a; }, []);
export const signal = (t) => Math.sqrt(alphaBars[t]);
export const noise = (t) => Math.sqrt(1 - alphaBars[t]);
/** One pixel after step t. Pixels run from 0 to 1 and ε is a standard normal draw. */
export const corrupt = (x0, t, e) => signal(t) * x0 + noise(t) * e;
/** The variance added on the way back from step t. It is zero at step 0. */
export const posterior = (t) => (betas[t] * (1 - (t ? alphaBars[t - 1] : 1))) / (1 - alphaBars[t]);
export const snr = (t) => 10 * Math.log10(alphaBars[t] / (1 - alphaBars[t]));

/** Error when strokes count for the share w, from 0 to 1, and background for the rest. */
export const weighted = (score, w) => w * score.fg + (1 - w) * score.bg;
/** The share at which both models score the same, or null if one is better all the way. */
export function crossover(cnn, transformer) {
  const strokes = transformer.fg - cnn.fg; const ground = transformer.bg - cnn.bg; const w = -ground / (strokes - ground);
  return w > 0 && w < 1 ? w : null;
}
/** The share of pixels that are strokes, which the overall error and its two parts imply. */
export const strokePixels = (score) => (score.mse - score.bg) / (score.fg - score.bg);

/** Normalised Shannon entropy: 1 when all tokens get the same weight, 0 when one gets everything. */
export function entropy(p) { const all = p.reduce((a, v) => a + v, 0); return -p.reduce((a, v) => a + (v > 0 ? (v / all) * Math.log(v / all) : 0), 0) / Math.log(p.length); }

/** A repeatable source of standard normal numbers. */
export function normals(seed) {
  let a = seed >>> 0 || 1; const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
}

const conv = (from, to, k) => from * to * k * k + to; const block = (from, to) => conv(from, to, 3) + 2 * to + conv(to, to, 3) + 2 * to; const linear = (a, b) => a * b + b; const attend = (d) => 4 * linear(d, d);
/** Every stage of the network with its trainable parameters, counted from the layer sizes. */
export const layers = [
  { id: "time", name: "Time embedding", in: "step t", out: "64", line: "time", params: 2 * linear(64, 64), does: "Writes the step number as 64 sine and cosine values, then passes them through two linear layers.", why: "One network serves all 200 steps, so it has to know how much noise to expect.", code: "emb = torch.cat([angles.sin(), angles.cos()], dim=1)\nself.proj = nn.Sequential(nn.Linear(width, width), nn.SiLU(), nn.Linear(width, width))" },
  { id: "enc1", name: "Encoder 1", in: "1 × 28 × 28", out: "32 × 28 × 28", line: "enc1", params: block(1, 32), does: "Two 3 × 3 convolutions, each with group normalisation and SiLU.", why: "Finds edges and strokes at full size. A copy goes straight to the decoder.", code: "self.enc1 = ConvBlock(1, 32)" },
  { id: "down1", name: "Down 1", in: "32 × 28 × 28", out: "48 × 14 × 14", line: "down1", params: conv(32, 48, 3), does: "A 3 × 3 convolution that moves two pixels at a time.", why: "Halves the grid, so each later layer sees more of the digit.", code: "self.down1 = nn.Conv2d(32, 48, 3, stride=2, padding=1)" },
  { id: "enc2", name: "Encoder 2", in: "48 × 14 × 14", out: "48 × 14 × 14", line: "enc2", params: block(48, 48), does: "The same pair of convolutions, with 48 channels.", why: "Reads parts of strokes. This also sends a copy across.", code: "self.enc2 = ConvBlock(48, 48)" },
  { id: "down2", name: "Down 2", in: "48 × 14 × 14", out: "64 × 7 × 7", line: "down2", params: conv(48, 64, 3), does: "Halves the grid again.", why: "Leaves 49 places, which is few enough to compare every one with every other.", code: "self.down2 = nn.Conv2d(48, 64, 3, stride=2, padding=1)" },
  { id: "middle", name: "Middle", in: "64 × 7 × 7", out: "64 × 7 × 7", line: "middle", params: block(64, 64), does: "Two convolutions, then the time embedding is added to every place.", why: "The smallest picture of the digit, now aware of the noise level.", code: "self.middle = ConvBlock(64, 64)\nz = self.middle(self.down2(skip2)) + temb" },
  { id: "refiner", name: "Transformer refiner", in: "49 tokens × 64", out: "49 tokens × 64", line: "refiner", added: true, params: 49 * 64 + (attend(64) + linear(64, 128) + linear(128, 64) + 2 * 128) + attend(64) + 128, does: "Learned positions, one Transformer encoder layer with four heads, then one more attention layer with four heads.", why: "Lets any part of the digit look at any other part. The plain CNN passes straight through here.", code: "tokens = x.flatten(2).transpose(1, 2) + self.position\ntokens = self.encoder(tokens)\nrefined, weights = self.attention(tokens, tokens, tokens, ...)\ntokens = self.norm(tokens + refined)" },
  { id: "up1", name: "Decoder 1", in: "(64 + 48) × 14 × 14", out: "48 × 14 × 14", line: "up1", params: block(64 + 48, 48), does: "Doubles the grid, joins the copy from encoder 2, then two convolutions.", why: "Puts position back, using detail the small grid lost.", code: "self.up1 = ConvBlock(64 + 48, 48)" },
  { id: "up2", name: "Decoder 2", in: "(48 + 32) × 28 × 28", out: "32 × 28 × 28", line: "up2", params: block(48 + 32, 32), does: "Back to full size, joined with the copy from encoder 1.", why: "The last chance to place a stroke edge exactly.", code: "self.up2 = ConvBlock(48 + 32, 32)" },
  { id: "out", name: "Output", in: "32 × 28 × 28", out: "1 × 28 × 28", line: "out", params: conv(32, 1, 1), does: "A 1 × 1 convolution with no activation.", why: "The network predicts the noise. Noise can be negative, so nothing limits the range.", code: "self.out = nn.Conv2d(32, 1, kernel_size=1)" },
];
export const total = (attention) => layers.reduce((a, l) => a + (l.added && !attention ? 0 : l.params), 0);

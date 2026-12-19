import results from "./diffusion/results.json" with { type: "json" };
import { crossover, strokePixels, total } from "./diffusion/math.js";

/*
 * CSC345 Lab 2: two diffusion denoisers trained on MNIST.
 * Every score comes from results/denoising.csv in the public repository, read by
 * scripts/diffusion-evidence.mjs. Each claim, with its source file and limits, is in
 * src/data/diffusion/manifest.json. Do not type a score here.
 */
const score = (t, model) => { const r = results.denoising.find((x) => x.timestep === t && x.model === model); return { mse: r.mse, ssim: r.ssim, fg: r.foreground_mse, bg: r.background_mse }; };
const STEP = [[25, "Light noise"], [100, "Moderate noise"], [175, "Heavy noise"]];
const steps = STEP.map(([t, label]) => {
  const [noisy, cnn, attention] = ["noisy", "cnn", "transformer"].map((m) => score(t, m)); const both = (k) => ({ cnn: cnn[k], attention: attention[k] });
  return { t, noise: label, scores: { noisy, cnn, attention }, mse: both("mse"), ssim: both("ssim"), strokes: both("fg"), background: both("bg"), crossover: crossover(cnn, attention), strokePixels: strokePixels(cnn) };
});
const REPO = "https://github.com/bushrakhandoker708/mnist-diffusion-transformer";
export const diffusion = {
  title: "Does attention preserve handwriting?",
  summary:
    "I compared two neural networks reconstructing the same handwritten digits. Adding a Transformer improved the overall reconstruction at every tested noise level, but the handwritten strokes themselves sometimes became less accurate.",
  source: "My CSC345 coursework notebook, December 2026.",
  repository: REPO, revision: results.revision,
  file: (path) => `${REPO}/blob/${results.revision}/${path}`,
  line: (name) => `${REPO}/blob/${results.revision}/denoising.ipynb?plain=1#L${results.lines[name]}`,
  data: { train: 54000, validation: 6000, test: 10000, steps: 200, epochs: 50 },
  models: {
    cnn: { label: "CNN", params: total(false) },
    attention: { label: "CNN + Transformer", params: total(true) },
  },
  steps, entropy: results.entropy.map((r) => ({ t: r.timestep, head: r.head, mean: r.mean_normalised_entropy, sd: r.std })), reverse: results.reverse,
};

/**
 * How far attention is ahead of the CNN, as a share of the CNN's score.
 * Positive always means attention did better, whichever direction the metric runs.
 */
export const lead = (step, metric) => {
  const { cnn, attention } = step[metric];
  return metric === "ssim" ? (attention - cnn) / cnn : (cnn - attention) / cnn;
};

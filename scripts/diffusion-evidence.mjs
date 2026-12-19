/*
 * Turns the public diffusion repository into the data the site uses.
 *
 *   node scripts/diffusion-evidence.mjs <mnist-diffusion-transformer clone>
 *
 * Every measured value is read from a file in the clone, never typed here. Each claim keeps its
 * source file, the revision it was read at, the images it was measured on and what it does not show.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const OUT = new URL("../src/data/diffusion/", import.meta.url);

export function build(clone) {
  const git = (...args) => execFileSync("git", ["-C", clone, ...args], { encoding: "utf8" }).trim();
  const text = (path) => readFileSync(resolve(clone, path), "utf8"); const revision = git("rev-parse", "HEAD");
  const csv = (path) => { const [head, ...rows] = text(path).trim().split(/\r?\n/).map((l) => l.split(",")); return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] === "" ? null : Number.isNaN(Number(r[i])) ? r[i] : Number(r[i])]))); };
  const [denoising, entropy, reverse] = ["denoising", "entropy", "reverse"].map((f) => csv(`results/${f}.csv`)); const claims = [];
  const add = (id, claim, value, unit, dataset, subset, source, limitations) => { if (value === null || value === undefined || Number.isNaN(value)) throw new Error(`${id}: no value in ${source}`); claims.push({ id, claim, value, unit, dataset, subset, source, revision, limitations }); };
  const TEST = "All 10,000 MNIST test images"; const ONE = "One training run for each model. No estimate of how much another seed would change it."; const WHO = { noisy: "Noisy image", cnn: "CNN", transformer: "CNN + Transformer" };
  const MEASURE = { mse: ["mean squared error", "squared pixel value, 0 to 1", "Every pixel counts the same, and about four in five are background."], ssim: ["structural similarity", "SSIM, 1 is identical", "A measure of local structure, not of whether a person can read the digit."], foreground_mse: ["mean squared error on strokes", "squared pixel value, 0 to 1", "A stroke is any clean pixel above zero, faint edges included."], background_mse: ["mean squared error on background", "squared pixel value, 0 to 1", "Background is every clean pixel equal to zero."] };
  for (const r of denoising) for (const [m, [name, unit, limit]] of Object.entries(MEASURE)) if (r[m] !== null && r[m] !== undefined) add(`t${r.timestep}-${r.model}-${m.replace("_mse", "")}`, `${WHO[r.model]}, ${name} at step ${r.timestep}`, r[m], unit, "MNIST", TEST, "results/denoising.csv", `${limit} ${ONE}`);
  for (const r of entropy) { const v = Object.values(r); add(`entropy-t${v[0]}-h${v[1]}`, `Head ${v[1]}, normalised attention entropy at step ${v[0]}`, v[2], "0 one token, 1 all tokens alike", "MNIST", "256 test images", "results/entropy.csv", "Says how spread out the weights are, not which features matter."); add(`entropy-sd-t${v[0]}-h${v[1]}`, `Head ${v[1]}, standard deviation of that entropy between images at step ${v[0]}`, v[3], "entropy", "MNIST", "256 test images", "results/entropy.csv", "Spread between images, not a confidence interval."); }
  const sub = "128 test images, chosen with seed 2026"; const apart = "A different set of images and noise from the 10,000-image evaluation. Do not mix the two.";
  const key = (r) => `${r.model}`.toLowerCase();
  for (const r of reverse) for (const m of Object.keys(r).filter((k) => /mse|ssim/.test(k))) add(`reverse-t${r.timestep}-${key(r)}-${m}`, `${WHO[key(r)]}, ${m.replaceAll("_", " ")} from step ${r.timestep}`, r[m], /ssim/.test(m) ? "SSIM" : "squared pixel value", "MNIST", sub, "results/reverse.csv", apart);
  const tech = text("docs/TECHNICAL.md"); const notebook = text("denoising.ipynb"); const grab = (id, claim, unit, source, body, pattern, limitations, subset = "Protocol") => { const m = body.match(pattern); if (!m) throw new Error(`${id}: ${pattern} not in ${source}`); add(id, claim, Number(m[1].replace(/,/g, "")), unit, "MNIST", subset, source, limitations); };
  const T = "docs/TECHNICAL.md"; const N = "denoising.ipynb";
  grab("train", "Training images", "images", T, tech, /\| ([\d,]+) \/ [\d,]+ \/ [\d,]+ \|/, "Taken from the 60,000 official training images."); grab("validation", "Validation images", "images", T, tech, /\| [\d,]+ \/ ([\d,]+) \/ [\d,]+ \|/, "Used only to choose the checkpoint."); grab("test", "Test images", "images", T, tech, /\| [\d,]+ \/ [\d,]+ \/ ([\d,]+) \|/, "The official MNIST test set.");
  grab("params-cnn", "Trainable parameters, CNN", "parameters", T, tech, /CNN has ([\d,]+) trainable/, "Size only. It says nothing about speed.", "Model"); grab("params-transformer", "Trainable parameters, CNN + Transformer", "parameters", T, tech, /extended network has ([\d,]+)/, "The two models differ in size as well as in attention.", "Model");
  grab("best-cnn", "Epoch kept for the CNN", "of 50 epochs", T, tech, /best validation epochs were (\d+) and \d+/, "The lowest validation noise error.", "6,000 validation images"); grab("best-transformer", "Epoch kept for the CNN + Transformer", "of 50 epochs", T, tech, /best validation epochs were \d+ and (\d+)/, "The lowest validation noise error.", "6,000 validation images");
  grab("learning-rate", "Learning rate, AdamW", "", T, tech, /learning rate ([\d.]+)/, "The same for both models."); grab("batch", "Batch size", "images", N, notebook, /BATCH_SIZE = (\d+)/, "The same for both models."); grab("epochs", "Training epochs for each model", "epochs", N, notebook, /FINAL_EPOCHS = (\d+)/, "The same for both models."); grab("clip", "Largest gradient norm", "", T, tech, /gradient norm capped at (\d+)/, "The same for both models."); grab("steps", "Diffusion steps", "steps, numbered from 0", N, notebook, /TIMESTEPS = (\d+)/, "The last step is very noisy but not pure noise.");
  /* What the notebook printed when it was run. */
  const cells = JSON.parse(notebook).cells; const printed = cells.flatMap((c) => c.outputs ?? []).map((o) => [o.text ?? o.data?.["text/plain"] ?? ""].flat().join("")).join("\n"); const prose = cells.filter((c) => c.cell_type === "markdown").map((c) => [c.source].flat().join("")).join("\n");
  grab("loss-cnn", "Best validation loss, CNN", "noise MSE", N, printed, /baseline: Best model loaded from epoch 50 \(validation loss: ([\d.]+)\)/, "Error in the predicted noise. It is not the error of the cleaned image.", "6,000 validation images");
  grab("loss-transformer", "Best validation loss, CNN + Transformer", "noise MSE", N, printed, /transformer: Best model loaded from epoch 49 \(validation loss: ([\d.]+)\)/, "Error in the predicted noise. It is not the error of the cleaned image.", "6,000 validation images");
  const first = prose.match(/\| Initial validation loss \| ([\d.]+) \| ([\d.]+) \|/); ["cnn", "transformer"].forEach((k, i) => add(`first-loss-${k}`, `Validation loss after the first epoch, ${WHO[k]}`, Number(first[i + 1]), "noise MSE", "MNIST", "6,000 validation images", N, "Written in the notebook's discussion. The full history was not saved as a file."));
  grab("signal-left", "Squared signal left at step 199", "ᾱ", N, printed, /Remaining signal fraction at final timestep: ([\d.]+)/, "The last step is very noisy but not pure noise.", "Schedule"); grab("black-pixels", "Training pixels that are exactly black", "%", N, printed, /Exactly zero pixels: ([\d.]+)/, "Training images. The scores are measured on the test images.", "60,000 training images");
  const line = (pattern) => { const i = notebook.split("\n").findIndex((l) => pattern.test(l)); if (i < 0) throw new Error(`no ${pattern}`); return i + 1; };
  const lines = { schedule: line(/TIMESTEPS = 200/), forward: line(/def add_diffusion_noise/), time: line(/class TimeEmbedding/), block: line(/class ConvBlock/), refiner: line(/class TransformerRefiner/), denoiser: line(/class Denoiser/), train: line(/def train_model/), estimate: line(/def estimate_clean_image/), regions: line(/def region_mse_evaluation/), weight: line(/def plot_weight_sensitivity/), attention: line(/def visualise_attention/), entropy: line(/def attention_entropy_analysis/), reverse: line(/def reverse_from_timestep/), enc1: line(/self\.enc1 =/), down1: line(/self\.down1 =/), enc2: line(/self\.enc2 =/), down2: line(/self\.down2 =/), middle: line(/self\.middle =/), up1: line(/self\.up1 =/), up2: line(/self\.up2 =/), out: line(/self\.out =/) };
  return { manifest: { about: "Generated by scripts/diffusion-evidence.mjs. Do not edit by hand.", repository: "https://github.com/bushrakhandoker708/mnist-diffusion-transformer", revision, claims }, results: { about: "Generated by scripts/diffusion-evidence.mjs from the three CSV files.", revision, denoising, entropy, reverse, lines } };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { manifest, results } = build(process.argv[2]);
  writeFileSync(new URL("manifest.json", OUT), `${JSON.stringify(manifest, null, 1)}\n`); writeFileSync(new URL("results.json", OUT), `${JSON.stringify(results).replace(/\},\{/g, "},\n{")}\n`);
  console.log(`${manifest.claims.length} claims at ${manifest.revision.slice(0, 7)}`);
}

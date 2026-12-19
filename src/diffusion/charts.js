import { diffusion as d, lead } from "../data/diffusion.js";
import { alphaBars, noise, signal, weighted } from "../data/diffusion/math.js";

/* Charts as strings, so the page can be built with them and the browser can redraw them. */
const step = (t) => d.steps.find((s) => s.t === Number(t)); const minus = (v) => String(v).replace("-", "−");
const signed = (v, n) => `${v > 0 ? "+" : ""}${minus(v.toFixed(n))}`;
/** Change when the Transformer is added, as a share of the CNN's error. Above zero is worse. */
export const ratio = (s, k) => `${signed(-lead(s, k) * 100, 2)}%`;
const NOISE = { 25: "Light noise", 100: "Moderate noise", 175: "Heavy noise" };

const bar = (model, v, max, text) => `<div class="b" data-model="${model}"><i style="--w:${((v / max) * 100).toFixed(2)}%"></i><b>${text}</b></div>`;
const swing = (v, max, text, good) => `<div class="b swing" data-good="${good}"><i style="--w:${((Math.abs(v) / max) * 50).toFixed(2)}%" data-side="${v > 0 ? "right" : "left"}"></i><b>${v > 0 ? "▲" : "▼"} ${text}</b></div>`;
const group = (t, inside) => `<div class="group"><p>${NOISE[t]} <small>step ${t}</small></p><div>${inside}</div></div>`;
const ends = (a, b) => `<div class="group axis"><p></p><div><span>${a}</span><span>${b}</span></div></div>`;
const each = (make) => `<div class="bars-of">${d.steps.map((s) => group(s.t, make(s))).join("")}`;

export function measure(id) {
  if (id === "mse" || id === "all") return `${each((s) => [["noisy", s.scores.noisy.mse], ["cnn", s.mse.cnn], ["transformer", s.mse.attention]].map(([m, v]) => bar(m, v, 0.26, v.toFixed(6))).join(""))}${ends("0", "0.26")}</div>`;
  if (id === "ssim") return `${each((s) => [["noisy", s.scores.noisy.ssim], ["cnn", s.ssim.cnn], ["transformer", s.ssim.attention]].map(([m, v]) => bar(m, v, 1, v.toFixed(6))).join(""))}${ends("0", "1")}</div>`;
  if (id === "difference") return `${each((s) => swing(s.mse.attention - s.mse.cnn, 0.001, `${signed(s.mse.attention - s.mse.cnn, 6)} error`, true))}${ends("−0.001", "+0.001")}</div>${each((s) => swing(s.ssim.attention - s.ssim.cnn, 0.08, `${signed(s.ssim.attention - s.ssim.cnn, 6)} similarity`, true))}${ends("−0.08", "+0.08")}</div>`;
  if (id === "relative") return `${each((s) => swing(-lead(s, "mse"), 0.15, `${ratio(s, "mse")} error`, true) + swing(lead(s, "ssim"), 0.15, `${signed(lead(s, "ssim") * 100, 2)}% similarity`, true))}${ends("−15%", "+15%")}</div>`;
  if (id === "compare") return `${each((s) => [["mse", "entire image"], ["strokes", "strokes"], ["background", "background"]].map(([k, n]) => swing(-lead(s, k), 0.15, `${ratio(s, k)} ${n}`, lead(s, k) > 0)).join(""))}${ends("−15%, less error", "+15%, more error")}</div>`;
  const max = id === "strokes" ? 0.18 : 0.02;
  return `${each((s) => [["cnn", s[id].cnn], ["transformer", s[id].attention]].map(([m, v]) => bar(m, v, max, v.toFixed(6))).join(""))}${ends("0", max)}</div>`;
}
export const measureSays = {
  mse: "Error (MSE): lower is better. Both networks remove most of the noise, and they end very close together.",
  ssim: "Similarity (SSIM): higher is better, and 1 is identical. The gap is widest at moderate noise.",
  difference: "CNN + Transformer minus CNN. Less error and more similarity at every step, by small amounts.",
  relative: `Measured against the CNN’s own score, the error falls by ${d.steps.map((s) => `${(lead(s, "mse") * 100).toFixed(2)}%`).join(", ").replace(/, ([^,]*)$/, " and $1")}.`,
};
export const averageSays = (id) => ({
  all: "Over the entire image, the CNN + Transformer is ahead at every noise level.",
  strokes: `On the handwriting alone it is ahead only at moderate noise. Under heavy noise its error is ${(Math.abs(lead(step(175), "strokes")) * 100).toFixed(2)}% higher.`,
  background: "The empty background is where it gains most: 7 to 14% less error. This scale is nine times smaller than the one for the strokes.",
  compare: "The background improves three times out of three. The strokes improve once. The entire image follows the background every time.",
})[id];

const X = (w) => 60 + w * 620;
/** Who is ahead as strokes count for more, for one noise level, with the other two behind it. */
export function curves(t, w, found = false) {
  const gap = (s, v) => weighted(s.scores.attention, v) / weighted(s.scores.cnn, v) - 1; const Y = (v) => 150 - (v / 0.15) * 120; const s = step(t);
  const path = (q) => Array.from({ length: 101 }, (_, i) => `${X(i / 100).toFixed(1)},${Y(gap(q, i / 100)).toFixed(1)}`).join(" ");
  const now = gap(s, w); const ahead = Math.abs(now) < 5e-4 ? "even" : now < 0 ? "transformer" : "cnn"; const x = X(w); const y = Y(now);
  return `<svg class="curves" viewBox="0 0 720 300" role="img" aria-label="Difference in weighted error between the networks as the strokes count for more. Below the middle line the CNN plus Transformer is ahead, above it the CNN.">
  <rect x="60" y="30" width="620" height="120" class="up"/><rect x="60" y="150" width="620" height="120" class="down"/><text x="70" y="54">CNN ahead</text><text x="670" y="258" text-anchor="end">CNN + Transformer ahead</text>
  <path d="M60 150H680" class="zero"/>${[-10, 10].map((v) => `<text x="52" y="${Y(v / 100) + 5}" text-anchor="end" class="tick">${signed(v, 0)}%</text>`).join("")}<text x="52" y="155" text-anchor="end" class="tick">Level</text>
  ${d.steps.filter((q) => q !== s).map((q) => `<polyline points="${path(q)}" class="other"/>`).join("")}<polyline points="${path(s)}" class="line"/>
  <path d="M${X(s.strokePixels).toFixed(1)} 30V270" class="natural"/><text x="${(X(s.strokePixels) + 8).toFixed(1)}" y="290" class="tick">ordinary average, ${(s.strokePixels * 100).toFixed(1)}%</text>
  ${found && s.crossover ? `<path d="M${X(s.crossover).toFixed(1)} 78V150" class="meet"/><text x="${(X(s.crossover) + 8).toFixed(1)}" y="90">they meet at ${(s.crossover * 100).toFixed(1)}%</text>` : ""}
  ${ahead === "cnn" ? `<rect x="${(x - 11).toFixed(1)}" y="${(y - 11).toFixed(1)}" width="22" height="22" rx="3" class="dot" data-model="cnn"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" class="dot" data-model="${ahead}"/>`}</svg>`;
}
/** The words that go with the slider. */
export function winner(t, w) {
  const s = step(t); const [a, b] = [weighted(s.scores.cnn, w), weighted(s.scores.attention, w)]; const gap = b / a - 1; const even = Math.abs(gap) < 5e-4;
  return { model: even ? "even" : gap < 0 ? "transformer" : "cnn", text: even ? "The two networks are level." : `The ${gap < 0 ? "CNN + Transformer" : "CNN"} is ahead by ${(Math.abs(gap) * 100).toFixed(1)}%.`, cnn: a, transformer: b };
}

/** Signal and noise through the 200 steps, with the chosen step marked. */
export function schedule(t) {
  const x = (i) => 40 + (i / 199) * 540; const y = (v) => 190 - v * 160; const path = (f) => alphaBars.map((_, i) => `${x(i).toFixed(1)},${y(f(i)).toFixed(1)}`).join(" "); const i = Math.max(0, t);
  return `<svg class="schedule" viewBox="0 0 600 230" role="img" aria-label="The share of the digit falls from 1 to ${signal(199).toFixed(2)} over 200 steps, while the share of noise rises to ${noise(199).toFixed(2)}.">
  <path d="M40 190H580M40 30V190" class="zero"/><text x="34" y="35" text-anchor="end" class="tick">1</text><text x="34" y="195" text-anchor="end" class="tick">0</text><text x="40" y="215" class="tick">step 0</text><text x="580" y="215" text-anchor="end" class="tick">199</text>
  <polyline points="${path(signal)}" class="signal"/><polyline points="${path(noise)}" class="noise"/><text x="580" y="${(y(signal(199)) - 12).toFixed(1)}" text-anchor="end">digit</text><text x="580" y="${(y(noise(199)) - 12).toFixed(1)}" text-anchor="end">noise</text>
  ${t < 0 ? "" : `<path d="M${x(i).toFixed(1)} 30V190" class="natural"/><circle cx="${x(i).toFixed(1)}" cy="${y(signal(i)).toFixed(1)}" r="6" class="p1"/><rect x="${(x(i) - 5.5).toFixed(1)}" y="${(y(noise(i)) - 5.5).toFixed(1)}" width="11" height="11" class="p2"/>`}</svg>`;
}

export function reverseChart(key, model) {
  const rows = d.reverse.filter((r) => r.model === model); const max = key === "mse" ? 0.12 : 1; const of = (t, m) => rows.find((r) => r.timestep === t && r.method === m)[key];
  return `<div class="bars-of">${[25, 100, 175, 199].map((t) => `<div class="group"><p>From step ${t}</p><div>${bar("single", of(t, "Single-step"), max, of(t, "Single-step").toFixed(6))}${bar("many", of(t, "Iterative DDPM"), max, of(t, "Iterative DDPM").toFixed(6))}</div></div>`).join("")}${ends("0", max)}</div>`;
}
export const reverseSays = (key, model) => (key === "mse" ? "Going back slowly nearly doubles the error, at every starting step." : model === "CNN" ? "For the CNN, going back slowly gives more similarity at steps 100 and 175, and slightly less at 25 and 199." : "For the CNN + Transformer, one jump keeps more similarity at every starting step.");

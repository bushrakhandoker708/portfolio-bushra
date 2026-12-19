import { page } from "../diffusion/page.js";
import { diffusion as d, lead } from "../data/diffusion";
import manifest from "../data/diffusion/manifest.json";
import results from "../data/diffusion/results.json";
import read from "../data/diffusion/read.json";
import { alphaBars, betas, corrupt, crossover, entropy, layers, noise, posterior, signal, strokePixels, total, weighted } from "../data/diffusion/math.js";
import { WAY, around } from "../data/way.js";
import { pages } from "../data/pages";

const html = page(); const text = html.replace(/<(script|style)[^]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const at = (t) => d.steps.find((s) => s.t === t);

describe("recorded scores", () => {
  it("are those in results/denoising.csv of the named revision", () => {
    expect(results.revision).toBe("b119393c16387d0bc561b4a9a2d4ef566850634d");
    expect(d.steps.map((s) => [s.t, s.mse.cnn, s.mse.attention, s.ssim.cnn, s.ssim.attention, s.strokes.cnn, s.strokes.attention, s.background.cnn, s.background.attention])).toEqual([
      [25, 0.001984, 0.001968, 0.955823, 0.96828, 0.009474, 0.009503, 0.000196, 0.000169],
      [100, 0.015955, 0.015602, 0.723811, 0.785098, 0.064058, 0.06352, 0.004469, 0.00416],
      [175, 0.045521, 0.044776, 0.384056, 0.43001, 0.16235, 0.167208, 0.017624, 0.015541],
    ]);
  });
  it("say attention wins on average, and say where the strokes got worse", () => {
    for (const s of d.steps) { expect(lead(s, "mse")).toBeGreaterThan(0); expect(lead(s, "ssim")).toBeGreaterThan(0); expect(lead(s, "background")).toBeGreaterThan(0); }
    expect(d.steps.map((s) => +(lead(s, "mse") * 100).toFixed(2))).toEqual([0.81, 2.21, 1.64]);
    expect(d.steps.map((s) => +(-lead(s, "strokes") * 100).toFixed(2))).toEqual([0.31, -0.84, 2.99]);
    expect(d.steps.map((s) => +(-lead(s, "background") * 100).toFixed(2))).toEqual([-13.78, -6.91, -11.82]);
  });
});

describe("foreground weight", () => {
  it("gives back the recorded parts at the two ends and the total at the natural share", () => {
    for (const s of d.steps) for (const m of ["cnn", "attention"]) {
      const score = s.scores[m];
      expect(weighted(score, 0)).toBe(score.bg); expect(weighted(score, 1)).toBe(score.fg);
      expect(weighted(score, strokePixels(s.scores.cnn))).toBeCloseTo(score.mse, 5);
      expect(strokePixels(score)).toBeGreaterThan(0.19); expect(strokePixels(score)).toBeLessThan(0.196);
    }
  });
  it("finds the crossings, and finds none at step 100", () => {
    expect(at(25).crossover).toBeCloseTo(0.482, 3); expect(at(100).crossover).toBeNull(); expect(at(175).crossover).toBeCloseTo(0.3, 3);
    for (const t of [25, 175]) { const { cnn, attention } = at(t).scores; const w = crossover(cnn, attention); expect(weighted(cnn, w)).toBeCloseTo(weighted(attention, w), 12); expect(weighted(attention, w - 0.05)).toBeLessThan(weighted(cnn, w - 0.05)); expect(weighted(attention, w + 0.05)).toBeGreaterThan(weighted(cnn, w + 0.05)); }
  });
});

describe("noise schedule", () => {
  it("counts 200 steps from 0 and matches the code", () => {
    expect(betas).toHaveLength(200); expect(betas[0]).toBeCloseTo(1e-4, 12); expect(betas[199]).toBeCloseTo(0.02, 12);
    expect(alphaBars[0]).toBeCloseTo(1 - 1e-4, 12); expect(alphaBars[100]).toBeCloseTo(0.5964, 4); expect(alphaBars[199]).toBeCloseTo(0.1322, 4);
    for (let t = 1; t < 200; t++) expect(alphaBars[t]).toBeLessThan(alphaBars[t - 1]);
  });
  it("keeps the variance at one, works on pixels from 0 to 1, and adds no noise at the last step back", () => {
    for (const t of [0, 25, 199]) expect(signal(t) ** 2 + noise(t) ** 2).toBeCloseTo(1, 12);
    expect(corrupt(0, 50, 0)).toBe(0); expect(corrupt(1, 50, 0)).toBe(signal(50)); expect(posterior(0)).toBe(0); expect(posterior(199)).toBeGreaterThan(0);
  });
});

describe("networks", () => {
  it("have the parameter counts that the notebook prints", () => {
    expect(total(false)).toBe(277361); expect(total(true)).toBe(330737); expect(layers.filter((l) => l.added).map((l) => l.params)).toEqual([53376]);
  });
  it("compare 49 places instead of 784", () => { expect(784 ** 2 / 49 ** 2).toBe(256); expect(text).not.toMatch(/256[^.]{0,20}(faster|speed-?up)/i); });
});

describe("attention maps", () => {
  it("are four heads of 7 by 7 for the centre query", () => {
    expect(read.query).toBe(24);
    for (const digit of read.attention) { const heads = digit.heads ?? digit; expect(heads).toHaveLength(4); for (const h of heads) { const p = h.flat(); expect(p).toHaveLength(49); expect(entropy(p)).toBeGreaterThan(0); expect(entropy(p)).toBeLessThanOrEqual(1); } }
    expect(entropy(Array(49).fill(1))).toBeCloseTo(1, 12); expect(entropy([1, ...Array(48).fill(0)])).toBeCloseTo(0, 12);
  });
});

describe("the page", () => {
  it("takes every marked number from the manifest", () => {
    const known = new Map(manifest.claims.map((c) => [c.id, c])); const used = [...html.matchAll(/<data value="([^"]*)" data-claim="([^"]*)">/g)];
    expect(used.length).toBeGreaterThan(30);
    for (const [, value, id] of used) { expect(known.has(id), id).toBe(true); expect(+value, id).toBe(known.get(id).value); }
    for (const c of manifest.claims) for (const key of ["claim", "dataset", "source", "revision", "limitations"]) expect(c[key], `${c.id} ${key}`).toBeTruthy();
  });
  it("names the three kinds of evidence and the limits", () => {
    for (const part of ["Recorded", "Worked out", "Drawing", "One training run", "AI assistance"]) expect(text.toLowerCase()).toContain(part.toLowerCase());
    expect(text).not.toMatch(/live inference|state[- ]of[- ]the[- ]art|running in your browser/i);
  });
  it("links only to the exact revision and to chapters that exist", () => {
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    expect(ids.size).toBe([...html.matchAll(/ id="([^"]+)"/g)].length);
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) { if (href.startsWith("#")) expect(ids.has(href.slice(1)), href).toBe(true); if (href.includes("/blob/")) expect(href).toContain(results.revision); expect(href).not.toMatch(/localhost|prototypes/); }
  });
  it("has none of the old scores anywhere", () => { for (const old of ["0.015864", "0.015673", "0.767161", "0.758578", "0.414015", "0.406010"]) expect(html).not.toContain(old); });
});

describe("the way through the site", () => {
  it("gives every page a next step that exists", () => {
    for (const path of Object.keys(pages)) { if (path === "/") continue; const next = around(path); expect(next).toHaveLength(2); for (const s of next) { expect(pages, `${path} → ${s.to}`).toHaveProperty(s.to); expect(s.to).not.toBe(path); expect(s.title).toBeTruthy(); } }
    let at = WAY[0][0]; const seen = new Set(); while (!seen.has(at)) { seen.add(at); at = around(at)[1].to; } expect(seen.size).toBe(WAY.length);
  });
});

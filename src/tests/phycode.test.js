import { readFileSync } from "node:fs";
import { diagnose, validModel } from "../phycode/classifier.js";
import { CHALLENGES, FINDING, FROZEN, MODELS, SAID, TRAINING, V4 } from "../phycode/facts.js";
import { hunt, map, routes, saved } from "../phycode/figures.js";
import { COUNT, energy, EARTH, flies, narrow, speedOf, summit, trace } from "../phycode/orbit.js";
import { CHAPTERS, page } from "../phycode/page.js";
import { BENCH } from "../phycode/recorded.js";
import { place } from "../phycode/ground.js";

const model = JSON.parse(readFileSync("public/phycode/phi-diagnose-v3.json", "utf8"));
const html = page(); const doc = new DOMParser().parseFromString(html, "text/html"); const text = doc.body.textContent.replace(/\s+/g, " ");

describe("PhyCode: escaping the Earth", () => {
  it("finds the slowest of 1,024 speeds in ten launches", () => { expect(COUNT).toBe(1024); expect(hunt.launches).toHaveLength(10); expect(speedOf(hunt.answer)).toBe(11.2); expect(flies(hunt.answer)).toBe(true); expect(flies(hunt.answer - 1)).toBe(false); });
  it("needs no more than ten launches whatever the answer, and the fastest speed escapes", () => { expect(Math.ceil(Math.log2(COUNT))).toBe(10); expect(flies(COUNT - 1)).toBe(true); });
  it("never rules out the answer, wherever a visitor launches", () => { for (const at of [0, 300, 558, 559, 560, 1023]) { const [low, high] = narrow([0, COUNT - 1], at); expect(low <= hunt.answer && hunt.answer <= high, at).toBe(true); } });
  it("gives the escape speed and the heights that PhyCode worked out by hand", () => { expect(Math.sqrt((2 * EARTH.mu) / EARTH.radius)).toBeCloseTo(11.19, 2); expect(Math.abs(summit(8) - 4764)).toBeLessThan(5); expect(Math.abs(summit(11) - 183500)).toBeLessThan(200); expect(energy(EARTH, 8)).toBeLessThan(0); });
  it("draws a path that agrees with its energy", () => { const f = trace(8); expect(f.outcome).toBe("falls"); const top = (Math.max(...f.points.map(([x, y]) => Math.hypot(x, y))) - 1) * EARTH.radius; expect(Math.abs(top - summit(8))).toBeLessThan(10); expect(trace(11.2).outcome).toBe("escapes"); });
});
describe("PhyCode: the rover", () => {
  it("gets both recorded routes from the original searches", () => { expect([routes.bfs.moves, routes.bfs.energy]).toEqual([36, 126]); expect([routes.dijkstra.moves, routes.dijkstra.energy]).toEqual([38, 93]); expect(saved.toFixed(1)).toBe("26.2"); });
  it("only drives on open ground, one cell at a time", () => { for (const r of Object.values(routes)) r.path.forEach(([a, b], i) => { expect(map.grid[a][b]).toBeGreaterThan(0); if (i) expect(Math.abs(a - r.path[i - 1][0]) + Math.abs(b - r.path[i - 1][1])).toBe(1); }); expect(place(0, 0)[0]).toBe(0.5); });
});
describe("PhyCode: the released classifier", () => {
  it("is the file the page describes", () => { expect(validModel(model)).toBe(true); expect(model.version).toBe(3); expect(model.training.rows).toBe(TRAINING.examples); expect(TRAINING.ideas * TRAINING.forms).toBe(TRAINING.examples); expect(model.words.terms).toHaveLength(TRAINING.words); expect(model.chars.terms).toHaveLength(TRAINING.letters); expect(readFileSync("public/phycode/phi-diagnose-v3.json")).toHaveLength(TRAINING.bytes); });
  it("answers the four examples as recorded on the page", () => { for (const s of SAID) { const d = diagnose(model, s.text, FINDING); expect(d.step, s.id).toBe(BENCH[s.id].step); for (const [k, v] of BENCH[s.id].scores) expect(d.scores[k]).toBeCloseTo(v, 3); } expect(SAID.slice(0, 3).map((s) => BENCH[s.id].step)).toEqual(["energy", "energy", "energy"]); expect(BENCH.other.step).toBe("interval"); });
  it("asks when it can't tell", () => { for (const t of ["idk", "zzz qqq", ""]) expect(diagnose(model, t, FINDING).step).toBe("clarify"); });
});
describe("PhyCode: the evaluation", () => {
  it("adds up", () => { const f = FROZEN; expect(f.right + f.wrong).toBe(f.taught); expect(f.askedWell + f.askedNeedlessly).toBe(f.asked); expect(f.taught + f.asked).toBe(f.of); for (const [a, b, s] of [[f.right, f.taught, "90.8"], [f.taught, f.of, "65.3"], [f.right + f.askedWell, f.of, "79.3"]]) { expect(((a / b) * 100).toFixed(1)).toBe(s); expect(text).toContain(`${s}%`); } expect(doc.querySelectorAll(".dots i")).toHaveLength(f.of); });
  it("never gives 90.8% without the coverage beside it", () => { const box = doc.querySelector(".together").textContent; expect(box).toContain("90.8%"); expect(box).toContain("65.3%"); expect(box).toContain("150"); });
  it("shows the comparison and says why it is limited", () => { expect(MODELS.map((m) => m.right)).toEqual([74, 72, 63]); expect(text).toMatch(/too little to say the small model predicts better/); expect(text).toMatch(/no examples from this task/); });
  it("shows why version 4 was refused, and where the figures come from", () => { expect(V4.misleading[1]).toBeGreaterThan(V4.marks.misleading); expect(V4.recognised[1]).toBeLessThan(V4.marks.recognised); expect(V4.right[1]).toBeGreaterThan(V4.right[0]); const s = doc.querySelector("#rejected").textContent; expect(s).toContain("isn’t in the public repository"); expect(s).toContain("five of the seven marks"); });
});
describe("PhyCode: the page without a script", () => {
  it("has every chapter, one h1, unique ids and working links inside", () => { for (const [id] of CHAPTERS) expect(doc.querySelector(`#${id} h2`), id).toBeTruthy(); expect(doc.querySelectorAll("h1")).toHaveLength(1); const ids = [...doc.querySelectorAll("[id]")].map((e) => e.id); expect(new Set(ids).size).toBe(ids.length); for (const a of doc.querySelectorAll('a[href^="#"]')) expect(doc.getElementById(a.getAttribute("href").slice(1)), a.href).toBeTruthy(); });
  it("claims no award and no effect on learning, and says how it was made", () => { expect(text).not.toMatch(/\b(winner|won|finalist|award|outperform|state of the art|proven)\b/i); expect(text).toContain("No student has been measured"); expect(text).toContain("AI coding assistant wrote most of the code"); expect(text).toContain("haven’t been peer reviewed"); expect(text).toContain("None of it has started"); });
  it("keeps the search apart from the trained model", () => { expect(doc.querySelector("#wrong").textContent).toContain("This isn’t the trained classifier"); expect(text).toContain("works in one mission"); });
  it("writes Bengali as Bengali, and the maths for screen readers too", () => { expect(doc.querySelector('[lang="bn"]').textContent).toMatch(/[\u0980-\u09ff]/); expect(doc.querySelectorAll("math").length).toBeGreaterThan(6); });
  it("loads no film and no model by itself", () => { expect(doc.querySelector("iframe, video, audio")).toBeNull(); expect(html).not.toContain("phi-diagnose-v3.json"); });
  it("gives every challenge its evidence", () => { for (const c of CHALLENGES) { expect(c.rows).toHaveLength(5); expect(c.file).toMatch(/^docs\//); } });
});

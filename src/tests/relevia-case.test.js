import { describe, expect, it } from "vitest";
import { claims, fact, value } from "../data/relevia/facts.js";
import runs from "../data/relevia/runs.json";
import { STATES, sources, standing } from "../data/relevia/study.js";
import { corners, links, parts, trips } from "../data/relevia/system.js";
import { DAY, act, expired, start } from "../data/relevia/privacy.js";
import { VIEWS, count, place, reading } from "../relevia/field.js";
import { CHAPTERS, page } from "../relevia/page.js";
import { DATA, show, verdict } from "../relevia/parts.js";
import { relevia } from "../data/research";

const html = page(); const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("the evidence manifest", () => {
  it("gives every claim its value, unit, source, revision, condition and limits", () => {
    expect(new Set(claims.map((c) => c.id)).size).toBe(claims.length);
    for (const c of claims) { for (const k of ["claim", "repository", "path", "condition", "limitations"]) expect(c[k], `${c.id} ${k}`).toBeTruthy(); expect(c.unit, c.id).toBeTypeOf("string"); expect(c.revision).toMatch(/^[0-9a-f]{40}$/); expect(["relevia", "relevia-research"]).toContain(c.repository); expect(c.value, c.id).not.toBeNull(); }
  });
  it("holds the measured results", () => {
    const known = { "run-n-A": 60, "run-n-B": 60, "run-hits-A": 30, "run-hits-B": 1, "run-ratings": 0, "pilot-n": 8, "pilot-replies": 16, "pilot-relevance": 0.125, "pilot-relevance-lo": -0.875, "pilot-relevance-hi": 1.125, "S3-caught": 43, "S3-missed": 3, "S3-false": 0, "app-limit": 110, "app-keep": DAY };
    for (const [id, v] of Object.entries(known)) expect(value(id), id).toBe(v);
    expect(value("run-tokens-A")).toBeCloseTo(84.6333, 4); expect(value("run-tokens-B")).toBeCloseTo(66.3333, 4);
  });
  it("agrees with the figures on the existing research page", () => {
    expect(relevia.compliance.rows.map((r) => r.hits)).toEqual([value("run-hits-A"), value("run-hits-B")]);
    expect(relevia.pilot.dimensions[0]).toMatchObject({ mean: value("pilot-relevance"), lo: value("pilot-relevance-lo"), hi: value("pilot-relevance-hi") });
  });
  it("refuses a claim that does not exist", () => expect(() => fact("made-up")).toThrow());
});

describe("the sixty pairs", () => {
  it("add up to the saved totals, over all and for each subject", () => {
    const all = count(runs.pairs); expect(all).toMatchObject({ n: 60, A: 30, B: 1 }); expect(all.meanA).toBeCloseTo(value("run-tokens-A"), 3); expect(all.meanB).toBeCloseTo(value("run-tokens-B"), 3);
    let A = 0; let B = 0;
    for (const k of Object.keys(runs.categories)) { const c = count(runs.pairs, k); expect(c.n).toBe(10); expect(c.A, k).toBe(value(`cat-${k}-A`)); expect(c.B, k).toBe(value(`cat-${k}-B`)); expect(c.meanA).toBeCloseTo(value(`cat-tokens-${k}-A`), 3); expect(c.meanB).toBeCloseTo(value(`cat-tokens-${k}-B`), 3); A += c.A; B += c.B; }
    expect([A, B]).toEqual([30, 1]);
  });
  it("carry numbers only, never what was written", () => {
    for (const p of runs.pairs) { expect(Object.keys(p).sort()).toEqual(["A", "B", "category", "id"]); for (const s of ["A", "B"]) { expect(Object.keys(p[s]).sort()).toEqual(["hit", "seconds", "tokens"]); expect(p[s].hit).toBe(p[s].tokens >= runs.limit); } }
  });
  it("all have a place inside every view, at every width, without overlapping", () => {
    for (const [view] of VIEWS) for (const w of [288, 350, 640, 720, 1080, 1500]) {
      const l = place(view, DATA, w); expect(l.dots.filter(Boolean)).toHaveLength(120);
      for (const d of l.dots) { expect(d.x - d.r, `${view} ${w}`).toBeGreaterThanOrEqual(-1); expect(d.x + d.r, `${view} ${w}`).toBeLessThanOrEqual(w + 1); expect(d.y + d.r).toBeLessThanOrEqual(l.h); expect(d.y - d.r).toBeGreaterThanOrEqual(0); }
      for (let i = 0; i < 120; i += 1) for (let j = i + 1; j < 120; j += 1) expect(Math.hypot(l.dots[i].x - l.dots[j].x, l.dots[i].y - l.dots[j].y), `${view} ${w} ${i} ${j}`).toBeGreaterThan(l.dots[i].r * 1.7);
    }
  }, 30000);
  it("always come with their denominator", () => { for (const [v] of VIEWS) for (const k of ["", ...Object.keys(runs.categories)]) expect(reading(v, DATA, k)).toMatch(k ? /\b10\b/ : /\b60\b/); });
});

describe("the page", () => {
  it("shows every figure as the manifest has it", () => {
    const found = [...html.matchAll(/<data value="([^"]*)" data-claim="([^"]+)"(?: data-as="(\w+)")?>([^<]*)<\/data>/g)]; expect(found.length).toBeGreaterThan(100);
    for (const [, v, id, as, shown] of found) { expect(v).toBe(String(value(id))); expect(shown).toBe(show(id, as)); }
  });
  it("opens with a summary that takes half a minute, with the open question in it", () => {
    const brief = html.slice(html.indexOf('id="summary"'), html.indexOf("</section>", html.indexOf('id="summary"'))).replace(/<[^>]+>/g, " ");
    expect(brief.trim().split(/\s+/).length).toBeLessThan(125); expect(brief).toContain("Nobody has rated"); expect(html.indexOf('id="summary"')).toBeLessThan(html.indexOf('id="question"'));
  });
  it("keeps the pilot apart from the larger run", () => {
    const part = (id) => html.slice(html.indexOf(`<section id="${id}"`), html.indexOf("</section>", html.indexOf(`<section id="${id}"`)));
    expect(part("pilot")).not.toMatch(/data-claim="(run|cat)-/); expect(part("experiment")).not.toMatch(/data-claim="pilot-/);
  });
  it("says what has not been measured", () => {
    expect(text).toContain("The developed prompt reached the output limit less frequently. Whether it produced more useful responses remains an open question.");
    for (const t of ["Nobody has rated these replies", "one unblinded coding agent", "This is development evidence", "GPU memory was not measured", "Not a published paper, and not a clinical tool", "No model ran, so these are estimates"]) expect(text).toContain(t);
    expect(text).not.toMatch(/clinically (validated|proven|safe)|guarantee[sd]? (safety|privacy)|state[- ]of[- ]the[- ]art|fully private/i);
  });
  it("marks unfinished work as unfinished", () => {
    const state = Object.fromEntries(standing.map(([p, s]) => [p, s])); for (const s of Object.values(state)) expect(Object.keys(STATES)).toContain(s);
    expect(state).toMatchObject({ "Independent evaluation": "Proposed", "LoRA adaptation": "Proposed", "Clinical effectiveness": "Unverified", "Safety assessment": "Experimental", "Browser performance": "Experimental" }); expect(standing).toHaveLength(8);
  });
  it("words an interval by where it lies", () => { expect(verdict([0.125, -0.875, 1.125], "Relevance")).toMatch(/crosses zero/); expect(verdict([0.125, 0, 0.375], "x")).toMatch(/not a finding/); });
  it("pins its source links and never links to the files that quote distressing messages", () => {
    const hrefs = [...html.matchAll(/href="(https:[^"]+)"/g)].map((m) => m[1]); for (const h of hrefs) expect(h).toMatch(/^https:\/\/github\.com\/bushrakhandoker708\/relevia(-research)?(\/(blob|tree)\/[0-9a-f]{40}\/.+)?$/);
    expect(hrefs.join()).not.toMatch(/s3-v1\/evaluation|perturbation-v1|s2-v1\/evaluation|taxonomy|responses\.jsonl|archive|quarantine|heldout\.jsonl/);
    expect(text).not.toMatch(/kill|suicid|overdos|self-harm target/i);
  });
  it("has a heading for every chapter and a source for every group", () => { for (const [id] of CHAPTERS) expect(html).toContain(`<h2 id="${id}-title"`); for (const [, list] of sources) expect(list.length).toBeGreaterThan(0); });
});

describe("the diagram", () => {
  it("draws every link straight or at right angles", () => { for (const [a, b] of links) { const c = corners(a, b); for (let i = 1; i < c.length; i += 1) expect(c[i][0] === c[i - 1][0] || c[i][1] === c[i - 1][1], `${a} ${b}`).toBe(true); } });
  it("sends every message along links that exist, and urgent ones past the model", () => { for (const t of trips) for (let i = 1; i < t.route.length; i += 1) expect(corners(t.route[i - 1], t.route[i]), `${t.id} ${t.route[i]}`).not.toBeNull(); for (const id of ["urgent", "unclear"]) expect(trips.find((t) => t.id === id).route).not.toContain("webllm"); });
  it("explains every part", () => { for (const p of parts) for (const k of ["does", "why", "limits", "file"]) expect(p[k], p.id).toBeTruthy(); });
});

describe("the storage rules", () => {
  it("forget an unsaved chat on reload", () => { const s = act.reload(act.say(start(), "a")); expect(s.rows).toEqual([]); expect(s.saved).toEqual([]); });
  it("save only after consent, and stop when it is taken back", () => { let s = act.save(act.say(start(), "a"), true); expect(s.saved[0].rows).toHaveLength(1); s = act.say(s, "b"); expect(s.saved[0].rows).toHaveLength(2); expect(act.save(s, false).saved).toEqual([]); });
  it("drop the saved copy and refuse saving once something sensitive is said", () => { let s = act.private(act.save(act.say(start(), "a"), true)); expect(s.saved).toEqual([]); expect(s.saving).toBe(false); s = act.save(s, true); expect(s.saving).toBe(false); expect(act.reload(s).sensitive).toBe(false); });
  it("open a saved chat in a new session, with its copy deleted and saving off", () => { const s = act.open(act.reload(act.save(act.say(start(), "a"), true))); expect(s.rows).toHaveLength(1); expect(s.saved).toEqual([]); expect(s.saving).toBe(false); });
  it("expire after a day", () => { let s = act.later(act.reload(act.save(act.say(start(), "a"), true))); expect(expired(s, s.saved[0])).toBe(true); s = act.open(s); expect(s.rows).toEqual([]); expect(s.saved).toEqual([]); });
  it("erase everything", () => expect(act.erase(act.save(act.say(start(), "a"), true))).toMatchObject({ rows: [], saved: [], saving: false }));
});

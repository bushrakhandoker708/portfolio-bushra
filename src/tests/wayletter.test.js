import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP, CASES, CITIES, DATA, FILM, JOURNEYS, LAYERS, LEADS, OPENING, PEOPLE, POST, RECORDED, SEALING, SEARCH, SPAN, STAMPS, TILT, TRIES, beat, chapterAt, clock, due, lasts, may, partAt, readPage, refuse, settle, shown, stepAfter, toMinutes, trigger } from "../data/wayletter.js";
import { CHAPTERS, page } from "../wayletter/page.js";

const html = page(); const doc = new DOMParser().parseFromString(html, "text/html"); const M = 60000;

describe("WayLetter: the reminder", () => {
  const start = toMinutes(RECORDED.mine) * M;
  it("is aimed at 10:22 for the plan in the recording", () => { expect(clock(trigger(start, RECORDED.lead) / M)).toBe("10:22"); });
  it("is never early and never after the start", () => { const t = trigger(start, 15); expect(due(start, 15, t - 1)).toBe(false); expect(due(start, 15, t)).toBe(true); expect(due(start, 15, start - 1)).toBe(true); expect(due(start, 15, start)).toBe(false); });
  it("knows only three leads", () => { expect(LEADS).toEqual([15, 60, 1440]); expect(trigger(start, 10)).toBeNull(); expect(due(start, 10, start - M)).toBe(false); });
});

describe("WayLetter: the server’s check of a search", () => {
  it("lets ordinary places and words through", () => { for (const [c, w] of [["Bath", "jazz"], ["King’s Lynn", ""], ["St. Ives", "rock & roll"], ["  Bristol ", "café"]]) expect(refuse(c, w)).toBeNull(); });
  it("stops the rest and names the field", () => { expect(refuse("", "jazz")).toBe("city"); expect(refuse("1Bath")).toBe("city"); expect(refuse("Bath<script>")).toBe("city"); expect(refuse("Bath", "a".repeat(101))).toBe("words"); expect(refuse("Bath", "<b>")).toBe("words"); });
  it("every case stops at a step that exists", () => { for (const c of Object.values(CASES)) { expect(c.far).toBeLessThan(SEARCH.length); if (c.stop !== undefined) expect(c.stop).toBeLessThanOrEqual(c.far); } });
});

describe("WayLetter: who may touch a letter", () => {
  it("strangers may do nothing, and nobody may change the words", () => { for (const [t] of TRIES) expect(may("stranger", t).ok).toBe(false); for (const [p] of PEOPLE) expect(may(p, "edit").ok).toBe(false); });
  it("only the recipient opens and answers, and only in time", () => { expect(may("recipient", "open").ok && may("recipient", "answer").ok).toBe(true); expect(may("sender", "open").ok || may("sender", "answer").ok).toBe(false); expect(may("recipient", "late").ok).toBe(false); });
  it("only the sender takes a letter back", () => { expect(may("sender", "delete").ok).toBe(true); expect(may("recipient", "delete").ok).toBe(false); });
});

describe("WayLetter: the letter’s movements", () => {
  it("run from 0 to 1 and in the app’s order", () => { for (const set of [OPENING, SEALING]) for (const n of Object.keys(set)) { expect(beat(set, n, 0)).toBe(0); expect(beat(set, n, lasts(set))).toBe(1); } expect(lasts(OPENING)).toBe(4750); expect(lasts(SEALING)).toBe(4400); expect(OPENING.seal[0]).toBeLessThan(OPENING.flap[0]); expect(OPENING.flap[0]).toBeLessThan(OPENING.rise[0]); expect(OPENING.top[0]).toBeLessThan(OPENING.bottom[0]); expect(SEALING.bottom[0]).toBeLessThan(SEALING.top[0]); });
});

describe("WayLetter: the passport", () => {
  it("has thirty different stamps", () => { expect(new Set(STAMPS.map((s) => s.id)).size).toBe(30); });
  it("keeps stamps on the page", () => { expect(settle({ id: "x", x: -50, y: 2000, r: 90 })).toEqual({ id: "x", x: 0, y: SPAN, r: TILT }); });
  it("reads back what is whole and leaves out what is not", () => { const good = { id: "plans_1", x: 10, y: 20, r: 3 }; expect(readPage([good, good, { id: "nope", x: 1, y: 1, r: 0 }, { id: "letter_1", x: NaN, y: 1, r: 0 }, null])).toEqual([good]); expect(readPage("broken")).toEqual([]); });
});

describe("WayLetter: the film", () => {
  it("has chapters in order that the player can find", () => { expect(FILM.map((f) => f[0])).toEqual([0, 18, 30, 50, 74, 94, 124]); expect(chapterAt(0)).toBe(0); expect(chapterAt(93.9)).toBe(4); expect(chapterAt(94)).toBe(5); expect(chapterAt(153)).toBe(6); });
  it("waits to be asked for", () => { const v = doc.querySelector("#film video"); expect(v.getAttribute("preload")).toBe("none"); expect(v.querySelector("track[kind=captions]")).toBeTruthy(); for (const f of ["wayletter.mp4", "wayletter.vtt"]) expect(existsSync(`public/wayletter/${f}`)).toBe(true); });
});

describe("WayLetter: the app on a phone and a tablet", () => {
  it("waits for a finger at moments in order, always inside the screen", () => { let last = 0; for (const s of APP.steps) { expect(s.t).toBeGreaterThan(last); last = s.t; expect(["phone", "tablet"]).toContain(s.on); for (const k of [s.x, s.y]) { expect(k).toBeGreaterThan(0); expect(k).toBeLessThan(1); } expect(s.ask.length).toBeGreaterThan(8); expect(s.then.length).toBeGreaterThan(8); } expect(APP.end).toBeGreaterThan(last); });
  it("finds the next thing to tap and the part it belongs to", () => { expect(stepAfter(0)).toBe(0); expect(stepAfter(2)).toBe(1); expect(stepAfter(136)).toBe(APP.steps.length); APP.parts.forEach(([, at], i) => expect(partAt(at)).toBe(i)); });
  it("has both recordings, muted and only on request", () => { const v = [...doc.querySelectorAll("#app .duo video")]; expect(v).toHaveLength(2); for (const x of v) { expect(x.getAttribute("preload")).toBe("none"); expect(x.hasAttribute("muted")).toBe(true); expect(existsSync(`public${(x.getAttribute("src") ?? x.querySelector("source").getAttribute("src"))}`)).toBe(true); } });
  it("says where the recordings were made and that the people and events are invented", () => { const t = doc.querySelector("#app").textContent; expect(t).toMatch(/emulator/i); expect(t).toMatch(/invented|made up|test/i); });
});

describe("WayLetter: the page without a script", () => {
  it("has every chapter, and every inner link has a target", () => { for (const [id] of CHAPTERS) expect(doc.getElementById(id), id).toBeTruthy(); for (const a of doc.querySelectorAll('a[href^="#"]')) expect(doc.getElementById(a.getAttribute("href").slice(1)), a.getAttribute("href")).toBeTruthy(); });
  it("describes every picture", () => { for (const i of doc.querySelectorAll("main img")) expect(i.getAttribute("alt").length).toBeGreaterThan(20); });
  it("offers an event for every city and a path for every part", () => { for (const c of Object.keys(CITIES)) expect(shown(c, "All")).toHaveLength(3); const ids = LAYERS.flatMap((l) => l.parts.map((p) => p[0])); for (const j of Object.values(JOURNEYS)) for (const p of j.path) expect(ids).toContain(p); expect(POST).toHaveLength(7); expect(DATA.some((d) => d.id === "messages")).toBe(true); });
  it("says what it is, and claims no more", () => { const text = doc.body.textContent; expect(text).toMatch(/coursework/i); expect(text).toMatch(/Artificial intelligence helped me/); expect(text).toMatch(/private repository/); expect(text).not.toMatch(/MVVM|clean architecture|end-to-end encrypt|thousands of users/i); });
  it("gives away nothing private", () => { const all = html + readFileSync("src/data/wayletter.js", "utf8") + readFileSync("src/wayletter/wayletter.js", "utf8") + readFileSync("public/wayletter/wayletter.vtt", "utf8"); expect(all).not.toMatch(/AIza[\w-]{20,}|google-services|firebaseapp\.com|appspot\.com|\b\d{7}\b|[\w.]+@[\w-]+\.\w+|password/i); });
});

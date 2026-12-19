import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { worldOf, worlds } from "../data/worlds";
import { pages } from "../data/pages";
import { WORDS, SENTENCES } from "../data/streamed";
import { isReleased, setWords } from "../components/stage/runtime";

const css = readFileSync("src/styles/worlds.css", "utf8");
const base = readFileSync("src/styles/index.css", "utf8");
const read = (text) => Object.fromEntries([...text.matchAll(/--([a-z]+):\s*(\d+) (\d+) (\d+)/g)].map((m) => [m[1], m.slice(2).map(Number)]));
const root = { ...read(base.match(/:root \{[^}]*--canvas[^}]*\}/)[0]), ...read(css.match(/:root \{[^}]*\}/)[0]) };
const tokens = (name) => ({ ...root, ...read(css.match(new RegExp(`data-world="${name}"\\] \\{[^}]*\\}`))[0]) });
const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe("colour worlds", () => {
  it.each([...Object.keys(worlds), "library", "parchment"])("%s keeps its text readable", (name) => {
    const t = tokens(name);
    for (const ink of ["ink", "muted", "faint", "teal", "lavender", "gold", "rose", "sky", "bad", "good", "accent"]) {
      for (const ground of ["canvas", "surface"]) expect(contrast(t[ink], t[ground]), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("gives every page a world that exists", () => {
    for (const path of Object.keys(pages)) expect(worlds).toHaveProperty(worldOf(path));
  });
});

describe("the sentence gate", () => {
  const words = setWords(SENTENCES);
  const out = (made, policy) => WORDS.filter((_, i) => isReleased(words, i, { words: made, policy })).map((w) => w.w).join(" ");
  it("lets nothing through until a sentence is complete", () => {
    expect(out(5, "sentence")).toBe("");
    expect(out(6, "sentence")).toBe(SENTENCES[0].text);
  });
  it("never shows the sentence that failed", () => {
    for (let n = 0; n <= WORDS.length; n += 1) expect(out(n, "sentence")).not.toMatch(/\d/);
    expect(out(WORDS.length, "sentence")).toBe(`${SENTENCES[0].text} ${SENTENCES[2].text}`);
  });
  it("shows why word by word is different", () => {
    expect(out(WORDS.length - 1, "word")).toMatch(/0000/);
  });
});

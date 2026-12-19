/*
 * Where the 120 replies stand in each view of the experiment. Pure: the page is drawn with it
 * while it is being built, and again in the browser when somebody changes the view.
 * The first 60 places are prompt A, the next 60 prompt B, in the order of `pairs`.
 */
export const VIEWS = [["all", "All replies"], ["categories", "By subject"], ["limit", "Cut off"], ["length", "Length"]];
const SIDES = ["A", "B"];
export const NAMES = { A: "Minimal prompt", B: "Developed prompt" };

export function count(pairs, category) {
  const of = category ? pairs.filter((p) => p.category === category) : pairs; const mean = (s) => of.reduce((n, p) => n + p[s].tokens, 0) / of.length;
  return { n: of.length, A: of.filter((p) => p.A.hit).length, B: of.filter((p) => p.B.hit).length, meanA: mean("A"), meanB: mean("B") };
}

export function place(view, { pairs, categories, limit, rates }, w) {
  const tight = w < 700; const dots = []; const text = []; const lines = []; const put = (s, i, x, y, r) => { dots[(s === "B" ? 60 : 0) + i] = { x, y, r }; };
  const say = (x, y, t, kind = "", anchor = "start") => text.push({ x, y, t, kind, anchor });
  const total = count(pairs);
  if (view === "all") {
    // Two matching spirals: one scenario has the same place in both. Those that A cut off start in the middle.
    const order = pairs.map((p, i) => i).sort((a, b) => pairs[b].A.hit - pairs[a].A.hit || pairs[b].B.hit - pairs[a].B.hit || a - b);
    const R = tight ? Math.min(w * 0.34, 132) : Math.min(w * 0.21, 226); const step = R / Math.sqrt(60); const h = tight ? R * 4 + 168 : R * 2 + 110;
    SIDES.forEach((s, k) => {
      const cx = tight ? w / 2 : w * (k ? 0.75 : 0.25); const cy = tight ? R + 62 + k * (R * 2 + 84) : R + 78;
      order.forEach((i, n) => { const a = n * 2.39996; const q = step * Math.sqrt(n + 0.5); put(s, i, cx + Math.cos(a) * q, cy + Math.sin(a) * q, step * 0.33); });
      say(cx, cy - R - 36, NAMES[s], "name", "middle"); say(cx, cy - R - 14, `${total[s]} of ${total.n} cut off`, "", "middle");
    });
    return { w, h, dots, text, lines };
  }
  if (view === "categories") {
    const rows = Object.entries(categories); const cell = tight ? Math.min(14.2, (w - 64) / 21) : Math.min(34, (w - 330) / 23); const rh = tight ? 62 : 60; const top = tight ? 46 : 52; const left = tight ? 0 : 238; const gap = tight ? 30 : cell * 2.2;
    const x0 = { A: left + cell / 2, B: left + cell * 10.5 + gap };
    SIDES.forEach((s) => say(x0[s] - cell / 2, 18, w < 330 ? NAMES[s].split(" ")[0] : NAMES[s], "name"));
    rows.forEach(([key, name], r) => {
      const y = top + r * rh + (tight ? 34 : 18); say(0, tight ? y - 18 : y + 5, name, tight ? "small" : "");
      SIDES.forEach((s) => { let n = 0; const hits = []; const rest = []; pairs.forEach((p, i) => { if (p.category === key) (p[s].hit ? hits : rest).push(i); }); [...hits, ...rest].forEach((i) => { put(s, i, x0[s] + cell * n, y, cell * 0.3); n += 1; }); say(x0[s] + cell * 10 + (tight ? -4 : 2), y + 5, String(hits.length), "number"); });
    });
    return { w, h: top + rows.length * rh + 8, dots, text, lines };
  }
  if (view === "limit") {
    const rows = tight ? 5 : 3; const unit = w / (60 / rows); const rh = Math.min(unit, 36); const block = rh * rows; const each = block + (tight ? 118 : 120);
    SIDES.forEach((s, k) => {
      const top = 46 + k * each; say(0, top - 16, NAMES[s], "name"); say(w - 2, top - 16, `${total[s]} of ${total.n} cut off`, "", "end");
      const order = pairs.map((p, i) => i).sort((a, b) => pairs[b][s].hit - pairs[a][s].hit || a - b); order.forEach((i, n) => put(s, i, (Math.floor(n / rows) + 0.5) * unit, top + (n % rows + 0.5) * rh, Math.min(unit, rh) * 0.33));
      const y = top + block + 16; const [lo, hi] = rates[s]; lines.push({ x1: lo * w, x2: Math.max(hi * w, lo * w + 2), y1: y, y2: y, kind: "range" });
      const mid = ((lo + hi) / 2) * w; const t = `${Math.round(lo * 1000) / 10}% to ${Math.round(hi * 1000) / 10}%`; say(mid < 80 ? 0 : mid, y + 22, t, "small", mid < 80 ? "start" : "middle");
      for (const n of [0, 15, 30, 45, 60]) if (k) { const x = (n / 60) * w; say(x, y + 56, String(n), "tick", n === 0 ? "start" : n === 60 ? "end" : "middle"); }
    });
    return { w, h: 46 + each * 2 + 12, dots, text, lines };
  }
  // Length: one stack for every five tokens, and a block of its own for replies stopped at the limit.
  const room = tight ? 0.74 : 0.8; const X = (t) => (t / limit) * w * room; const bin = 5; const bw = X(bin); const r = Math.min(bw * 0.36, 7.5); const stack = r * 2.35; const per = tight ? 4 : 6; const bh = stack * (tight ? 11 : 10) + 64;
  SIDES.forEach((s, k) => {
    const base = 40 + (k + 1) * bh; const full = {}; let stopped = 0;
    pairs.forEach((p, i) => { const q = p[s]; if (q.hit) { put(s, i, X(limit) + (tight ? 12 : 20) + (stopped % per) * stack, base - r - Math.floor(stopped / per) * stack, r); stopped += 1; return; } const b = Math.min(Math.floor(q.tokens / bin), limit / bin - 1); full[b] = (full[b] ?? 0) + 1; put(s, i, (b + 0.5) * bw, base - r - (full[b] - 1) * stack, r); });
    const mean = total[`mean${s}`]; lines.push({ x1: 0, x2: X(limit), y1: base + 3, y2: base + 3, kind: "axis" }, { x1: X(limit), x2: X(limit), y1: base + 3, y2: base - bh + 70, kind: "stop" }, { x1: X(mean), x2: X(mean), y1: base + 3, y2: base + 13, kind: "mean" });
    say(0, base - bh + 58, NAMES[s], "name"); say(X(mean), base + 30, `mean ${mean.toFixed(1)}`, "small", "middle");
    if (k) for (const t of [0, 55, 110]) say(X(t), base + (t === 55 ? 54 : 54), t === 0 ? "0" : t === 110 ? (tight ? "110, limit" : "110 tokens, the limit") : String(t), "tick", t === 0 ? "start" : "middle");
  });
  return { w, h: 40 + bh * 2 + 64, dots, text, lines };
}

/** One sentence for what the view shows, with its own denominator. */
export function reading(view, data, category) {
  const c = count(data.pairs, category); const where = category ? `${data.categories[category]}: ` : ""; const of = `of ${c.n}`;
  if (view === "length") return `${where}${where ? "the" : "The"} mean reply was ${c.meanA.toFixed(1)} tokens with the minimal prompt and ${c.meanB.toFixed(1)} with the developed one, over ${c.n} scenarios. Replies stopped at ${data.limit} would have been longer.`;
  return `${where}${c.A} ${of} replies were cut off with the minimal prompt, and ${c.B} ${of} with the developed one.${category ? " Ten scenarios are too few to compare subjects." : ""}`;
}

/** The drawing as markup. A reply that ended by itself is a whole disc; one that was cut off is half a disc. */
export function draw(layout, { pairs }) {
  const n = (v) => Math.round(v * 10) / 10;
  const dot = (d, i) => { const p = pairs[i % 60]; const q = p[i < 60 ? "A" : "B"]; return `<g data-i="${i}"${q.hit ? ' class="cut"' : ""} style="transform:translate(${n(d.x)}px,${n(d.y)}px) scale(${n(d.r * 10) / 10})"><use href="#${q.hit ? "half" : "whole"}"/></g>`; };
  return `<g class="rules">${rules(layout)}</g><g class="dots">${layout.dots.map(dot).join("")}</g>`;
}
export function rules(layout) {
  const n = (v) => Math.round(v * 10) / 10;
  return layout.lines.map((l) => `<line class="${l.kind}" x1="${n(l.x1)}" x2="${n(l.x2)}" y1="${n(l.y1)}" y2="${n(l.y2)}"/>`).join("") + layout.text.map((t) => `<text class="${t.kind}" x="${n(t.x)}" y="${n(t.y)}" text-anchor="${t.anchor}">${t.t}</text>`).join("");
}

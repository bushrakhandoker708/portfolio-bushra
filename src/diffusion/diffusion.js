import { able } from "../universe/lib/able.js";
import { diffusion as d } from "../data/diffusion.js";
import { alphaBars, corrupt, layers, noise, normals, signal } from "../data/diffusion/math.js";
import read from "../data/diffusion/read.json";
import { averageSays, curves, measure, measureSays, reverseChart, reverseSays, schedule, winner } from "./charts.js";

const $ = (q, from = document) => from.querySelector(q); const $$ = (q, from = document) => [...from.querySelectorAll(q)];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; const root = document.documentElement; root.dataset.js = "";
/** A row of buttons of which one is chosen. */
const press = (box, id) => $$("button", box).forEach((x) => x.setAttribute("aria-pressed", x.dataset.id === String(id)));
const chosen = (name, pick) => { const box = $(`[data-choice="${name}"]`); $$("button", box).forEach((b) => b.addEventListener("click", () => { press(box, b.dataset.id); pick(b.dataset.id); })); return (id) => press(box, id); };

{ // Chapters: the address follows the reader, and Back returns to the chapter before.
  const bar = $(".bar"); const menu = $(".menu"); const shut = () => { menu.setAttribute("aria-expanded", "false"); };
  menu.addEventListener("click", () => menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { shut(); menu.focus(); } });
  document.addEventListener("click", (e) => { if (!e.target.closest(".bar nav") || e.target.closest("#chapters a")) shut(); });
  // Names these chapters had on the earlier version of this page.
  const OLD = { "#models": "#network", "#disagree": "#average" }; if (OLD[window.location.hash]) window.location.replace(OLD[window.location.hash]);
  const focus = () => { const s = window.location.hash && document.getElementById(window.location.hash.slice(1)); if (s) $("h2, h1", s)?.focus({ preventScroll: true }); }; window.addEventListener("hashchange", focus); if (window.location.hash) focus();
  const links = new Map($$("#chapters a").map((a) => [a.hash.slice(1), a])); const seen = new Set();
  const mark = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) seen.add(e.target.id); else seen.delete(e.target.id); const now = [...links.keys()].filter((k) => seen.has(k)).at(-1); links.forEach((a, k) => (k === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }, { rootMargin: "-35% 0px -60% 0px" }); $$(".chapter").forEach((s) => mark.observe(s));
  new IntersectionObserver(([e]) => { bar.toggleAttribute("data-solid", !e.isIntersecting); }, { rootMargin: "-64px 0px 0px" }).observe($(".title"));
}

const bytes = (b64) => Float32Array.from(atob(b64), (c) => c.charCodeAt(0) / 255);
const digits = read.digits.map((x) => ({ label: x.label, clean: bytes(x.clean), noisy: bytes(x.noisy), cnn: bytes(x.cnn), transformer: bytes(x.transformer) }));
const say = (v, n = 3) => v.toFixed(n).replace("-", "−");
const live = {};

/* The board of pins. */
const board = (() => {
  const box = $("[data-board]"); const slide = $("#step"); const flat = $(".flat"); const says = $("[data-board-says]"); const pin = $("[data-pin]");
  let mode = "noise"; let digit = 0; let t = 100; let seed = 7; let e = null; let output = "cnn"; let error = "closer"; let one = -1; let isFlat = false; let sweep = 0;
  const roll = () => { const n = normals(seed * 7919 + 13); e = Float32Array.from({ length: 784 }, n); }; roll();
  const picture = () => {
    const x = digits[digit];
    if (mode === "noise") return { v: t < 0 ? x.clean : x.clean.map((p, i) => corrupt(p, t, e[i])) };
    if (mode === "outputs") return { v: x[output] };
    const gap = (k) => x[k].map((p, i) => Math.abs(p - x.clean[i])); if (error !== "closer") { const v = gap(error); return { v, marks: v.map((q) => Math.min(1, q * 2)) }; }
    const [a, b] = [gap("cnn"), gap("transformer")]; const v = b.map((q, i) => q - a[i]); return { v: v.map((q) => Math.min(1, Math.abs(q) * 1.6)), marks: v.map((q) => (Math.abs(q) < 0.02 ? 0 : Math.sign(q) * Math.min(1, 0.25 + Math.abs(q) * 2.4))) };
  };
  const words = () => {
    const x = digits[digit];
    if (mode === "noise") return t < 0 ? `The clean ${x.label}, before any noise.` : t === 0 ? "Step 0. Already a trace of noise, too small to see." : `Step ${t}. ${Math.round(alphaBars[t] * 100)}% of the squared signal is left.`;
    if (mode === "outputs") return { clean: `The ${x.label} as it was written.`, noisy: "What both networks were given, at step 100.", cnn: `The ${x.label} as the CNN gave it back.`, transformer: x.label === 4 ? "The CNN + Transformer closed the top of this 4. It could pass for a 9." : `The ${x.label} as the CNN + Transformer gave it back.` }[output];
    return error === "closer" ? "Red pins: the CNN was closer to the original. Blue pins: the CNN + Transformer was." : `The taller the pin, the further ${error === "cnn" ? "the CNN" : "the CNN + Transformer"} was from the original.`;
  };
  const reading = () => {
    if (one < 0) return "No pin chosen yet."; const x = digits[digit]; const where = `<b>Row ${Math.floor(one / 28) + 1}, column ${(one % 28) + 1}.</b> Original ${say(x.clean[one])}`;
    if (mode === "noise") return t < 0 ? `${where}.` : `${where}, now ${say(corrupt(x.clean[one], t, e[one]))}.<br>${say(signal(t))} × ${say(x.clean[one])} + ${say(noise(t))} × ${say(e[one])}`;
    return `${where}. Noisy ${say(x.noisy[one])}. CNN ${say(x.cnn[one])}. CNN + Transformer ${say(x.transformer[one])}.`;
  };
  function paintFlat(p) { const g = flat.getContext("2d"); for (let i = 0; i < 784; i += 1) { const q = Math.max(0, Math.min(1, p.v[i])); const k = p.marks?.[i] ?? 0; const mix = (to) => [22, 24, 28].map((c0, n) => Math.round(c0 + (to[n] - c0) * Math.abs(k))).join(" "); g.fillStyle = p.marks ? `rgb(${mix(k > 0 ? [232, 112, 90] : [98, 166, 221])})` : `rgb(${[239, 229, 208].map((c1, n) => Math.round([18, 20, 24][n] + (c1 - [18, 20, 24][n]) * q)).join(" ")})`; g.fillRect((i % 28) * 20, Math.floor(i / 28) * 20, 20, 20); } if (one >= 0) { g.strokeStyle = "#e9a544"; g.lineWidth = 3; g.strokeRect((one % 28) * 20 + 1.5, Math.floor(one / 28) * 20 + 1.5, 17, 17); } }
  let last = "";
  function paint(wave = 0) {
    const p = picture(); live.board?.show(p.v, p.marks, wave); live.board?.choose(one); if (isFlat) paintFlat(p); const w = words(); if (!sweep && w !== last) { says.textContent = w; last = w; } pin.innerHTML = reading(); pin.toggleAttribute("data-empty", one < 0);
    $("[data-step-name]").textContent = t < 0 ? "Clean image" : `Step ${t} of 0 to 199`; slide.value = t; slide.setAttribute("aria-valuetext", t < 0 ? "Clean image, no noise" : `Step ${t}`); $$("[data-t]", box).forEach((b) => (Number(b.dataset.t) === t ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    if (mode === "noise") { $("[data-schedule]").innerHTML = schedule(t); $("[data-now]").textContent = t < 0 ? "The clean image comes before step 0." : `At step ${t} the pixel is multiplied by ${say(signal(t))} and the noise by ${say(noise(t))}.`; }
  }
  const halt = () => { if (sweep) { cancelAnimationFrame(sweep); sweep = 0; } $('[data-act="play"]').setAttribute("aria-pressed", "false"); $('[data-act="play"]').textContent = "Sweep all 200 steps"; };
  const choose = (i) => { one = one === i ? -1 : i; paint(); };
  const tell = chosen("mode", (id) => { halt(); mode = id; $$("[data-for]", box).forEach((x) => { x.hidden = x.dataset.for !== id; }); paint(0.35); }); const tellDigit = chosen("digit", (id) => { digit = Number(id); paint(0.4); }); chosen("output", (id) => { output = id; paint(0.3); }); chosen("error", (id) => { error = id; paint(0.3); });
  slide.addEventListener("input", () => { halt(); t = Number(slide.value); paint(); }); $$("[data-t]", box).forEach((b) => b.addEventListener("click", () => { halt(); t = Number(b.dataset.t); paint(0.25); }));
  const act = { fresh() { seed += 1; roll(); paint(0.25); }, flat(b) { isFlat = !isFlat; b.setAttribute("aria-pressed", isFlat); flat.hidden = !isFlat; $('[data-stage="board"]').toggleAttribute("data-flat", isFlat); paint(); },
    play(b) { if (sweep) { halt(); paint(); return; } b.setAttribute("aria-pressed", "true"); b.textContent = "Stop"; let from = null; if (t >= 199) t = -1; const first = t; const go = (now) => { from ??= now; t = Math.min(199, first + Math.floor((now - from) / 45)); if (t >= 199) { halt(); last = ""; paint(); return; } paint(); sweep = requestAnimationFrame(go); }; sweep = requestAnimationFrame(go); },
    reset() { halt(); mode = "noise"; digit = 0; t = 100; seed = 7; one = -1; roll(); tell("noise"); tellDigit(0); $$("[data-for]", box).forEach((x) => { x.hidden = x.dataset.for !== "noise"; }); live.board?.reset(); last = ""; paint(0.3); } };
  $$("[data-act]", box).forEach((b) => b.addEventListener("click", () => act[b.dataset.act](b)));
  flat.addEventListener("click", (ev) => { const r = flat.getBoundingClientRect(); choose(Math.min(27, Math.floor(((ev.clientY - r.top) / r.height) * 28)) * 28 + Math.min(27, Math.floor(((ev.clientX - r.left) / r.width) * 28))); });
  paint(); new IntersectionObserver(([v]) => { if (!v.isIntersecting && sweep) { halt(); paint(); } }).observe(box);
  return { paint, choose, flat() { if (!isFlat) act.flat($('[data-act="flat"]')); } };
})();

{ // Results, then the same results by region.
  const draw = (box, html) => { $("[data-chart]", box).innerHTML = html; }; const a = $("[data-measure]"); chosen("measure", (id) => { draw(a, measure(id)); $("[data-measure-says]").textContent = measureSays[id]; $(".models", a).hidden = /difference|relative/.test(id); });
  const b = $("[data-regions]"); const key = $(".models", b); const show = (id) => { draw(b, measure(id)); $("[data-region-says]").textContent = averageSays(id); key.hidden = id === "compare"; $('[data-model="noisy"]', key).hidden = id !== "all"; }; chosen("region", show);
  const r = $("[data-reverse]"); let m = "mse"; let who = "Transformer"; const again = () => { draw(r, reverseChart(m, who)); $("[data-reverse-says]").textContent = reverseSays(m, who); }; chosen("reverse-measure", (id) => { m = id; again(); }); chosen("reverse-model", (id) => { who = id; again(); });
  chosen("entropy", (id) => $$("[data-entropy] [data-t]").forEach((x) => { x.hidden = x.dataset.t !== id; }));
}

{ // The weight of a stroke. The crossing is named only once the reader has passed it.
  const slide = $("#weight"); const head = $("[data-winner]"); const found = new Set(); let t = 175; const of = () => d.steps.find((s) => s.t === t); let w = of().strokePixels; let was = "transformer"; let words = "";
  const paint = () => {
    const r = winner(t, w); const s = of(); if (s.crossover && r.model !== was && r.model !== "even" && was !== "even") found.add(t); if (r.model !== "even") was = r.model; const known = found.has(t);
    if (r.text !== words) { words = r.text; head.textContent = words; } head.dataset.model = r.model; $("[data-curves]").innerHTML = curves(t, w, known); $("[data-weight-now]").textContent = `${(w * 100).toFixed(1)}%`; slide.value = (w * 100).toFixed(1); slide.setAttribute("aria-valuetext", `Strokes count for ${(w * 100).toFixed(1)}%. ${r.text}`);
    $("[data-cross]").textContent = `Weighted error: CNN ${r.cnn.toFixed(6)}, CNN + Transformer ${r.transformer.toFixed(6)}. ${!s.crossover ? "At this noise level no weight changes the order." : known ? `The order changed at ${(s.crossover * 100).toFixed(1)}%. The networks are the same two as before. Only the question changed.` : ""}`;
  };
  slide.addEventListener("input", () => { w = Number(slide.value) / 100; paint(); }); $$("[data-set]").forEach((b) => b.addEventListener("click", () => { w = b.dataset.set === "natural" ? of().strokePixels : Number(b.dataset.set) / 100; paint(); })); chosen("weight-step", (id) => { t = Number(id); was = winner(t, w).model; paint(); }); paint();
}

const net = (() => { const pick = (id) => { tell(id); $$("[data-about]").forEach((x) => { x.hidden = x.dataset.about !== id; }); live.network?.choose(id); now = id; }; let now = "refiner"; const tell = chosen("layer", pick); const button = $('[data-choice="layer"] [data-id="refiner"]');
  chosen("model", (id) => { const on = id === "transformer"; button.hidden = !on; if (!on && now === "refiner") pick("middle"); live.network?.model(on); }); return { pick, get now() { return now; } }; })();

const looks = (() => {
  let map = 1; let head = 0; let one = -1; const says = $("[data-attention-says]"); const where = (i) => `row ${Math.floor(i / 7) + 1}, column ${(i % 7) + 1}`;
  const paint = () => {
    const m = read.attention[map]; const weights = m.heads[head].map((v) => (v / 255) * m.top); const x = digits.find((q) => q.label === m.digit); live.attention?.show(weights, m.top, x.clean); live.attention?.choose(one);
    const order = weights.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]); const pc = (v) => `${(v * 100).toFixed(0)}%`;
    says.textContent = one >= 0 ? `${where(one)[0].toUpperCase()}${where(one).slice(1)} gets about ${(weights[one] * 100).toFixed(1)}% of this head’s attention.` : `Head ${head + 1} gives most to ${where(order[0][1])}: about ${pc(order[0][0])}. An even share would be 2%.`;
  };
  chosen("map", (id) => { map = Number(id); one = -1; $$("[data-map]").forEach((x) => { x.hidden = x.dataset.map !== id; }); paint(); }); chosen("head", (id) => { head = Number(id); one = -1; paint(); }); paint(); return { paint, choose(i) { one = one === i ? -1 : i; paint(); } };
})();

/* The instruments come once the page is there, and only if the device can draw them. */
const wake = async () => {
  if (!able() || navigator.connection?.saveData) { board.flat(); $$('[data-stage="network"], [data-stage="attention"]').forEach((x) => { x.hidden = true; }); return; }
  const small = window.innerWidth < 800 || window.matchMedia("(pointer: coarse)").matches; const { createLab } = await import("./lab.js"); const lab = createLab({ small, calm }); window.lab = lab; window.live = live;
  live.board = lab.board($('[data-stage="board"] canvas')); live.board.pick = (i) => board.choose(i); board.paint(0.5);
  live.network = lab.network($('[data-stage="network"] canvas'), $(".names"), layers); live.network.onPick = (id) => net.pick(id); live.network.choose(net.now); live.network.digit(digits[0].noisy); $('[data-stage="network"]').addEventListener("pointerenter", () => live.network.send(), { once: true });
  live.attention = lab.sky($('[data-stage="attention"] canvas')); live.attention.onPick = (i) => looks.choose(i); looks.paint();
  /* The opening: the 7 sinks into noise and comes back. It is the forward schedule, run up and down. */
  const scene = $('[data-stage="opening"]'); const open = lab.board($("canvas", scene), { opening: true }); live.opening = open; const x = digits[0].clean; const hold = $("[data-hold]"); open.show(x); if (calm) { requestAnimationFrame(() => requestAnimationFrame(() => { scene.dataset.live = ""; })); return; }
  let held = false; let seen = true; let n = 1; let e = Float32Array.from({ length: 784 }, normals(1)); let at = 0; let drift = 0; new IntersectionObserver(([v]) => { seen = v.isIntersecting; }).observe(scene); hold.hidden = false; hold.addEventListener("click", () => { held = !held; hold.textContent = held ? "Let the board move" : "Pause the board"; });
  setTimeout(() => { scene.dataset.live = ""; }, 350);
  setInterval(() => { if (held || !seen || document.hidden) return; at = (at + 1) % 64; drift += 0.02; open.look(-0.36 + Math.sin(drift) * 0.1, 0.22 + Math.sin(drift * 0.7) * 0.05); const up = at < 26 ? 0 : at < 42 ? (at - 26) / 16 : 1 - (at - 42) / 22; if (at === 26) { n += 1; e = Float32Array.from({ length: 784 }, normals(n)); } const t = Math.round(up * 175); if (t > 0) open.show(x.map((p, i) => corrupt(p, t, e[i]))); else open.show(x); }, 160);
};
const soon = () => ("requestIdleCallback" in window ? window.requestIdleCallback(wake, { timeout: 2500 }) : setTimeout(wake, 500)); if (document.readyState === "complete") soon(); else window.addEventListener("load", soon, { once: true });

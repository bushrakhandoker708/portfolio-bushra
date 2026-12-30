import { COUNT, EARTH, energy, flies, left, middle, narrow, search, speedOf, summit, trace } from "./orbit.js";
import { FINDING, LINKS, REASONS, SAID, STEPS } from "./facts.js";
import { BENCH } from "./recorded.js";

const $ = (q, from = document) => from.querySelector(q); const $$ = (q, from = document) => [...from.querySelectorAll(q)];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)"); const root = document.documentElement; root.dataset.js = "";
const press = (list, on) => list.forEach((b) => b.setAttribute("aria-pressed", b === on));
const whole = (n) => Math.round(n).toLocaleString("en-GB"); const km = (v) => `${v.toFixed(2)} km/s`; const minus = (s) => String(s).replace("-", "−");
/** Runs `each(share)` from 0 to 1 over `ms`, or straight to the end when the visitor asked for less motion. Returns a way to stop it. */
const run = (ms, each, done = () => {}) => {
  if (calm.matches) { each(1); done(); return () => {}; }
  let id; let t0; const go = (t) => { t0 ??= t; const s = Math.min(1, (t - t0) / ms); each(s); if (s < 1) id = requestAnimationFrame(go); else done(); };
  id = requestAnimationFrame(go); return () => cancelAnimationFrame(id);
};
/** Calls `then` once, when the element first comes into view. */
const seen = (el, then, share = 0.4) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); then(); } }, { threshold: share }); o.observe(el); };

{ // The browser lays out the sections below the opening as the reader comes near. A jump needs their true heights, so it lays out all of them first.
  const all = () => $$(".chapter:not(.opening)").forEach((s) => { s.dataset.laid = ""; });
  if (window.location.hash) { all(); document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }); }
  document.addEventListener("click", (e) => { if (e.target.closest('a[href^="#"]')) all(); }, true); window.addEventListener("popstate", all); window.addEventListener("beforeprint", all);
}

{ // Chapters: the address follows the reader, and the bar turns solid under the title.
  const bar = $(".bar"); const menu = $(".menu"); const shut = () => menu.setAttribute("aria-expanded", "false");
  menu.addEventListener("click", () => menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { shut(); menu.focus(); } });
  document.addEventListener("click", (e) => { if (!e.target.closest(".bar nav") || e.target.closest("#chapters a")) shut(); });
  const focus = () => { const s = window.location.hash && document.getElementById(window.location.hash.slice(1)); if (s) $("h2, h1", s)?.focus({ preventScroll: true }); }; window.addEventListener("hashchange", focus); if (window.location.hash) focus();
  const links = new Map($$("#chapters a").map((a) => [a.hash.slice(1), a])); const order = $$(".chapter"); const inView = new Set();
  const mark = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) inView.add(e.target); else inView.delete(e.target); const at = order.findLastIndex((s) => inView.has(s)); const now = at < 0 ? null : order.slice(0, at + 1).findLast((s) => links.has(s.id))?.id; links.forEach((a, k) => (k === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }, { rootMargin: "-35% 0px -60% 0px" }); order.forEach((s) => mark.observe(s));
  new IntersectionObserver(([e]) => bar.toggleAttribute("data-solid", !e.isIntersecting), { rootMargin: "-64px 0px 0px" }).observe($(".title"));
}

{ // The opening: the program at work. Ten launches, once, and again when asked.
  const box = $(".opening"); const shots = $$(".orbits .launch", box); const lines = $$("[data-line]", box); const says = $("[data-live-says]"); const again = $("[data-again]"); const rest = says.textContent; const { launches } = search(); let timers = [];
  const light = (...n) => lines.forEach((l, i) => l.toggleAttribute("data-now", n.includes(i)));
  const end = () => { timers.forEach(clearTimeout); timers = []; box.removeAttribute("data-playing"); shots.forEach((s) => { s.removeAttribute("data-now"); s.removeAttribute("data-seen"); }); light(8); says.textContent = rest; again.textContent = "Run the search again"; };
  const play = () => {
    if (calm.matches) return end();
    box.dataset.playing = ""; shots.forEach((s) => { s.removeAttribute("data-seen"); s.removeAttribute("data-now"); }); again.textContent = "Skip to the answer"; const beat = 1150;
    launches.forEach((l, i) => timers.push(setTimeout(() => { shots.forEach((s, j) => s.toggleAttribute("data-now", j === i)); shots[i].dataset.seen = ""; light(3, 4); says.textContent = `Launch ${i + 1} of ${launches.length}: ${km(l.v)}.`; }, i * beat), setTimeout(() => { light(l.ok ? 5 : 7); says.textContent = `Launch ${i + 1} of ${launches.length}: ${km(l.v)} ${l.ok ? "escaped" : "fell back"}. ${left(l.after) === 1 ? "One speed" : `${whole(left(l.after))} speeds`} left.`; }, i * beat + 620)));
    timers.push(setTimeout(end, launches.length * beat + 500));
  };
  // Once by itself, when the page opens at the top. The button skips it.
  if (!calm.matches && window.scrollY < 80 && !window.location.hash) setTimeout(() => { if (!timers.length && window.scrollY < 200) play(); }, 1400);
  again.hidden = false; again.addEventListener("click", () => (timers.length ? end() : play()));
}

{ // A: find the slowest escape.
  const lab = $('[data-lab="escape"]'); const paths = $("[data-paths]", lab); const craft = $("[data-craft]", lab); const speed = $("#speed"); const out = $("#speed-out"); const says = $("[data-says]", lab); const bar = $("[data-open]", lab); const count = $("[data-count]", lab); const budget = $("[data-budget]", lab); const go = $("[data-launch]", lab); const mid = $("[data-middle]", lab);
  let open = [0, COUNT - 1]; let tries = 0; let stop = () => {}; let fresh = true;
  const show = () => { bar.style.left = `${(open[0] / COUNT) * 100}%`; bar.style.width = `${(left(open) / COUNT) * 100}%`; count.textContent = left(open) === 1 ? "One speed is left." : `${whole(left(open))} speeds are still possible, ${speedOf(open[0]).toFixed(2)} to ${km(speedOf(open[1]))}. ${tries < 10 ? `${10 - tries} launches left.` : "Your ten launches are used. You can go on."}`; };
  const read = () => { out.textContent = km(speedOf(+speed.value)); };
  const clear = () => { stop(); open = [0, COUNT - 1]; tries = 0; fresh = false; paths.replaceChildren(); craft.setAttribute("cx", 0); craft.setAttribute("cy", -1); speed.value = 511; read(); show(); says.textContent = "Choose a speed and launch."; budget.textContent = "Energy for each kilogram decides the outcome."; go.disabled = mid.disabled = false; };
  const launch = (at) => {
    if (fresh) clear(); stop(); speed.value = at; read(); const v = speedOf(at); const ok = flies(at); const f = trace(v, 9); const pts = f.points; const T = f.times.at(-1);
    $$(".launch", paths).forEach((p) => p.removeAttribute("data-now")); const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("class", "launch"); p.dataset.ok = ok; p.dataset.now = ""; paths.append(p); go.disabled = mid.disabled = true; says.textContent = `Launching at ${km(v)}.`;
    const before = left(open); let i = 0; tries += 1;
    stop = run(Math.min(2600, 900 + pts.length * 6), (s) => { while (i < pts.length - 1 && f.times[i] < T * s ** 1.6) i += 1; if (s === 1) i = pts.length - 1; p.setAttribute("d", `M${pts.slice(0, i + 1).map(([x, y]) => `${x.toFixed(3)} ${(-y).toFixed(3)}`).join("L")}`); craft.setAttribute("cx", pts[i][0]); craft.setAttribute("cy", -pts[i][1]); }, () => {
      const inside = at >= open[0] && at <= open[1]; open = inside ? narrow(open, at) : open; const gone = before - left(open); show(); const one = left(open) === 1; go.disabled = mid.disabled = one;
      const top = summit(v); const what = ok ? `${km(v)} escaped. Every faster speed escapes too` : `${km(v)} fell back${top < 5 ? "" : ` after climbing ${whole(top)} km`}. Every slower speed falls back too`;
      says.textContent = one ? `Found in ${tries} ${tries === 1 ? "launch" : "launches"}. ${km(speedOf(open[0]))} is the slowest of the 1,024 speeds that escapes.` : gone ? `${what}, so ${whole(gone)} ${gone === 1 ? "speed is" : "speeds are"} ruled out.` : `${what}. You already knew that, so nothing new is ruled out.`;
      const up = (v * v) / 2, down = EARTH.mu / EARTH.radius; budget.textContent = `For each kilogram: ${up.toFixed(2)} − ${down.toFixed(2)} = ${minus(energy(EARTH, v).toFixed(2))} MJ. ${ok ? "Zero or more: it never comes back." : "Below zero: gravity wins."}`;
      if (!one) { speed.value = Math.min(open[1], Math.max(open[0], at)); read(); }
    });
  };
  speed.addEventListener("input", read); go.addEventListener("click", () => launch(+speed.value)); mid.addEventListener("click", () => launch(middle(fresh ? [0, COUNT - 1] : open))); $("[data-reset]", lab).addEventListener("click", clear);
}

{ // B: both rovers drive the same number of moves at the same time.
  const lab = $('[data-lab="rover"]'); const slide = $("#move"); const out = $("#move-out"); const drive = $("[data-drive]"); const last = +slide.max; let stop = null;
  const all = ["bfs", "dijkstra"].map((k) => { const bars = $$(`[data-strip="${k}"] i`, lab); const costs = bars.map((b) => +b.style.getPropertyValue("--c")); const line = $(`[data-route="${k}"]`, lab); const at = line.getAttribute("points").split(" ").map((p) => p.split(",").map(Number)); return { k, bars, costs, line, at, rover: $(`[data-rover="${k}"]`, lab), moves: $(`[data-moves="${k}"]`), energy: $(`[data-energy="${k}"]`) }; });
  const set = (n) => { const m = Math.floor(n); out.textContent = m; slide.value = m; for (const r of all) { const i = Math.min(m, r.costs.length); const f = i < r.costs.length ? n - m : 0; const [x, y] = r.at[i]; const [u, v] = r.at[Math.min(i + 1, r.costs.length)]; const p = [x + (u - x) * f, y + (v - y) * f]; r.rover.setAttribute("transform", `translate(${p.map((q) => q.toFixed(3)).join(" ")})`); r.line.setAttribute("points", [...r.at.slice(0, i + 1), p].map((q) => q.join(",")).join(" ")); r.moves.textContent = i; r.energy.textContent = r.costs.slice(0, i).reduce((a, b) => a + b, 0); r.bars.forEach((b, j) => b.toggleAttribute("data-later", j >= i)); } };
  const halt = () => { stop?.(); stop = null; drive.textContent = "Drive both routes"; };
  drive.addEventListener("click", () => { if (stop) return halt(); drive.textContent = "Pause"; const from = +slide.value >= last ? 0 : +slide.value; let over = false; const s = run((last - from) * 170, (q) => set(from + (last - from) * q), () => { over = true; halt(); }); if (!over) stop = s; });
  slide.addEventListener("input", () => { halt(); set(+slide.value); });
}

{ // C: the missing exponent.
  const lab = $('[data-lab="energy"]'); const fast = $("#fast"); const code = $("[data-code] [data-line='1']", lab); const fix = $("[data-fix]", lab); const twice = $("[data-double]", lab); let right = false; const M = 2; const FULL = 160;
  const show = () => { const v = +fast.value; $("#fast-out").textContent = `${v} m/s`; const program = (s) => 0.5 * M * (right ? s ** 2 : s); const truth = (s) => 0.5 * M * s ** 2;
    for (const [k, e] of [["p1", program(v)], ["p2", program(2 * v)], ["f1", truth(v)], ["f2", truth(2 * v)]]) { $(`[data-bar="${k}"]`, lab).style.setProperty("--w", `${(e / FULL) * 100}%`); $(`[data-j="${k}"]`, lab).textContent = `${whole(e)} J`; }
    $('[data-times="p"]', lab).textContent = `Twice the speed, ${right ? 4 : 2} times the energy`; twice.disabled = v * 2 > +fast.max; };
  fast.addEventListener("input", show); twice.addEventListener("click", () => { fast.value = +fast.value * 2; show(); });
  fix.addEventListener("click", () => { right = !right; code.innerHTML = `    <b>return</b> 0.5 * m * v${right ? "**2" : ""}`; fix.textContent = right ? "Break it again" : "Repair the code"; show(); }); show();
}

{ // The released classifier. It is fetched only when somebody asks for it.
  const lab = $('[data-lab="reader"]'); const voices = $$("[data-say]", lab); const own = $("#own"); const read = $("[data-read]", lab); const from = $("[data-from]", lab); let model; let tools; let picked = SAID[0];
  const answer = (step, says, scores, origin) => { $("[data-step]", lab).textContent = STEPS[step][0]; $("[data-step-says]", lab).textContent = says; from.textContent = origin; $("[data-margins]", lab).replaceChildren(...scores.map(([k, v]) => { const d = document.createElement("div"); const s = document.createElement("span"); s.textContent = STEPS[k][0]; const b = document.createElement("b"); b.textContent = minus(v.toFixed(2)); d.append(s, b); return d; })); };
  const think = () => { const text = own.value.trim() || picked.text; const d = tools.diagnose(model, text, FINDING); const scores = model.allowed[FINDING].map((k) => [k, d.scores[k]]).sort((a, b) => b[1] - a[1]); answer(d.step, d.unsure ? `${REASONS[d.reason] ?? "The model itself chose to ask."} So Phi asks: ${STEPS.clarify[1]}` : STEPS[d.step][1], scores, `Worked out here in ${d.ms < 1 ? "less than a millisecond" : `${Math.round(d.ms)} ms`}`); };
  const recorded = () => { const r = BENCH[picked.id]; answer(r.step, STEPS[r.step][1], r.scores, "Recorded from the released model"); };
  voices.forEach((b) => b.addEventListener("click", () => { picked = SAID.find((s) => s.id === b.dataset.say); own.value = ""; press(voices, b); if (model) think(); else recorded(); }));
  own.addEventListener("input", () => { if (own.value.trim()) press(voices, null); else press(voices, voices.find((b) => b.dataset.say === picked.id)); if (model) think(); });
  read.addEventListener("click", async () => {
    if (model) return think(); read.disabled = true; read.textContent = "Loading the classifier";
    try { const [t, m] = await Promise.all([import("./classifier.js"), fetch("/phycode/phi-diagnose-v3.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })]); if (!t.validModel(m)) throw new Error("not a model"); tools = t; model = m; think(); read.textContent = "Read it again"; } catch { from.textContent = "The classifier didn’t load. Check your connection and try again."; read.textContent = "Try again"; }
    read.disabled = false; });
  const pipe = $("[data-pipe]"); seen(pipe, () => { pipe.dataset.run = ""; });
}

{ // Which sentences a measure counts: above the line, and below it.
  const buttons = $$("[data-measure]"); const all = $$(".dots i"); const COUNTS = { selective: [["right"], ["wrong"]], coverage: [["right", "wrong"], ["well", "needless"]], overall: [["right", "well"], ["wrong", "needless"]] };
  const show = (b) => { press(buttons, b); const [top, below] = COUNTS[b.dataset.measure]; all.forEach((d) => { d.toggleAttribute("data-below", below.includes(d.dataset.of)); d.toggleAttribute("data-out", !top.includes(d.dataset.of) && !below.includes(d.dataset.of)); }); };
  buttons.forEach((b) => b.addEventListener("click", () => show(b))); show(buttons[0]);
}

{ // Would you release it?
  const box = $("[data-decide]"); const votes = $$("[data-vote]", box); votes.forEach((b) => b.addEventListener("click", () => { press(votes, b); box.dataset.voted = b.dataset.vote; $(".stamp", box).textContent = b.dataset.vote === "yes" ? "It was tempting. I kept version 3." : "So did I. I kept version 3."; })); $("[data-ruling]").setAttribute("aria-live", "polite");
}

{ // The film comes from YouTube only after a click, and waits for the visitor to start it.
  const box = $("[data-film]"); $("[data-play]", box).addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const f = document.createElement("iframe"); f.src = `https://www.youtube-nocookie.com/embed/${LINKS.filmId}?rel=0`; f.title = "PhyCode, the film"; f.allow = "encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin"; box.replaceChildren(f); f.focus(); });
}

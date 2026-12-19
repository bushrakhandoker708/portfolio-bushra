import { APP, partAt, stepAfter } from "../data/wayletter.js";

/*
 * Two recordings made at the same moment, one of the phone and one of the tablet. They run on one clock and
 * stop wherever the app was waiting for a finger. The visitor's tap lets them go on to the next one.
 */
export function duo(box, calm) {
  const $ = (q) => box.querySelector(q); const films = { phone: $(".phone video"), tablet: $(".tablet video") }; const rings = { phone: $(".phone .ring"), tablet: $(".tablet .ring") }; const says = $("[data-app-says]"); const toggle = $("[data-all]"); const again = $("[data-over]"); const parts = [...box.querySelectorAll("[data-part-at]")];
  const lead = films.phone; let step = 0; let through = false; let going = false; let wanted = null; let frame = 0; const end = APP.end;
  const load = (v) => (v.readyState >= 2 ? Promise.resolve() : new Promise((f) => { v.addEventListener("canplay", f, { once: true }); v.addEventListener("error", f, { once: true }); v.preload = "auto"; if (v.networkState !== 2) v.load(); }));
  const seek = (v, t) => new Promise((f) => { if (Math.abs(v.currentTime - t) < 0.02) { f(); return; } v.addEventListener("seeked", f, { once: true }); v.currentTime = t; });
  function wait() {
    const s = APP.steps[step]; box.dataset.active = s ? s.on : "phone"; for (const [id, r] of Object.entries(rings)) { const here = s && s.on === id; r.hidden = !here; if (here) { r.style.left = `${s.x * 100}%`; r.style.top = `${s.y * 100}%`; r.setAttribute("aria-label", s.ask); } }
    says.textContent = s ? s.ask : APP.done; paint();
  }
  function paint() { const i = partAt(lead.currentTime || 0); parts.forEach((b, k) => (k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); toggle.textContent = going && through ? "Pause" : "Play it all"; toggle.setAttribute("aria-pressed", String(going && through)); again.hidden = !lead.currentTime; box.toggleAttribute("data-going", going); }
  function stop() { going = false; cancelAnimationFrame(frame); for (const v of Object.values(films)) v.pause(); }
  function watch() {
    if (!going) return; const t = lead.currentTime; const s = APP.steps[step]; const drift = films.tablet.currentTime - t; if (Math.abs(drift) > 0.25) films.tablet.currentTime = t; // one clock
    if (t >= end || lead.ended) { stop(); through = false; step = APP.steps.length; wait(); return; }
    if (s && t >= s.t) { if (!through) { stop(); wait(); return; } box.dataset.active = s.on; says.textContent = s.then; step += 1; } paint(); frame = requestAnimationFrame(watch);
  }
  async function run(from) {
    const mine = {}; wanted = mine; stop(); box.dataset.loading = ""; await Promise.all(Object.values(films).map(load)); if (wanted !== mine) return; if (lead.error || films.tablet.error) { says.textContent = "The recording didn’t load. The pictures below show the same steps."; delete box.dataset.loading; return; }
    if (from !== undefined) await Promise.all(Object.values(films).map((v) => seek(v, from))); if (wanted !== mine) return; delete box.dataset.loading; box.dataset.playing = ""; going = true; await Promise.all(Object.values(films).map((v) => v.play().catch(() => {}))); if (wanted !== mine) return; cancelAnimationFrame(frame); frame = requestAnimationFrame(watch); paint();
  }
  const tap = () => { const s = APP.steps[step]; if (!s || going) return; for (const r of Object.values(rings)) r.hidden = true; says.textContent = s.then; box.dataset.active = s.follow ?? s.on; box.querySelector(".devices").scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }); step += 1; through = false; run(box.dataset.playing === undefined ? s.t : undefined); };
  for (const [id, r] of Object.entries(rings)) { r.addEventListener("click", tap); films[id].parentElement.addEventListener("click", (e) => { if (e.target === films[id] && APP.steps[step]?.on === id) tap(); }); }
  const to = (t, all = through) => { through = all; step = stepAfter(t); for (const r of Object.values(rings)) r.hidden = true; const s = APP.steps[step]; box.dataset.active = s?.on ?? "phone"; run(t); };
  toggle.addEventListener("click", () => { if (going && through) { stop(); through = false; says.textContent = "Paused."; paint(); return; } through = true; for (const r of Object.values(rings)) r.hidden = true; if (step >= APP.steps.length) to(APP.steps[0].t, true); else run(box.dataset.playing === undefined ? APP.steps[0].t : undefined); });
  again.addEventListener("click", () => { wanted = null; stop(); through = false; step = 0; for (const v of Object.values(films)) v.currentTime = APP.steps[0].t; wait(); rings.phone.focus({ preventScroll: true }); }); parts.forEach((b) => b.addEventListener("click", () => to(Number(b.dataset.partAt))));
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && going) { stop(); through = false; wanted = null; says.textContent = "Paused while you were away."; step = stepAfter(lead.currentTime); toggle.textContent = "Play it all"; paint(); } }).observe(box);
  wait(); return { to: (t) => to(t, true), tap, get step() { return step; }, films };
}

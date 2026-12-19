import { able } from "../universe/lib/able.js";
import runs from "../data/relevia/runs.json";
import { act, expired, start } from "../data/relevia/privacy.js";
import { corners, trips } from "../data/relevia/system.js";
import { count, place, reading, rules } from "./field.js";

const $ = (q, from = document) => from.querySelector(q); const $$ = (q, from = document) => [...from.querySelectorAll(q)];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)"); const root = document.documentElement; root.dataset.js = "";
/** A row of buttons of which one is chosen. */
const chosen = (box, pick) => $$("button", box).forEach((b) => b.addEventListener("click", () => { $$("button", box).forEach((x) => x.setAttribute("aria-pressed", x === b)); pick(b.dataset.id, b); }));

{ // Chapters: the address follows the reader, and Back returns to the chapter before.
  const bar = $(".bar"); const menu = $(".menu"); const shut = () => { menu.setAttribute("aria-expanded", "false"); };
  menu.addEventListener("click", () => menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { shut(); menu.focus(); } });
  document.addEventListener("click", (e) => { if (!e.target.closest(".bar nav")) shut(); const a = e.target.closest('a[href^="#"]'); if (!a) return; shut(); $("dialog").close(); });
  const focus = () => { const s = window.location.hash && document.getElementById(window.location.hash.slice(1)); if (s) $("h2, h1", s)?.focus({ preventScroll: true }); }; window.addEventListener("hashchange", focus); if (window.location.hash) focus();
  const links = new Map($$("#chapters a").map((a) => [a.hash.slice(1), a])); const seen = new Set();
  const mark = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) seen.add(e.target.id); else seen.delete(e.target.id); const now = [...links.keys()].filter((k) => seen.has(k)).at(-1); links.forEach((a, k) => (k === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }, { rootMargin: "-35% 0px -60% 0px" }); $$(".chapter").forEach((s) => mark.observe(s));
  new IntersectionObserver(([e]) => { bar.toggleAttribute("data-solid", !e.isIntersecting); }, { rootMargin: "-64px 0px 0px" }).observe($(".title"));
}

let live = null;
{ // The letter, and the park that comes to life once everything else is there.
  const letter = $("dialog.letter"); const seal = $(".seal"); let wait;
  seal.addEventListener("click", () => { live?.open(true); clearTimeout(wait); wait = setTimeout(() => { if (!letter.open) letter.showModal(); $("#letter-says").focus(); }, live && !calm.matches ? 1500 : 0); });
  letter.addEventListener("close", () => { clearTimeout(wait); live?.open(false); }); $(".shut").addEventListener("click", () => letter.close()); letter.addEventListener("click", (e) => { if (e.target === letter) letter.close(); });
  /** Puts the button over the letter: where the living park says it is, or where it is in the picture. */
  const IN = { wide: [71.1, 58.2, 79, 66.6, 16 / 9], tall: [62.8, 33.8, 80.7, 39.4, 1 / 2] };
  const seat = () => {
    const { clientWidth: w, clientHeight: h } = $(".scene"); let q;
    if (root.dataset.park) q = live?.letter(); else { const [a, b, c, d, r] = IN[h >= w ? "tall" : "wide"]; const iw = Math.max(w, h * r); const ih = iw / r; const X = (v) => (((v / 100) * iw - (iw - w) / 2) / w) * 100; const Y = (v) => (((v / 100) * ih - (ih - h) / 2) / h) * 100; q = [X(a), Y(b), X(c), Y(d)]; }
    if (q) Object.assign(seal.style, { left: `${(q[0] + q[2]) / 2}%`, top: `${(q[1] + q[3]) / 2}%`, width: `max(64px, ${q[2] - q[0]}%)`, height: `max(48px, ${q[3] - q[1]}%)` });
  };
  seat(); window.addEventListener("resize", () => requestAnimationFrame(seat));
  const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
  const wake = async () => {
    const r = $(".scene").getBoundingClientRect(); if (r.bottom < 0) { near.observe($(".scene")); return; }
    if (!able() || navigator.connection?.saveData || calm.matches) return;
    $("picture").after(canvas);
    try { const { park } = await import("./park.js"); live = await park(canvas, { small: window.innerWidth < 800 || window.matchMedia("(pointer: coarse)").matches, onReady() { root.dataset.park = "live"; } }); window.park = live; seat(); } catch (e) { console.warn(e); canvas.remove(); }
  };
  const soon = () => (window.location.hash ? setTimeout(wake, 1800) : "requestIdleCallback" in window ? window.requestIdleCallback(wake, { timeout: 2500 }) : setTimeout(wake, 600));
  // Only when the opening is on screen: somebody who arrives in the middle does not pay for the park.
  const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.unobserve(e.target); if (document.readyState === "complete") soon(); else window.addEventListener("load", soon, { once: true }); }); near.observe($(".scene"));
}

{ // The experiment: the same 120 replies, put in order in four ways.
  const box = $("[data-field]"); const svg = $(".field", box); const dots = $$(".dots g", svg); const data = { ...runs, rates: JSON.parse(box.dataset.rates) }; const one = $("#one"); let view = "all"; let subject = ""; let width = 0;
  const NOTE = { all: "Each situation has the same place on both sides.", categories: "Ten situations in each row, cut-off replies first.", limit: "Each band holds 60 replies, and the scale counts them. The line under each band is the 95% interval for the share cut off.", length: "Each disc is one reply, stacked in steps of five tokens. Replies right of the line stopped at the limit, so their natural length is unknown." };
  const lay = () => {
    const w = Math.round(svg.clientWidth); if (!w) return; width = w; const l = place(view, data, w); svg.setAttribute("viewBox", `0 0 ${w} ${Math.round(l.h)}`); svg.style.height = `${Math.round(l.h)}px`; $(".rules", svg).innerHTML = rules(l);
    dots.forEach((g, i) => { const d = l.dots[i]; g.style.transform = `translate(${d.x.toFixed(1)}px,${d.y.toFixed(1)}px) scale(${(d.r / 10).toFixed(3)})`; g.style.transitionDelay = box.dataset.moving ? `${(i % 60) * 5}ms` : "0ms"; });
  };
  const tell = () => { $("#field-says").textContent = reading(view, data, subject); $("[data-view-note]").textContent = NOTE[view]; dots.forEach((g, i) => g.toggleAttribute("data-dim", Boolean(subject) && data.pairs[i % 60].category !== subject)); };
  chosen($('[data-choice="view"]', box), (id) => { view = id; box.dataset.moving = "yes"; lay(); tell(); });
  $("[data-subject]", box).addEventListener("change", (e) => { subject = e.target.value; tell(); });
  const follow = (n) => {
    dots.forEach((g, i) => g.toggleAttribute("data-on", n >= 0 && i % 60 === n)); if (n < 0) { $("#one-says").textContent = "Move the slider, or point at a reply, to find the same situation under both prompts."; return; }
    const p = data.pairs[n]; const say = (q) => (q.hit ? `cut off at ${q.tokens} tokens` : `${q.tokens} tokens`); $("#one-says").textContent = `Situation ${Number(p.id)}, ${data.categories[p.category].toLowerCase()}. Minimal prompt: ${say(p.A)}. Developed prompt: ${say(p.B)}.`;
  };
  one.addEventListener("input", () => follow(Number(one.value) - 1));
  svg.addEventListener("pointermove", (e) => { const r = svg.getBoundingClientRect(); const l = place(view, data, width); let best = -1; let near = 18; l.dots.forEach((d, i) => { const q = Math.hypot(d.x - (e.clientX - r.left), d.y - (e.clientY - r.top)); if (q < near) { near = q; best = i % 60; } }); if (best >= 0) { one.value = best + 1; follow(best); } });
  lay(); new ResizeObserver(() => { if (Math.round(svg.clientWidth) !== width) { delete box.dataset.moving; lay(); } }).observe(svg); window.relevia = { count, data };
}

{ // The pilot: one measure at a time, in words.
  const box = $("[data-pilot]"); const rows = $$(".ci", box); const texts = JSON.parse(box.dataset.says);
  rows.forEach((b) => b.addEventListener("click", () => { rows.forEach((x) => x.setAttribute("aria-pressed", x === b)); $("[data-pilot-says]").textContent = texts[b.dataset.id]; }));
}

{ // The application: choose a part, or follow a message.
  const box = $("[data-system]"); const map = $(".map", box); const pulse = $(".pulse", box); const sent = $("[data-sent]"); let run = 0;
  const show = (id) => { $$("[data-part]", box).forEach((b) => b.setAttribute("aria-pressed", b.dataset.part === id)); $$("[data-about]", box).forEach((a) => { a.hidden = a.dataset.about !== id; }); };
  const clear = () => { run += 1; pulse.hidden = true; $$("[data-on]", map).forEach((x) => x.removeAttribute("data-on")); };
  $$("[data-part]", box).forEach((b) => b.addEventListener("click", () => { clear(); $$('[data-choice="trip"] button').forEach((x) => x.setAttribute("aria-pressed", "false")); show(b.dataset.part); }));
  const X = (c) => `${((c + 0.66) / 3.16) * 100}%`; const Y = (r) => `${((r + 0.5) / 8) * 100}%`;
  chosen($('[data-choice="trip"]', box), async (id) => {
    clear(); show("urgent"); const mine = run; const t = trips.find((x) => x.id === id); sent.textContent = `“${t.text}”`; if (/left out/.test(t.text)) sent.textContent = t.text;
    const on = (a, b) => { $(`[data-part="${b}"]`, map).dataset.on = ""; const l = $(`[data-link="${a}-${b}"]`, map) ?? $(`[data-link="${b}-${a}"]`, map); if (l) l.dataset.on = ""; };
    $(`[data-part="${t.route[0]}"]`, map).dataset.on = "";
    for (let i = 1; i < t.route.length; i += 1) {
      const [a, b] = [t.route[i - 1], t.route[i]];
      if (!calm.matches) { pulse.hidden = false; const path = corners(a, b); const steps = path.slice(1).map(([c, r], k) => Math.hypot(c - path[k][0], (r - path[k][1]) * 0.7)); const all = steps.reduce((x, y) => x + y, 0); let at = 0; const frames = path.map(([c, r], k) => { at += k ? steps[k - 1] : 0; return { left: X(c), top: Y(r), offset: at / all }; }); await pulse.animate(frames, { duration: 260 + all * 170, easing: "ease-in-out", fill: "forwards" }).finished; await new Promise((f) => { setTimeout(f, 120); }); if (mine !== run) return; }
      on(a, b);
    }
    pulse.hidden = true; sent.textContent = `${sent.textContent} ${t.end}`;
    show(id === "ordinary" ? "checks" : id === "loading" ? "written" : "fixed");
  });
}

{ // The storage rules, on made-up messages and an ordinary variable.
  const box = $("[data-memory]"); let s = start(); let n = 0; const WORDS = ["I have an exam on Monday", "I revised for an hour today", "My friend brought me tea", "I might go for a walk"];
  const li = (text, mark) => { const e = document.createElement("li"); e.textContent = text; if (mark) e.dataset.mark = mark; return e; }; const empty = () => { const e = li("Empty"); e.className = "none"; return e; };
  const draw = () => {
    const rows = s.rows.slice(-4).map((r) => li(r.hush ? "A sensitive message" : r.text, r.hush ? "hush" : "")); $("[data-rows]", box).replaceChildren(...(rows.length ? rows : [empty()]));
    const saved = s.saved.filter((c) => c.rows.length).map((c) => li(`${c.id === s.id ? "This chat" : "An earlier chat"}, ${c.rows.length} ${c.rows.length === 1 ? "message" : "messages"}${expired(s, c) ? ", expired" : ""}`, expired(s, c) ? "old" : "")); $("[data-saved]", box).replaceChildren(...(saved.length ? saved : [empty()]));
    $("[data-memory-says]", box).textContent = s.note; const b = $('[data-do="save"]', box); b.setAttribute("aria-pressed", s.saving); b.textContent = s.saving ? "Stop saving this chat" : "Save this chat";
  };
  $$("[data-do]", box).forEach((b) => b.addEventListener("click", () => { const k = b.dataset.do; if (k === "say") { s = act.say(s, WORDS[n % WORDS.length]); n += 1; } else if (k === "save") s = act.save(s, !s.saving); else s = act[k](s); draw(); }));
}

{ const box = $("[data-detector]"); chosen($('[data-choice="detector"]', box), (id) => { $("[data-marks]", box).innerHTML = $(`template[data-for="${id}"]`, box).innerHTML; }); }
{ const box = $("[data-gap]"); chosen($('[data-choice="standby"]', box), (id) => { $$("[data-standby]", box).forEach((x) => { x.hidden = x.dataset.standby !== id; }); }); }

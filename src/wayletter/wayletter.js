import { able } from "../universe/lib/able.js";
import { CASES, CITIES, JOURNEYS, LAYERS, POST, RECORDED, STAMPS, chapterAt, clock, may, readPage, refuse, shown, toMinutes } from "../data/wayletter.js";

import { journey } from "./journey.js";
import { duo } from "./duo.js";

const $ = (q, from = document) => from.querySelector(q); const $$ = (q, from = document) => [...from.querySelectorAll(q)];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; const root = document.documentElement; root.dataset.js = "";
/** A row of buttons of which one is chosen. */
const press = (box, id) => $$("button", box).forEach((x) => x.setAttribute("aria-pressed", x.dataset.id === String(id)));
const chosen = (name, pick) => { const box = $(`[data-choice="${name}"]`); $$("button", box).forEach((b) => b.addEventListener("click", () => { press(box, b.dataset.id); pick(b.dataset.id); })); return (id) => press(box, id); };
const live = {}; const letters = Object.values(CITIES).flatMap((c) => c.events);

{ // Chapters: the address follows the reader, and Back returns to the chapter before.
  const bar = $(".bar"); const menu = $(".menu"); const shut = () => { menu.setAttribute("aria-expanded", "false"); };
  menu.addEventListener("click", () => menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { shut(); menu.focus(); } });
  document.addEventListener("click", (e) => { if (!e.target.closest(".bar nav") || e.target.closest("#chapters a")) shut(); });
  const focus = () => { const s = window.location.hash && document.getElementById(window.location.hash.slice(1)); if (s) $("h2, h1", s)?.focus({ preventScroll: true }); }; window.addEventListener("hashchange", focus); if (window.location.hash) focus();
  const links = new Map($$("#chapters a").map((a) => [a.hash.slice(1), a])); const seen = new Set();
  const mark = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) seen.add(e.target.id); else seen.delete(e.target.id); const now = [...links.keys()].filter((k) => seen.has(k)).at(-1); links.forEach((a, k) => (k === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }, { rootMargin: "-35% 0px -60% 0px" }); $$(".chapter").forEach((s) => mark.observe(s));
  new IntersectionObserver(([e]) => { bar.toggleAttribute("data-solid", !e.isIntersecting); }, { rootMargin: "-64px 0px 0px" }).observe($(".title"));
  // A link into something folded away unfolds it first.
  const unfold = () => { const t = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null; const d = t?.closest("details"); if (d && !d.open) { d.open = true; t.scrollIntoView(); } }; window.addEventListener("hashchange", unfold); unfold();
}

/* The city. */
const city = (() => {
  const closed = $("[data-city-closed]"); const open = $("[data-city-open]"); const tools = $("[data-after-open]"); const says = $("[data-city-says]"); const list = $("[data-events]"); const more = $("[data-event-more]"); let place = "bath"; let kind = "All"; let on = false;
  open.hidden = true;
  const pick = (id) => {
    const e = CITIES[place].events.find((x) => x.id === id); $$("[data-event]", list).forEach((b) => b.setAttribute("aria-pressed", b.dataset.event === id)); live.city?.choose(id ?? null); more.hidden = !e; if (!e) return;
    more.innerHTML = `<p class="doors"><a class="main" href="#letter">Write a letter about it</a></p>`; $("a", more).addEventListener("click", () => letter.about(e.id));
  };
  const paint = () => { const events = shown(place, kind); list.innerHTML = events.map((e) => `<li><button type="button" data-event="${e.id}" aria-pressed="false"><b>${e.title}</b><small>${e.day}, ${e.time}. ${e.venue}</small></button></li>`).join(""); $$("[data-event]", list).forEach((b) => b.addEventListener("click", () => pick(b.dataset.event))); const n = ["Nothing", "One thing is", "Two things are", "Three things are"][events.length]; says.textContent = `${n} on in ${CITIES[place].name} this week${kind === "All" ? "" : ` under ${kind}`}.`; more.hidden = true; };
  const opened = () => { closed.hidden = true; open.hidden = false; tools.hidden = false; paint(); };
  const start = () => { if (on) return; on = true; $("[data-open-city]").disabled = true; $(".says", closed).textContent = "The seal gives. The city is folded inside."; if (live.city) { live.city.start(); $('[data-stage="city"] canvas').focus({ preventScroll: true }); } else opened(); };
  $("[data-open-city]").addEventListener("click", start); chosen("place", (id) => { place = id; live.city?.city(id); paint(); }); chosen("kind", (id) => { kind = id; live.city?.filter(id); live.city?.choose(null); paint(); });
  return { start, opened, pick, get on() { return on; } };
})();

/* The opening and the recording. Both work without WebGL, and nothing of the recording is fetched before the first tap. */
live.journey = journey($(".tale"), calm); live.duo = duo($("[data-duo]"), calm); $$("[data-use]").forEach((a) => a.addEventListener("click", () => live.duo.to(Number(a.dataset.use))));

/* A search, as a letter carried from step to step. */
{
  const box = $("[data-search]"); const stops = $$("[data-stop]", box); const pulse = $(".pulse", box); const post = $("[data-post]"); const says = $("[data-case-says]"); const sure = $("[data-case-sure]"); let now = "found"; let frame = 0;
  const detail = (i) => { $$("[data-detail]", box).forEach((x) => x.toggleAttribute("data-on", Number(x.dataset.detail) === i)); stops.forEach((s, k) => $("button", s).setAttribute("aria-pressed", k === i)); }; stops.forEach((s, i) => $("button", s).addEventListener("click", () => detail(i)));
  const result = () => { const c = CASES[now]; stops.forEach((s, i) => { s.toggleAttribute("data-lit", i <= c.far && i !== c.stop); s.toggleAttribute("data-stopped", i === c.stop); s.toggleAttribute("data-away", i > c.far); }); says.textContent = c.says; sure.textContent = c.sure; };
  const middle = (i) => { const r = stops[i].getBoundingClientRect(); const p = post.getBoundingClientRect(); return [r.left - p.left + r.width / 2, r.top - p.top + r.height / 2]; };
  function run() {
    cancelAnimationFrame(frame); const c = CASES[now]; const back = c.stop === undefined || c.stop === 2 || c.stop > 3; const end = c.stop === 2 ? 2 : 0; const way = [...Array(c.far + 1).keys()]; if (back) for (let i = c.far - 1; i >= end; i -= 1) way.push(i);
    if (calm) { result(); return; } stops.forEach((s) => { s.removeAttribute("data-lit"); s.removeAttribute("data-stopped"); s.removeAttribute("data-away"); }); says.textContent = "On its way."; sure.textContent = ""; const at = way.map(middle); const from = performance.now(); const LEG = 420; pulse.style.opacity = 1;
    const go = (t) => { const x = Math.max(0, t - from) / LEG; const i = Math.min(way.length - 1, Math.floor(x)); if (i >= way.length - 1) { pulse.style.opacity = 0; result(); return; } const f = x - i; const e = f * f * (3 - 2 * f); pulse.style.transform = `translate(${at[i][0] + (at[i + 1][0] - at[i][0]) * e}px, ${at[i][1] + (at[i + 1][1] - at[i][1]) * e}px)`; pulse.toggleAttribute("data-back", i >= c.far); stops[way[i]].toggleAttribute("data-lit", true); frame = requestAnimationFrame(go); }; frame = requestAnimationFrame(go);
  }
  chosen("case", (id) => { now = id; detail(CASES[id].stop ?? 4); run(); }); $("[data-run]").addEventListener("click", run); result();
  const form = $("[data-checker]"); const check = () => { const bad = refuse(form.city.value, form.words.value); $("[data-check-says]").textContent = bad ? `Stopped. ${bad === "city" ? "A city starts with a letter and holds only letters, spaces, dots, hyphens and apostrophes." : "The words hold a sign the server doesn’t accept, or there are over 100 of them."}`.replace("there are over 100 of them", "they are longer than 100 characters") : "This search may go on."; }; form.addEventListener("input", check); form.addEventListener("submit", (e) => { e.preventDefault(); check(); });
}

/* The ticket with two times. */
(() => {
  const box = $("[data-plan]"); const ticket = $("[data-ticket]"); const says = $("[data-plan-says]"); const save = $('[data-do="save"]'); const plan = $('[data-do="plan"]'); const time = $("[data-time]"); const hand = $("[data-hand]"); const notice = $("[data-notice]"); const at = (n) => $(`[data-at="${n}"]`, box); const FROM = 540; const LONG = 240; const pos = (el, m) => { el.style.setProperty("--at", Math.min(100, Math.max(0, ((m - FROM) / LONG) * 100))); el.toggleAttribute("data-off", m < FROM || m > FROM + LONG); };
  const s = {}; const fresh = () => Object.assign(s, { saved: true, planned: true, mine: toMinutes(RECORDED.mine), lead: 15, now: 570 }); fresh(); let rang = false; const leadSays = { 15: "15 minutes", 60: "one hour", 1440: "one day" };
  function paint() {
    const bell = s.mine - s.lead; const official = toMinutes(RECORDED.official); ticket.dataset.state = s.planned ? "plan" : s.saved ? "saved" : "none"; save.setAttribute("aria-pressed", s.saved); save.textContent = s.saved ? "Saved" : "Save it"; plan.setAttribute("aria-pressed", s.planned); plan.textContent = s.planned ? "In My Plans" : "Add to My Plans"; $("[data-times]").hidden = !s.planned; $("[data-mine] b").textContent = clock(s.mine);
    $("b", at("bell")).textContent = clock(bell); $("b", at("mine")).textContent = clock(s.mine); pos(at("official"), official); pos(at("mine"), s.mine); pos(at("bell"), bell); for (const n of ["bell", "mine"]) if (!s.planned) at(n).toggleAttribute("data-off", true); $("[data-now]").style.setProperty("--at", ((s.now - FROM) / LONG) * 100); hand.value = s.now; $("[data-clock]").textContent = clock(s.now);
    const ring = s.planned && s.lead < 1440 && s.now >= bell && s.now < s.mine; notice.hidden = !ring; if (ring) $("[data-notice-time]").textContent = `Today at ${clock(s.mine)}`; rang = ring;
    says.textContent = !s.saved && !s.planned ? "Neither saved nor planned. The listing is all that is left." : !s.planned ? "Saved, like a bookmark. There is no time and no reminder." : s.lead === 1440 ? `A plan for ${clock(s.mine)}. The reminder is aimed at the same time the day before.` : ring ? `The reminder has come. There are ${s.mine - s.now} minutes left.` : s.now >= s.mine ? "Your time has passed. A reminder that hasn’t come by now never will." : `A plan for ${clock(s.mine)}, with a reminder ${leadSays[s.lead]} before. It is aimed at ${clock(bell)}.`;
  }
  save.addEventListener("click", () => { s.saved = !s.saved; paint(); }); plan.addEventListener("click", () => { s.planned = !s.planned; paint(); }); time.addEventListener("input", () => { if (time.value) { s.mine = toMinutes(time.value); paint(); } }); hand.addEventListener("input", () => { s.now = Number(hand.value); paint(); }); const tell = chosen("lead", (id) => { s.lead = Number(id); paint(); });
  $('[data-do="reset"]').addEventListener("click", () => { fresh(); time.value = RECORDED.mine; tell(15); paint(); }); paint(); return { get rang() { return rang; } };
})();

/* The letter. The same steps run with or without the three-dimensional desk. */
const letter = (() => {
  const box = $("[data-letter]"); const says = $("[data-letter-says]"); const next = $("[data-next]"); const again = $("[data-again]"); const swap = $("[data-swap]"); const write = $("[data-write]"); const answer = $("[data-answer]"); const words = $("[data-words]"); const invite = $("[data-invite]"); const side = $("[data-side]"); const onward = $("[data-onward]"); let at = 0; let busy = false; let rsvp = null; let who = "sender"; let added = false;
  const event = () => letters.find((e) => e.id === invite.value);
  const STEPS = [["Write something to a friend. It stays in this page.", "Fold the letter"], ["Folded in three. It is ready for its envelope.", "Put it in and seal it"], ["Sealed. From here on nobody can change the words, not even you.", "Send it"], ["It has arrived. You are your friend now, and this is their desk.", "Open the letter"], ["", ""], ["", "Add it to My Plans"]];
  const desk = { sender: "Your desk", recipient: "Your friend’s desk" };
  const halves = { going: ["You said yes, and the ticket was torn in two. This half is yours.", "The answer has come back. This is the sender’s half of the ticket."], maybe: ["You said maybe. The sender can see it.", "The answer has come back. It is a maybe."], declined: ["You said you can’t go. The sender can see it.", "The answer has come back. Your friend can’t go."] };
  function paint() {
    $$("[data-steps] li", box).forEach((li, i) => { li.toggleAttribute("data-done", i < (busy ? at + 1 : [0, 2, 3, 4, 5, 5][at]) || (i === 5 && Boolean(rsvp))); if (i === (busy ? at + 1 : [0, 2, 3, 4, 5, 5][at])) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); }); write.hidden = at > 0; answer.hidden = at !== 4 || busy; again.hidden = at === 0; swap.hidden = at !== 5; side.textContent = desk[who]; swap.textContent = who === "recipient" ? "See the sender’s half" : "See your friend’s half"; const e = event();
    says.textContent = at === 4 ? `Your friend reads: “${words.value.trim()}” It comes with an invitation to ${e.title.replace(/^A /, "a ")}.` : at === 5 ? (added ? `It is in My Plans for ${e.day} at ${e.time}, with a reminder an hour before.` : halves[rsvp][who === "recipient" ? 0 : 1]) : STEPS[at][0]; next.textContent = STEPS[at][1]; onward.hidden = at === 4 || (at === 5 && (rsvp !== "going" || added));
  }
  async function forward() {
    if (busy || (at > 3 && at !== 5)) return; if (at === 5) { if (rsvp === "going" && !added) { added = true; paint(); } return; }
    busy = true; paint(); next.disabled = true; says.textContent = ["Bottom first, then the top.", "In it goes. Now the wax.", `Over the roofs of ${event().city}.`, "The seal gives, and the letter comes out."][at]; const s = live.letter; if (at === 2) who = "recipient"; if (s) await [s.fold, s.seal, s.send, s.open][at](); at += 1; busy = false; next.disabled = false; paint();
  }
  next.addEventListener("click", forward);
  const reply = (id) => { if (at !== 4 || busy) return; rsvp = id; at = 5; live.letter?.answer(id); paint(); (onward.hidden ? swap : next).focus({ preventScroll: true }); }; $$("[data-rsvp]", box).forEach((b) => b.addEventListener("click", () => reply(b.dataset.rsvp)));
  const restart = () => { if (busy) return; at = 0; rsvp = null; who = "sender"; added = false; live.letter?.reset(); paint(); }; again.addEventListener("click", restart); swap.addEventListener("click", () => { if (busy) return; who = live.letter?.swap(rsvp) ?? (who === "sender" ? "recipient" : "sender"); paint(); });
  const tell = () => live.letter?.write({ words: words.value, event: event() }); words.addEventListener("input", tell); invite.addEventListener("change", tell); let paper = "celestial"; chosen("paper", (id) => { paper = id; live.letter?.paper(id); }); paint();
  return { forward, reply, ready() { tell(); if (paper !== "celestial") live.letter.paper(paper); }, about(id) { if (at > 0) restart(); invite.value = id; tell(); } };
})();

/* After sending: seven messages. */
{
  const box = $("[data-sequence]"); let at = 0; let timer = 0; const play = $("[data-play]"); const marks = $$("[data-message]", box); const halt = () => { clearInterval(timer); timer = 0; play.textContent = "Play"; play.setAttribute("aria-pressed", "false"); };
  const show = (i) => { at = (i + POST.length) % POST.length; marks.forEach((m, k) => m.toggleAttribute("data-on", k === at)); $$("[data-line]", box).forEach((m, k) => m.toggleAttribute("data-on", k === at)); }; show(0);
  marks.forEach((m, i) => m.addEventListener("click", () => { halt(); show(i); })); $("[data-prev]").addEventListener("click", () => { halt(); show(at - 1); }); $("[data-step]").addEventListener("click", () => { halt(); show(at + 1); });
  play.addEventListener("click", () => { if (timer) { halt(); return; } if (at === POST.length - 1) show(0); play.textContent = "Pause"; play.setAttribute("aria-pressed", "true"); timer = setInterval(() => { if (at === POST.length - 1) halt(); else show(at + 1); }, 4200); });
  let who = "recipient"; let what = "answer"; const rule = () => { const r = may(who, what); const b = document.createElement("b"); b.className = r.ok ? "yes" : "no"; b.textContent = r.ok ? "Allowed." : "Refused."; $("[data-ruling]").replaceChildren(b, ` ${r.why}`); $("[data-rules] .code code").textContent = r.rule; }; chosen("who", (id) => { who = id; rule(); }); chosen("what", (id) => { what = id; rule(); }); rule();
}

/* The passport. What the visitor arranges is kept in this browser and nowhere else. */
const passport = (() => {
  const KEY = "wayletter-page"; const FIRST = [{ id: "plans_1", x: 180, y: 190, r: -8 }, { id: "letter_1", x: 800, y: 420, r: 7 }, { id: "kept_music", x: 270, y: 800, r: 4 }]; const says = $("[data-pass-says]"); const how = $("[data-pass-how]"); const acts = $("[data-stamp-acts]"); const on = (q) => $(q, acts); const turn = $$("[data-turn]"); let mine = FIRST; let one = null; try { const raw = window.localStorage.getItem(KEY); if (raw) mine = readPage(JSON.parse(raw)); } catch { /* a page that can’t be read is simply a new one */ }
  const keep = (list) => { mine = readPage(list); try { window.localStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* not allowed to keep it: it stays until the page closes */ } $("[data-clear]").hidden = !mine.length || live.passport?.spread !== 1; if (!mine.some((m) => m.id === one)) chosenOne(one, false, live.passport?.spread); };
  function chosenOne(id, kept, spread) { one = id; const m = STAMPS.find((x) => x.id === id); acts.hidden = !m; if (!m) return; says.textContent = m.name; how.textContent = `${m.how}${kept && spread === 1 ? " Drag it, or use the arrow keys." : ""}`; on("[data-keep]").hidden = kept; for (const q of ["[data-tilt='-10']", "[data-tilt='10']", "[data-off]"]) on(q).hidden = !(kept && spread === 1); }
  const turned = (n) => { one = null; acts.hidden = true; turn[0].hidden = n === 0; turn[1].hidden = n === 4; turn[0].textContent = n === 1 ? "Close it" : "Page back"; turn[1].textContent = n ? "Next page" : "Open the passport"; says.textContent = n === 0 ? "Click the passport to open it." : n === 1 ? (mine.length ? "Your own page. Drag the stamps where you like." : "Your own page is empty.") : "Click a stamp to see how it is earned."; how.textContent = n === 1 ? "Find more stamps on the next pages." : ""; $("[data-clear]").hidden = n !== 1 || !mine.length; }; turned(0);
  turn.forEach((b) => b.addEventListener("click", () => live.passport?.turn(Number(b.dataset.turn)))); on("[data-keep]").addEventListener("click", () => live.passport.keep(one)); $$("[data-tilt]", acts).forEach((b) => b.addEventListener("click", () => live.passport.tilt(Number(b.dataset.tilt)))); on("[data-off]").addEventListener("click", () => { live.passport.off(); turned(1); }); $("[data-clear]").addEventListener("click", () => { keep([]); live.passport.page([]); turned(1); });
  return { on: { turned, chosen: chosenOne, changed: keep }, ready() { live.passport.page(mine); }, get mine() { return mine; } };
})();

/* Layers and documents. */
{
  const box = $("[data-layers]"); const about = $("[data-about]"); const parts = LAYERS.flatMap((l) => l.parts.map(([id, name, file]) => ({ id, name, file, layer: l }))); const buttons = $$("[data-part]", box);
  const open = (id) => { const p = parts.find((x) => x.id === id); buttons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.part === id)); const h = document.createElement("h3"); h.textContent = p.name; const t = document.createElement("p"); t.className = "aside"; t.textContent = p.layer.text; const n = document.createElement("p"); n.className = "note"; const c = document.createElement("code"); c.className = "path"; c.textContent = p.file.replace("app/src/main/java/com/example/wayletter/", ""); n.append(c); about.replaceChildren(h, t, n); }; buttons.forEach((b) => b.addEventListener("click", () => open(b.dataset.part)));
  const follow = (id) => { const j = JOURNEYS[id]; buttons.forEach((b) => { const n = j.path.indexOf(b.dataset.part); b.toggleAttribute("data-on", n >= 0); b.dataset.n = n + 1; }); $("[data-journey-says]").textContent = j.text; $("[data-walk]").innerHTML = j.path.map((x) => `<li>${parts.find((p) => p.id === x).name}</li>`).join(""); }; chosen("journey", follow); follow("letter"); open("models");
  const docs = $$("[data-doc]"); docs.forEach((b) => b.addEventListener("click", () => { docs.forEach((x) => x.setAttribute("aria-pressed", x === b)); $$("[data-doc-of]").forEach((a) => a.toggleAttribute("data-on", a.dataset.docOf === b.dataset.doc)); }));
}

/* The submitted recording. Nothing of it is fetched before someone asks for it. */
{
  const box = $("#film"); const video = $("video", box); const seeks = $$("[data-seek]"); const from = (t) => { box.open = true; const go = () => { video.currentTime = t; video.play().catch(() => {}); }; if (video.readyState >= 1) go(); else { video.addEventListener("loadedmetadata", go, { once: true }); video.load(); } };
  seeks.forEach((b) => b.addEventListener("click", () => from(Number(b.dataset.seek)))); $$("[data-film]").forEach((a) => a.addEventListener("click", () => from(Number(a.dataset.film)))); chosen("speed", (id) => { video.playbackRate = Number(id); video.defaultPlaybackRate = Number(id); });
  video.addEventListener("timeupdate", () => { const i = chapterAt(video.currentTime); seeks.forEach((b, k) => (k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); });
}

{ // Enlarging a picture.
  const box = $(".viewer"); const img = $("img", box); const text = $("p", box); $$("[data-enlarge]").forEach((b) => b.addEventListener("click", () => { const i = $("img", b); img.src = i.srcset ? i.srcset.split(",").at(-1).trim().split(" ")[0] : i.src; img.alt = i.alt; text.textContent = $("figcaption", b.parentElement).textContent; box.showModal(); })); $(".shut", box).addEventListener("click", () => box.close()); box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
}

/* The paper scenes come once the page is there, each when its chapter is near, and only if the device can draw them. */
const wake = async () => {
  if (!able() || navigator.connection?.saveData) { root.dataset.flat = ""; return; }
  const small = window.innerWidth < 800 || window.matchMedia("(pointer: coarse)").matches; const { createStudio } = await import("./studio.js"); await document.fonts.ready; const studio = createStudio({ small, calm }); window.studio = studio; window.live = live; const canvas = (id) => $(`[data-stage="${id}"] canvas`);
  const near = (id, make) => { let o = null; o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); make(); }, { rootMargin: "900px 0px" }); o.observe($(`[data-stage="${id}"]`)); };
  near("city", async () => { const { cityScene } = await import("./city.js"); live.city = cityScene(studio, canvas("city"), { start: city.start, open: city.opened, pick: city.pick }); if (city.on) live.city.start(); });
  near("letter", async () => { const [{ postScene }, { default: sheet }] = await Promise.all([import("./post.js"), import("./art/stamp-sheet.webp")]); const NEXT = { write: "Fold the letter", folded: "Seal it", sealed: "Send it", landed: "Open the letter" }; live.letter = postScene(studio, canvas("letter"), { warm: (mode) => NEXT[mode] ?? null, tap: (mode, hit) => { if (NEXT[mode] && (hit || document.activeElement === canvas("letter"))) letter.forward(); } }); letter.ready(); const img = new Image(); img.onload = () => live.letter.stamps(img); img.src = sheet; });
  near("passport", async () => { const { bookScene } = await import("./book.js"); live.passport = bookScene(studio, canvas("passport"), passport.on); passport.ready(); });
};
const soon = () => ("requestIdleCallback" in window ? window.requestIdleCallback(wake, { timeout: 2500 }) : setTimeout(wake, 500)); if (document.readyState === "complete") soon(); else window.addEventListener("load", soon, { once: true });

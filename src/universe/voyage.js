import { CatmullRomCurve3, Vector3 } from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createPage } from "./lib/page";
import { spec } from "./lib/worlds";
import { PANELS } from "./inside";
import { ABOUT, FOUND, drawings, facts } from "./about";
import { ENV, SUN_AT, painted, sky } from "./sky";

gsap.registerPlugin(ScrollTrigger);

/* The order of the voyage: the research, then the projects with PhyCode first, then where it comes from. Five worlds are in sight at the start. */
const ROUTE = ["relevia", "diffusion", "boundary", "phycode", "hexalock", "studybuddy", "bushal", "wayletter", "atelier", "journey"];
const HERO = ROUTE.slice(0, 5);
const quiet = (text) => `<span class="quiet">${text}</span>`;
const PART = { relevia: "Selected research", phycode: "Selected projects", atelier: "Beyond the lab" };
const finding = (id) => (FOUND[id] ? `<p class="found"><strong>${FOUND[id][0]}</strong> ${FOUND[id][1]}</p>` : "");
document.querySelector("#work").innerHTML = ROUTE.map((id) => {
  const w = spec(id);
  return `<section class="leg" data-leg="${id}"><div>${PART[id] ? `<p class="part">${PART[id]}</p>` : ""}<h2>${w.name}</h2><p>${w.line}</p>${finding(id)}<p class="truth">${w.truth}</p><p class="doors"><a href="#${id}" data-enter="${id}">Step inside${quiet(` ${w.name}`)}</a><a href="${w.to}">Open the work${quiet(`: ${w.name}`)}</a></p></div></section>`;
}).join("");

window.addEventListener("load", () => setTimeout(drawings, 400)); // further down the page, so after everything that is seen first

/* A link leans a few pixels towards a mouse that comes near it. */
if (window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) for (const a of document.querySelectorAll(".first a, .top nav > a")) { a.style.transition = "transform 0.35s cubic-bezier(0.2, 0.75, 0.2, 1)"; a.addEventListener("pointermove", (e) => { const r = a.getBoundingClientRect(); a.style.transform = `translate(${(((e.clientX - r.left) / r.width - 0.5) * 6).toFixed(1)}px, ${(((e.clientY - r.top) / r.height - 0.5) * 5).toFixed(1)}px)`; }); a.addEventListener("pointerleave", () => { a.style.transform = ""; }); }

/* Where the visitor is on the way, and what comes next. */
const rail = document.querySelector(".rail");
rail.innerHTML = `<ol>${ROUTE.map((id) => `<li><a href="#work" data-stop="${id}">${spec(id).name}</a></li>`).join("")}</ol><a class="onward" href="#work"></a>`;
/* The menu fills a phone's screen, so what lies under it is out of reach until it closes. */
const more = document.querySelector(".more"); const under = document.querySelectorAll("main, .sky, .rail, .skip"); more.addEventListener("toggle", () => { document.documentElement.toggleAttribute("data-menu", more.open); under.forEach((e) => { e.inert = more.open; }); }); window.matchMedia("(max-width: 760px)").addEventListener("change", () => { more.open = false; }); document.addEventListener("keydown", (e) => { if (e.key === "Escape" && more.open) { more.open = false; more.firstElementChild.focus(); } });
const sky0 = document.querySelector(".sky"); const top0 = document.querySelector(".top"); const lift = () => { top0.toggleAttribute("data-over", window.scrollY > 24); sky0.style.setProperty("--up", `${-(window.scrollY % 256)}px`); }; window.addEventListener("scroll", lift, { passive: true }); // the grain moves with the page
const onward = rail.querySelector(".onward"); let stood = -1;
new IntersectionObserver(([e]) => e.target.toggleAttribute("data-on", e.isIntersecting), { rootMargin: "0px 0px -35% 0px" }).observe(document.querySelector(".person"));
function stand(here) {
  if (here === stood) return; stood = here; rail.toggleAttribute("data-on", here > 0 && here <= ROUTE.length);
  rail.querySelectorAll("[data-stop]").forEach((a, i) => { if (i === here - 1) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  const next = ROUTE[here]; onward.dataset.stop = next ?? ""; onward.textContent = next ? `${here ? `${here} of ${ROUTE.length}. ` : ""}Next: ${spec(next).name}` : "To the end";
}
stand(0);

/*
 * The opening picture is composed on the screen, not in space: where each world sits in the
 * window (across, down), how large it is (of the height), and how far away it floats. The
 * rest of the voyage lies further in.
 */
const PICTURE = {
  wide: { relevia: [0.814, 0.637, 0.22, 14], phycode: [0.606, 0.31, 0.196, 18], diffusion: [0.885, 0.21, 0.076, 17], boundary: [0.6, 0.85, 0.072, 19], hexalock: [0.36, 0.165, 0.046, 23] },
  low: { relevia: [0.83, 0.62, 0.27, 14], phycode: [0.6, 0.4, 0.2, 18], diffusion: [0.945, 0.24, 0.06, 17], boundary: [0.615, 0.86, 0.07, 19], hexalock: [0.7, 0.2, 0.045, 25] },
  tall: { relevia: [0.69, 0.665, 0.262, 14], phycode: [0.26, 0.245, 0.228, 18], diffusion: [0.17, 0.83, 0.105, 17], boundary: [0.85, 0.15, 0.08, 19], hexalock: [0.95, 0.96, 0.072, 23] },
};
// Small clear bubbles, some nearer than the worlds and some behind them. They stay small: the worlds are what there is to see.
const CLEAR = [[0.565, 0.47, 0.012, 13], [0.06, 0.16, 0.009, 14], [0.965, 0.1, 0.013, 14], [0.25, 0.43, 0.009, 15], [0.94, 0.72, 0.01, 13], [0.45, 0.36, 0.017, 21], [0.7, 0.08, 0.009, 18]];
/* Each world's own light: what fills its glass from below, and what touches the top of it. */
const AIR = { phycode: 1, diffusion: 0.94, boundary: 0.9, hexalock: 0.84 };
// Small and far, a world needs more light of its own for its contents to be made out. Close to, it has its true light.
const LAMP = { diffusion: 1.6, boundary: 1.55, hexalock: 2.2 };
const LIGHT = {
  phycode: [[0.24, 0.5, 0.86], [0.9, 0.68, 0.26]],
  relevia: [[0.95, 0.56, 0.2], [0.24, 0.62, 0.42]], diffusion: [[0.46, 0.66, 0.92], [0.6, 0.54, 0.86]], boundary: [[0.7, 0.24, 0.26], [0.66, 0.6, 0.62]], hexalock: [[0.14, 0.6, 0.62], [0.62, 0.7, 0.76]],
  studybuddy: [[0.86, 0.58, 0.26], [0.16, 0.5, 0.3]], bushal: [[0.86, 0.4, 0.22], [0.8, 0.6, 0.26]], wayletter: [[0.66, 0.16, 0.22], [0.92, 0.78, 0.54]], atelier: [[0.8, 0.5, 0.22], [0.26, 0.42, 0.74]], journey: [[0.9, 0.64, 0.26], [0.7, 0.5, 0.24]],
};
const AFAR = { studybuddy: [[-9, -2.2, -21], 2.2], bushal: [[5.5, 1.5, -36], 2.4], wayletter: [[-5, -1, -50], 2.4], atelier: [[4.5, 1.4, -64], 2.5], journey: [[-4.5, 1.2, -79], 2.5] };
// The indigo stays; it only leans a little towards the world that is near.
const HUES = [[1, 1, 1], [1.06, 1, 0.98], [0.96, 1.02, 1.1], [1.1, 0.95, 1], [0.95, 1, 1.07], [0.86, 1.06, 1.06], [0.98, 1.06, 0.96], [1.14, 1, 0.94], [1.14, 0.96, 1], [1.06, 1, 1.02], [1.12, 1.02, 0.94], [1, 1, 1]].map((h) => new Vector3(...h));
const HALF = Math.tan((16 * Math.PI) / 180);
const EYE = 14;
const star = new Vector3();
const limit = (v, a, b) => Math.min(b, Math.max(a, v));

const hero0 = document.querySelector(".hero");
/** Measures the words on the page, then finds each bubble of the opening a place that touches none of them. */
function compose(page) {
  const { u } = page; const { w, h } = u.size; const tall = w <= h; const set = tall ? PICTURE.tall : h < 480 ? PICTURE.low : PICTURE.wide; page.tall = tall;
  u.zones.length = 0;
  for (const e of document.querySelectorAll("[data-keep]")) {
    const r = e.getBoundingClientRect(); const y = e.closest(".top") ? 0 : window.scrollY; const trim = e.closest("h1") ? r.height * 0.06 : 0;
    const late = parseFloat(getComputedStyle(e).translate.split(" ")[1]) || 0; // words that are still settling count as already there
    if (r.width) u.zones.push({ x0: r.left, x1: r.right, y0: r.top + y + trim - late, y1: r.bottom + y - late });
  }
  // Upright, the worlds have a stretch of the page to themselves, between the name and the sentence. Places are shares of it.
  const heroBox = hero0.getBoundingClientRect(); const long = Math.max(h, heroBox.height); u.floor = long; const from = document.querySelector(".hero h1").getBoundingClientRect().bottom + window.scrollY + 26; const room = document.querySelector(".who").getBoundingClientRect().top + window.scrollY - 30 - from; const U = Math.min(w, room / 1.04);
  const spot = (p) => (tall ? { x: w / 2 + (p[0] - 0.5) * Math.min(w * 0.96, U * 1.18), y: from + p[1] * room, r: p[2] * U } : { x: p[0] * w, y: p[1] * h, r: Math.min(p[2] * h, p[2] * w * 0.64) });
  const list = [...HERO.map((id) => ({ b: u.byId[id], p: set[id], least: tall ? 17 : 20 })), ...page.clear.map((b) => ({ b, p: b.p, least: 5 }))]
    .map((o) => ({ ...o, ...(o.least > 5 ? spot(o.p) : { x: o.p[0] * w, y: o.p[1] * long, r: Math.max(5, Math.min(o.p[2] * h, o.p[2] * w * (tall ? 1.4 : 0.64))) }), d: o.p[3] }));
  const gap = Math.max(12, h * 0.022);
  const free = (o) => {
    let hit = 0;
    for (const z of u.zones) {
      const dx = o.x - limit(o.x, z.x0, z.x1); const dy = o.y - limit(o.y, z.y0, z.y1); const d = Math.hypot(dx, dy); const need = o.r + gap - d;
      if (need <= 0) continue;
      hit = Math.max(hit, need);
      if (d > 0.01) { o.x += (dx / d) * need; o.y += (dy / d) * need; } else o.y = z.y0 > h * 0.35 ? z.y0 - o.r - gap : z.y1 + o.r + gap;
    }
    const m = o.r + 10; const [x, y] = [o.x, o.y]; o.x = limit(o.x, m, w - m); o.y = limit(o.y, m, long - m);
    return Math.max(hit, Math.abs(o.x - x), Math.abs(o.y - y));
  };
  for (let k = 0; k < 400; k += 1) {
    let worst = 0; for (const o of list) o.tight = false;
    for (const o of list) { const hit = free(o); if (hit > 0.5) o.tight = true; if (o.least > 5) worst = Math.max(worst, hit); }
    for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) {
      const [p, q] = [list[i], list[j]]; const dx = q.x - p.x; const dy = q.y - p.y; const d = Math.hypot(dx, dy) || 1; const need = p.r + q.r + gap * 0.8 - d;
      if (need <= 0) continue; p.tight = true; q.tight = true;
      if (q.least > 5) worst = Math.max(worst, need); const m = p.least > 5 && q.least === 5 ? 1 : p.r / (p.r + q.r); /* a clear bubble makes way for a world */ const ux = (dx / d) * need; const uy = (dy / d) * need;
      q.x += ux * m; q.y += uy * m; p.x -= ux * (1 - m); p.y -= uy * (1 - m);
    }
    if (worst < 0.5) break;
    if (k > 30 && k % 6 === 0) for (const o of list) if (o.tight) o.r = Math.max(o.least, o.r * 0.975); // no room: whatever is squeezed gives a little
  }
  for (const o of list) if (o.least === 5) o.b.ghost = free(o) > 2; // a clear bubble without room of its own stays away
  for (const o of list) { const unit = h / (2 * HALF * o.d); o.b.r = o.r / unit; o.b.home.set((o.x - w / 2) / unit, (h / 2 - o.y) / unit, EYE - o.d); }
}

/** Stations of the voyage: the opening, then in front of each world with room for its words, then away. */
function chart(page) {
  const { u, tall } = page; const { aspect } = u.camera;
  const stops = [[new Vector3(0, 0, EYE), new Vector3(0, 0, 0)]];
  ROUTE.forEach((id, i) => {
    const { home, r } = u.byId[id]; const side = i % 2 === 0 ? -1 : 1; // words on the left: the world moves right
    const dist = r * (tall ? Math.max(6.9, 3.55 / aspect) : Math.max(5.9, 9.5 / aspect)); const over = tall ? 0 : r * (side < 0 ? 0.52 : 1.32) * side * Math.min(1.25, aspect / 1.6); const lift = tall ? -r * 0.78 : 0;
    stops.push([new Vector3(home.x + over * 1.5, home.y + 0.25 * r + lift, home.z + dist), new Vector3(home.x + over, home.y + lift, home.z)]);
  });
  const end = stops.at(-1); stops.push([end[0].clone().add(new Vector3(2, 3, 9)), end[1].clone().add(new Vector3(0, 5, -8))]);
  page.eyes = new CatmullRomCurve3(stops.map((s) => s[0]), false, "centripetal"); page.aims = new CatmullRomCurve3(stops.map((s) => s[1]), false, "centripetal"); page.stops = stops.length - 1;
}
function sight(page) { const k = Math.min(0.9999, page.at / page.stops); page.eyes.getPoint(k, page.base.eye); page.aims.getPoint(k, page.base.aim); }

async function build(page) {
  const { u } = page; page.hue = new Vector3(1, 1, 1); page.firstWorlds = 5; page.seeTo = 27; page.at = 0; page.to = 0;
  const air = sky(page); // painted while the glass and the first worlds are being prepared
  for (const id of ROUTE) { const b = u.addBubble({ id, r: 1, home: new Vector3() }); b.bright = 0; b.u.uInner.value.fromArray(LIGHT[id][0]); b.u.uInner2.value.fromArray(LIGHT[id][1]); b.depth = id === "relevia" ? 1 : 0; }
  page.clear = CLEAR.map((p) => { const b = u.addBubble({ id: null, r: 0.1, home: new Vector3(), drift: 2.4 }); b.p = p; return b; });
  page.onResize = () => {
    compose(page);
    for (const [id, [p, r]] of Object.entries(AFAR)) { const b = u.byId[id]; b.home.set(p[0] * (page.tall ? 0.5 : 1), p[1], p[2]); b.r = r * (page.tall ? 0.78 : 1); }
    for (const b of u.bubbles) { b.offset.set(0, 0, 0); if (!page.placed) b.pos.copy(b.home); }
    page.placed = true; chart(page);
  };
  page.onResize(); page.prepare?.(); await air;
  // The first visit of a session: the worlds come up out of the dark, each from its own depth, and settle by themselves.
  page.opening = () => { if (page.still || window.scrollY > 60 || !("first" in document.documentElement.dataset)) return; HERO.forEach((id, i) => { const b = u.byId[id]; b.pos.z -= 2.6 + i * 0.9; b.pos.y -= 0.35; }); };

  const hero = document.querySelector(".hero"); const person = document.querySelector(".person"); const asking = document.querySelector(".asking"); const legs = [...document.querySelectorAll(".leg")];
  const read = () => {
    const mid = window.innerHeight / 2; page.extra = Math.max(0, hero.offsetHeight - window.innerHeight); const marks = [asking.offsetTop + asking.offsetHeight - window.innerHeight * 0.3]; // the voyage starts once the questions have been read
    for (const l of legs) { const r = l.getBoundingClientRect(); marks.push(r.top + window.scrollY + r.height / 2 + (page.tall ? r.height * 0.13 : 0)); }
    marks.push(person.offsetTop + mid); page.marks = marks;
  };
  const scrolled = () => {
    if (page.dive.id) return;
    const y = window.scrollY + window.innerHeight / 2; const m = page.marks; let i = 0; while (i < m.length - 2 && y > m[i + 1]) i += 1;
    const t = limit((y - m[i]) / (m[i + 1] - m[i]), 0, 1); page.to = i + t * t * t * (t * (t * 6 - 15) + 10); // lingers in front of each world
    if (page.to > 0.4) for (const k of [0, 1, 2]) { const id = ROUTE[Math.floor(page.to) - 1 + k]; if (id) page.load?.(id); }
    if (page.still) { page.at = Math.round(page.to); if (page.ready) page.frames(); }
  };
  read(); ScrollTrigger.addEventListener("refresh", () => { read(); scrolled(); });
  ScrollTrigger.create({ start: 0, end: "max", onUpdate: scrolled });
  if (!page.still) for (const l of document.querySelectorAll(".leg > div")) gsap.from(l.children, { opacity: 0, y: 30, duration: 1, stagger: 0.07, ease: "power3.out", scrollTrigger: { trigger: l, start: "top 72%", toggleActions: "play none none reverse" } });

  /** Takes the page to the place of a world, as if the visitor had scrolled there. */
  page.travel = (id) => { const i = ROUTE.indexOf(id) + 1; read(); window.scrollTo({ top: page.marks[i] - window.innerHeight / 2, behavior: "instant" }); page.at = i; page.to = i; sight(page); };
  rail.addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); read(); const i = ROUTE.indexOf(a.dataset.stop); window.scrollTo({ top: i < 0 ? person.offsetTop : page.marks[i + 1] - window.innerHeight / 2, behavior: page.still ? "instant" : "smooth" }); });
  const START = { relevia: 0.8, phycode: 1.1, diffusion: 0.8, boundary: 0.6, hexalock: 0.4 }; for (const [id, d] of Object.entries(START)) u.byId[id].drift = d; // what is near moves more
  u.ticks.push((dt) => {
    { const k = limit(page.at * 1.4, 0, 1); const far = window.innerHeight * 1.15; const y = Math.max(0, window.scrollY - (page.extra ?? 0)); page.past = limit((y / far - 0.7) / 0.3, 0, 1) * (1 - limit((page.at - 0.25) / 0.5, 0, 1)); u.slide(Math.min(window.scrollY, (page.extra ?? 0) + far) * (1 - k * k * (3 - 2 * k)) * (1 - page.dive.k)); }
    const gone = limit(page.at * 3, 0, 1); const o = (1 - gone).toFixed(3); if (hero.style.opacity !== o) { hero.style.opacity = o; hero.style.visibility = gone > 0.99 ? "hidden" : ""; }
    u.guard = page.dive.id ? 0 : 1 - Math.min(1, page.at * 4);
    // A bubble that was moved stays where it was put while the opening is in view, and drifts home on the way.
    if (page.at > 0.3 && !page.dive.id) for (const b of u.bubbles) b.offset.multiplyScalar(Math.exp(-1.5 * dt));
    const i = Math.min(HUES.length - 2, Math.floor(page.at)); page.hue.lerpVectors(HUES[i], HUES[i + 1], page.at - i);
    star.copy(SUN_AT).multiplyScalar(200).add(u.camera.position).project(u.camera); const out = Math.max(Math.abs(star.x), Math.abs(star.y));
    u.grade.uSun.value.set(star.x * 0.5 + 0.5, star.y * 0.5 + 0.5, star.z < 1 ? 0.13 * limit(2.1 - out, 0, 1) * (1 - 0.7 * page.dive.k) : 0);
  });
}

function view(page, dt) {
  const { u } = page;
  if (!page.dive.id) page.at += (page.to - page.at) * (page.still ? 1 : 1 - Math.exp(-3.4 * dt));
  sight(page); page.sway = 1 - Math.min(1, page.at) * 0.4;
  const here = Math.round(page.at); const off = Math.abs(page.at - here); const at = ROUTE[here - 1]; stand(here);
  for (const b of u.bubbles) {
    // Haze: what is far along the way is not there yet. And while the words about one world are up, nothing else drifts behind them.
    const seen = 1 - limit((b.home.distanceTo(page.base.eye) - 27) / 8, 0, 1); const close = at ? Math.max(0, 1 - off * 3.2) : 0;
    b.fade = seen * (b.blown || (b.id && b.id === at) ? 1 : 1 - close); if (b.ghost) b.fade = 0; b.fade *= 1 - (page.past ?? 0) * (1 - page.dive.k); b.clip = 1;
    // Air between: the far worlds of the opening are paler and a little soft, until the traveller or the pointer comes near.
    const near = b.id && AIR[b.id] ? Math.max(limit(page.at * 1.6, 0, 1), b.hover, page.dive.id === b.id ? 1 : 0) : 1; const air = near + (1 - near) * (AIR[b.id] ?? 1);
    b.veil = b.fade * air * (near + (1 - near) * (LAMP[b.id] ?? 1)); b.u.uSoft.value = (1 - air) * 0.0052;
  }
  // While one world is looked at, everything around it slows down.
  const calmer = u.bubbles.some((b) => b.hover > 0.3 && b.id) ? 0.022 : 0.075; u.look.drift += (calmer - u.look.drift) * (1 - Math.exp(-2.5 * dt));
  // A world in front of the traveller wakes up.
  if (!page.dive.id && page.at > 0.5 && at) { for (const id of ROUTE) if (id !== at) u.byId[id].want = 0; u.byId[at].want = off < 0.2 ? 1 : 0; }
}

createPage({
  ids: ROUTE, panels: PANELS, facts, about: ABOUT, build, view, options: { env: ENV, envUniforms: { tSky: painted }, fov: 32, far: 260 },
  look: { bloom: 0.5, vignette: 0.42, grain: 0.006, film: 0.9, bend: 0.13, dispersion: 0.22, glow: 0.016, tint: [0.92, 0.95, 1], drift: 0.075, stiffness: 9, damping: 3.6 },
}).then((page) => { if (page) ScrollTrigger.refresh(); else document.documentElement.dataset.live = "no"; });

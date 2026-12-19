/*
 * The opening. A phone and a tablet with real screens of the app, and one thing that happens between them:
 * the letter leaves the phone, crosses the page and lands on the tablet, exactly where the app shows it.
 * Scrolling moves it, forwards and back. No WebGL: two frames, a few pictures and one envelope.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const ease = (t) => t * t * (3 - 2 * t); const mix = (a, b, t) => a + (b - a) * t;
const part = (v, a, b) => ease(clamp((v - a) / (b - a)));

/* Where each device stands in each scene: across and down from the middle (% of the window), size, turn. */
const WIDE = { phone: [[8.5, 3.5, 0.95, -13], [13, 2, 1.05, -5], [-13, 2, 1.05, 5], [13, 2, 1.05, -5], [-29, 0, 0.86, 0], [-76, 0, 0.86, 0], [-29, 0, 0.86, 0]], tablet: [[26.5, -2, 0.7, -13], [84, 0, 0.8, -8], [84, 0, 0.8, 0], [84, 0, 0.8, 0], [15, 0, 0.88, 0], [17, 1, 1, 0], [15, 0, 0.88, 0]] };
const TALL = { phone: [[-17, 14, 0.86, 7], [0, -8, 1, 0], [0, -8, 1, 0], [0, -8, 1, 0], [0, -22, 0.6, 0], [-110, -22, 0.6, 0], [0, -22, 0.6, 0]], tablet: [[40, 17, 0.95, -10], [130, 0, 1, 0], [130, 0, 1, 0], [130, 0, 1, 0], [0, 12, 1, 0], [0, -8, 1.02, 0], [0, 12, 1, 0]] };
/* When each screen comes in, and from where. The times are scenes: 1 is the first scene after the title. */
const SCREENS = { phone: [["jazz", 0.72, "left"], ["event", 1.2, "left"], ["plan", 1.66, "sheet"], ["write", 2.66, "left"], ["sealed", 3.4, "up"], ["posted", 3.8, "cut"], ["answer", 5.7, "left"]], tablet: [["address", 4.24, "cut"], ["seal", 4.5, "turn"], ["letter", 4.76, "up"], ["yes", 5.66, "up"]] };
const FROM = [0.0741, 0.3857, 0.9287, 0.6543]; const TO = [0.3438, 0.3244, 0.7293, 0.7562]; // the envelope on either screen, as parts of it

export function journey(tale, calm) {
  const stage = tale.querySelector(".stage-flat"); const beats = [...tale.querySelectorAll("[data-beat]")]; const last = beats.length - 1; const letter = tale.querySelector(".mail"); const hint = tale.querySelector(".scroll-hint");
  const devices = ["phone", "tablet"].map((id) => ({ id, el: stage.querySelector(`.${id}`), screens: SCREENS[id].map(([name, at, how]) => ({ el: stage.querySelector(`.${id} [data-screen="${name}"]`), at, how })) }));
  let at = 0; let was = 0; let seen = false; let on = false; let fresh = true; let shown = null;
  const title = tale.querySelector(".title"); let under = 0;
  const size = { phone: [0, 0], tablet: [0, 0] }; const measure = () => { under = title.offsetTop + title.offsetHeight; for (const d of devices) size[d.id] = [d.el.offsetWidth, d.el.offsetHeight]; };

  function draw(r) {
    const w = stage.clientWidth; const h = stage.clientHeight; const set = w <= h ? TALL : WIDE; const i = Math.min(last - 1, Math.floor(r)); const tall = w <= h; const f = tall && i === 0 ? part(r, 0.38, 0.74) : part(r - i, 0.26, 0.74); const boxes = {};
    // On an upright screen the devices wait below the title and its buttons, however short the screen or large the text.
    const drop = tall ? Math.max(0, ((under + 32 + (size.phone[1] * TALL.phone[0][2]) / 2) / h) * 100 - 50 - TALL.phone[0][1]) * (i === 0 ? 1 - f : 0) : 0;
    for (const d of devices) {
      const [a, b] = [set[d.id][i], set[d.id][i + 1]]; const [x, level, s, ry] = a.map((v, k) => mix(v, b[k], f)); const y = level + drop; const lift = d.id === "phone" ? -0.7 * Math.sin(Math.PI * part(r, 3.5, 4.1)) : 1.1 * Math.sin(Math.PI * part(r, 4.14, 4.5)); // the phone gives a little as the letter goes; the tablet as it lands
      d.el.style.transform = `translate(-50%, -50%) translate(${((x * w) / 100).toFixed(1)}px, ${(((y + lift) * h) / 100).toFixed(1)}px) perspective(1800px) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(4)})`; d.el.style.visibility = Math.abs(x) > 75 && w > h ? "hidden" : "";
      boxes[d.id] = [w / 2 + (x * w) / 100, h / 2 + ((y + lift) * h) / 100, size[d.id][0] * s, size[d.id][1] * s];
      for (const q of d.screens) { const k = q.how === "cut" ? (r >= q.at ? 1 : 0) : part(r, q.at, q.at + 0.22); q.el.style.visibility = k > 0 ? "visible" : "hidden"; q.el.style.transform = q.how === "left" ? `translateX(${(1 - k) * 100}%)` : q.how === "up" ? `translateY(${(1 - k) * 100}%)` : ""; q.el.style.clipPath = q.how === "turn" ? `inset(0 ${(1 - k) * 100}% 0 0)` : q.how === "sheet" ? `inset(${k < 0.82 ? mix(100, 38.2, k / 0.82) : mix(38.2, 0, (k - 0.82) / 0.18)}% 0 0 0)` : ""; }
    }
    // The letter. It lifts off the glass, turns its address side up and comes down on the other desk.
    const go = part(r, 3.76, 4.24); const out = r >= 3.76 && r < 4.24; letter.style.visibility = out ? "visible" : "hidden";
    if (out) {
      const place = ([cx, cy, dw, dh], [x0, y0, x1, y1]) => [cx + ((x0 + x1) / 2 - 0.5) * dw, cy + ((y0 + y1) / 2 - 0.5) * dh, (x1 - x0) * dw]; const p = place(inner(boxes.phone, "phone"), FROM); const q = place(inner(boxes.tablet, "tablet"), TO); const arc = Math.sin(Math.PI * go);
      const width = mix(p[2], q[2], go) * (1 + 0.16 * arc); letter.style.width = `${width.toFixed(1)}px`; letter.style.transform = `translate(-50%, -50%) translate(${(mix(p[0], q[0], go) + (tall ? arc * w * 0.06 : 0)).toFixed(1)}px, ${(mix(p[1], q[1], go) - (tall ? 0 : arc * h * 0.13)).toFixed(1)}px) perspective(1400px) rotateZ(${(-7 * arc).toFixed(2)}deg) rotateY(${(180 * part(go, 0.18, 0.78)).toFixed(1)}deg)`; letter.style.setProperty("--lift", arc.toFixed(3));
    }
    const now = tall && i === 0 ? (r < 0.34 ? 0 : r < 0.64 ? -1 : 1) : Math.round(r); if (now !== shown) { shown = now; beats.forEach((b, k) => b.toggleAttribute("data-on", k === now)); } hint.style.opacity = clamp(1 - r * 5);
  }
  const inner = ([x, y, w, h], id) => { const b = (id === "phone" ? 0.024 : 0.0165) * w; return [x, y, w - 2 * b, h - 2 * b]; }; // the glass, without the frame
  const target = () => { const r = tale.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - window.innerHeight)) * last; };
  function frame(now) {
    if (!seen) { on = false; return; } const dt = Math.min(0.05, Math.max(0, (now - was) / 1000)); was = now; const t = target(); const before = at;
    if (calm) at = Math.round(t); else if (fresh) at = t; else at += (t - at) * (1 - Math.exp(-7 * dt)); if (Math.abs(t - at) < 0.0004) at = calm ? Math.round(t) : t; if (fresh || before !== at) draw(at); fresh = false; requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !on) { on = true; fresh = true; was = performance.now(); requestAnimationFrame(frame); } }).observe(tale);
  const resized = new ResizeObserver(() => { measure(); draw(at); }); resized.observe(stage); resized.observe(title); measure(); at = calm ? Math.round(target()) : target(); tale.dataset.live = ""; draw(at);
  return { draw, get at() { return at; } };
}

import gsap from "gsap";
import { Raycaster, Vector3 } from "three";
import { able } from "./able";
import { createUniverse } from "./core";
import { WORLDS, makeWorld, spec } from "./worlds";

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * The page around the universe: real links that sit exactly over the bubbles (so keyboard,
 * screen reader and middle click all work), the way into a world and out again, and the
 * still version for people who ask for less motion.
 *
 * Going in is one number, `dive.k`, from 0 (outside) to 1 (inside). Everything that changes
 * on the way is worked out from it, so a visitor can turn round at any moment.
 */
export async function createPage({ ids, options, look, build, view, panels = {}, facts, about = {}, clip = 2.15 }) {
  const root = document.documentElement;
  const canvas = $("#universe"); const gates = $("#gates"); const panel = $("#inside"); const work = $("[data-work]", panel);
  const still = calm();
  root.dataset.motion = still ? "still" : "live";
  for (const id of ids) {
    const w = spec(id); const a = document.createElement("a");
    a.href = w.to; a.dataset.id = id; a.draggable = false; a.innerHTML = `<span>${w.name}<small>${about[id]?.field ?? w.line}</small>${about[id] ? `<em>${about[id].asks}</em><b aria-hidden="true">Step inside</b>` : ""}</span>`; // the name shows when the bubble is pointed at
    gates.append(a);
  }
  if (!canvas || !("WebGL2RenderingContext" in window)) { root.dataset.live = "no"; return null; }
  // The words are painted first; the universe starts behind them.
  await document.fonts.ready; await new Promise((f) => { requestAnimationFrame(() => setTimeout(f, 0)); });
  if (!able()) { root.dataset.live = "no"; return null; }
  let u;
  try { u = createUniverse({ canvas, look: still ? { ...look, drift: 0 } : look, ...options }); } catch (e) { console.warn(e); root.dataset.live = "no"; return null; }
  const small = u.coarse || window.innerWidth < 700;
  const dive = { k: 0, id: null, going: 0 };
  const page = { u, small, still, dive, base: { eye: new Vector3(), aim: new Vector3() }, near: { on: 0, at: new Vector3(), reach: 1 }, canvas: null };
  u.resize();
  let warmed = null; page.prepare = () => { warmed ??= u.warm(); };
  await build(page);
  // Shaders are translated beside the page, not in front of it.
  await (warmed ?? u.warm());
  const frames = () => { u.settle(); follow(); };
  page.frames = frames;

  /* Camera: wherever the page has travelled to, then into the glass. */
  const [eye, aim, side, front, aimNow, spot, anchor] = Array.from({ length: 7 }, () => new Vector3());
  u.ticks.push((dt, time) => {
    view(page, dt, time);
    aimNow.copy(page.base.aim); u.camera.position.copy(page.base.eye);
    const b = dive.id && u.byId[dive.id]; const k = dive.k;
    u.scatter = smooth(0, 0.75, k);
    for (const o of u.bubbles) if (o !== b) o.watch = null;
    if (b) {
      for (const o of u.bubbles) if (o !== b) { const left = 1 - smooth(0.05, 0.62, k); o.fade *= left; o.veil = (o.veil ?? 1) * left; }
      b.fade = Math.max(b.fade, smooth(0, 0.1, k)) * (1 - smooth(0.3, 0.64, k)); b.veil = 1; b.closed = smooth(0.3, 1, k);
      b.clip = 1 + ((b.world && !b.world.nodes ? 1.25 : clip) - 1) * smooth(0.46, 1, k);
      const tall = u.size.h > u.size.w;
      const half = Math.tan((u.camera.fov * Math.PI) / 360) * (tall ? Math.min(1, u.camera.aspect * 1.12) : 1);
      anchor.copy(b.home).add(b.offset);
      front.copy(page.from).sub(anchor).normalize(); side.set(front.z, 0, -front.x).normalize();
      eye.copy(anchor).addScaledVector(front, (b.r * 1.06) / half); aim.copy(anchor);
      if (tall) { const drop = b.r * 0.92; eye.y -= drop; aim.y -= drop; } else { const over = b.r * Math.min(0.8, 0.45 * u.camera.aspect); eye.addScaledVector(side, over); aim.addScaledVector(side, over); } // the world to the left, its words to the right
      // The world turns towards this place, never towards the close-up below. Otherwise each would chase the other, and the picture would shake.
      b.watch = (b.stood ??= new Vector3()).copy(u.camera.position).lerp(eye, k);
      // Looking closely at one thing inside.
      const n = page.near; if (n.on > 0.001 && b.world) { spot.copy(n.at).applyMatrix4(b.world.group.matrixWorld).sub(anchor).multiplyScalar(n.on); aim.add(spot); eye.add(spot); eye.lerp(aim, (1 - n.reach) * n.on); const back_ = b.r * n.on * (1 - n.reach); if (tall) { eye.y += back_ * 0.78; aim.y += back_ * 0.78; } else { const o = back_ * Math.min(0.8, 0.45 * u.camera.aspect); eye.addScaledVector(side, -o); aim.addScaledVector(side, -o); } }
      u.camera.position.lerp(eye, k); aimNow.lerp(aim, smooth(0, 0.8, k));
      // A slight curve on the way, so that the glass turns in the light as it comes closer.
      const curve = Math.sin(Math.PI * k) * b.r * 0.5; u.camera.position.addScaledVector(side, curve); u.camera.position.y += curve * 0.35;
    }
    const sway = (page.sway ?? 1) * (1 - 0.7 * k);
    u.camera.position.x += u.pointer.sx * 0.15 * sway; u.camera.position.y += u.pointer.sy * 0.1 * sway;
    u.camera.lookAt(aimNow);
    // Turning a world by hand: it carries on for a moment, then rests.
    for (const o of u.bubbles) { if (!o.id) continue; const t = o.turn ??= { v: 0, w: 0 }; if (!page.holding) { o.spin += t.v * dt; o.tilt += t.w * dt; t.v *= Math.exp(-3 * dt); t.w *= Math.exp(-3 * dt); } if (o.closed < 0.02 || dive.id !== o.id) { o.spin *= Math.exp(-4 * dt); o.tilt *= Math.exp(-4 * dt); } else if (page.lean && !page.holding) { const f = 1 - Math.exp(-4 * dt); o.tilt += (page.lean.tilt - o.tilt) * f; o.spin += (page.lean.spin - o.spin) * f; if (Math.abs(page.lean.tilt - o.tilt) + Math.abs(page.lean.spin - o.spin) < 0.004) page.lean = null; } else { const q = room(o); const f = 1 - Math.exp(-5 * dt); o.tilt += (Math.max(q[0], Math.min(q[1], o.tilt)) - o.tilt) * f; o.spin += (Math.max(q[2], Math.min(q[3], o.spin)) - o.spin) * f; } }
  });

  /** How far a world may be turned: lowest and highest tilt, then left and right. The table never shows its underside, and a close-up only turns a little, so nothing passes through the eye. */
  function room(o) { const low = o.id === "atelier" ? 0.1 : -0.25; const v = page.within; return v ? [Math.max(low, v.tilt - 0.2), v.tilt + 0.3, v.spin - 0.5, v.spin + 0.5] : [low, 0.6, -Infinity, Infinity]; }
  const links = [...gates.querySelectorAll("a")];
  function follow() {
    for (const a of links) {
      const b = u.byId[a.dataset.id]; const p = u.where(b);
      const on = p.front && p.x + p.r > 0 && p.x - p.r < u.size.w && p.y + p.r > 0 && p.y - p.r < u.size.h && b.fade > 0.4 && p.deep < (page.seeTo ?? 60) && !dive.id;
      a.style.visibility = on ? "" : "hidden";
      if (on) { a.style.transform = `translate(${(p.x - p.r).toFixed(1)}px, ${(p.y - p.r).toFixed(1)}px)`; a.style.width = a.style.height = `${(p.r * 2).toFixed(1)}px`; const t = a.lastElementChild; a.toggleAttribute("data-up", p.y + p.r > u.size.h - 110); const beside = !u.coarse && p.x - p.r > (b.depth ? Math.max(860, u.size.w * 0.64) : 280); a.toggleAttribute("data-beside", beside); if (beside) t.style.marginLeft = ""; else if (t) { a.half ||= t.offsetWidth / 2 + 8; const w = window.innerWidth; t.style.marginLeft = p.x < -p.r || p.x > w + p.r ? "" : `${(Math.max(a.half - p.x, 0) - Math.max(p.x + a.half - w, 0)).toFixed(1)}px`; } } // the name stays in the window
    }
  }

  /* Worlds are fetched when the visitor comes near them, not before. */
  const asked = {};
  const load = (id) => (asked[id] ??= makeWorld(spec(id), spec(id).make ? small : true).then(async (w) => { await u.warm(w.group); const b = u.byId[id]; b.set(w); b.glow.fromArray(spec(id).glow ?? [0.2, 0.2, 0.2]); if (still) { b.bright = 1; if (page.ready) frames(); } else gsap.fromTo(b, { bright: 0 }, { bright: 1, duration: 1.3, ease: "power2.out" }); return b; }).catch((e) => { console.warn(e); asked[id] = null; return null; }));
  page.load = load;

  /* Going in and coming out. */
  let came = null; let tool = null; let keyed = false;
  window.addEventListener("keydown", () => { keyed = true; }, true); window.addEventListener("pointerdown", () => { keyed = false; }, true);
  const known = (id) => ids.includes(id);
  const fromAddress = () => { const id = window.location.hash.slice(1); return known(id) ? id : null; };
  const kit = (world) => ({ el: work, world, page, u, still, changed: () => { if (still) frames(); }, look: turnTo, side: $("[data-after]", panel) });
  function fill(id) {
    const w = spec(id); const b = u.byId[id];
    $("h2", panel).textContent = w.name; $("[data-field]", panel).textContent = about[id]?.field ?? ""; $("[data-line]", panel).textContent = about[id]?.asks ?? w.line; $("[data-facts]", panel).hidden = false; $("[data-facts]", panel).replaceChildren(...(facts?.(id, w) ?? []).filter(Boolean)); $("[data-truth]", panel).textContent = w.truth; { const i = ids.indexOf(id); const n = spec(ids[(i + 1) % ids.length]); $("[data-count]", panel).textContent = `World ${i + 1} of ${ids.length}`; $("[data-how]", panel).textContent = w.how ?? ""; const go = $("[data-next]", panel); go.dataset.enter = n.id; go.href = `#${n.id}`; go.textContent = `Next: ${n.name}`; }
    const more = $("[data-deeper]", panel); more.hidden = !w.deeper; if (w.deeper) more.textContent = w.deeper.label;
    work.replaceChildren(); work.hidden = false; $("[data-wait]", panel).hidden = Boolean(b.world); panel.scrollTop = 0;
    load(id).then((bubble) => {
      if (dive.id !== id) return;
      $("[data-wait]", panel).hidden = true;
      if (bubble) { tool = panels[id]?.(kit(bubble.world)) ?? null; page.canvas = tool; if (still) frames(); }
    });
  }
  /** Moves the focus, trying again for a few frames: what was hidden a moment ago cannot take it yet. */
  const focus = (e, still_ = () => true) => { let n = 0; const go = () => { if (!e?.isConnected || !still_()) return; e.focus({ preventScroll: true }); n += 1; if (document.activeElement !== e && n < 30) requestAnimationFrame(go); }; go(); };
  function move(to, then) {
    dive.going = to; gsap.killTweensOf(dive);
    if (still) { dive.k = to; then(); return; }
    const far = Math.abs(to - dive.k); const turned = dive.k > 0.02 && dive.k < 0.98;
    gsap.to(dive, { k: to, duration: (to ? 1.65 : 1.2) * Math.max(0.35, far), ease: turned ? "power2.out" : "power2.inOut", onComplete: then });
  }
  const open = (on) => { if (on) root.dataset.open = ""; else delete root.dataset.open; panel.inert = !on; if (on) panel.removeAttribute("aria-hidden"); else panel.setAttribute("aria-hidden", "true"); };
  const closer = (at, reach = 0.6) => { const n = page.near; gsap.killTweensOf(n); if (at) { if (n.on < 0.01) n.at.copy(at); gsap.to(n.at, { x: at.x, y: at.y, z: at.z, duration: still ? 0 : 1.1, ease: "power2.inOut" }); } gsap.to(n, { on: at ? 1 : 0, reach, duration: still ? 0 : 1.1, ease: "power2.inOut", onUpdate: still ? frames : undefined }); };

  const turnTo = (at, reach, lean) => { page.lean = lean ? { tilt: lean[0], spin: lean[1] } : null; page.within = at && lean ? { tilt: lean[0], spin: lean[1] } : null; closer(at, reach); };
  function goIn(id, { link = null, quick = false } = {}) {
    if (dive.id === id && dive.going === 1) return;
    if (dive.id && dive.id !== id) settleOut();
    const b = u.byId[id];
    if (dive.id !== id) {
      came = link ?? document.activeElement; if (!came || came === document.body) came = links.find((a) => a.dataset.id === id);
      // Neighbours make room: each one is pushed straight away from the chosen bubble.
      for (const o of u.bubbles) o.flee.copy(o.home).sub(b.home).setZ(0).normalize().multiplyScalar(o === b ? 0 : 1.6 + o.r * 0.5);
      page.from = (page.stand?.(id) ?? page.base.eye).clone();
      dive.id = id; fill(id);
    }
    root.dataset.inside = id; u.point(id); open(true); if (!still) b.shake = 1;
    focus(panel, () => dive.going === 1 && !panel.contains(document.activeElement));
    const there = () => { if (keyed) focus($("[data-back]", panel), () => dive.going === 1); if (!small) load(id).then((x) => x?.world.upgrade?.().then(() => { if (still) frames(); })); if (still) frames(); };
    if (quick) { gsap.killTweensOf(dive); dive.k = 1; dive.going = 1; there(); } else move(1, there);
  }
  /** Everything back where it was, whatever the visitor had done inside. */
  function settleOut() {
    if (!dive.id) return;
    const b = u.byId[dive.id]; tool?.leave?.(); tool = null; page.canvas = null; work.replaceChildren(); $("[data-after]", panel).replaceChildren();
    if (page.deep) { u.solid.remove(b.world.group); b.set(b.first); page.deep = false; }
    gsap.killTweensOf(page.near); page.near.on = 0; page.within = null; page.lean = null; b.closed = 0; b.clip = 1; b.bright = 1; u.point(null); dive.id = null; dive.k = 0;
  }
  function goOut() {
    if (hopping) { hopping.kill(); hopping = null; gsap.to(u.grade.uDim, { value: 1, duration: 0.3 }); }
    if (!dive.id) return;
    open(false); delete root.dataset.inside; closer(null); tool?.leave?.(); tool = null;
    move(0, () => { settleOut(); if (still) frames(); follow(); focus(came, () => !dive.id); });
  }
  /** From one world straight to another, behind a short fade. */
  let hopping = null;
  function hop(id) {
    hopping?.kill();
    const swap = () => { hopping = null; settleOut(); page.moving = true; page.travel?.(id); requestAnimationFrame(() => requestAnimationFrame(() => { page.moving = false; })); goIn(id, { quick: true, link: links.find((a) => a.dataset.id === id) }); };
    if (still) { swap(); return; }
    hopping = gsap.timeline().to(u.grade.uDim, { value: 0, duration: 0.35, ease: "power2.in" }).add(() => { swap(); gsap.to(u.grade.uDim, { value: 1, duration: 0.7, delay: 0.05, ease: "power2.out" }); });
  }
  const obey = () => { const id = fromAddress(); if (id && dive.id && id !== dive.id) hop(id); else if (id) goIn(id); else goOut(); };
  // Going back in the browser's history takes a moment. Whatever the visitor does meanwhile is written down after it.
  let returning = false; let next = null;
  page.enter = (id, link) => { if (returning) next = id; else if (window.location.hash !== `#${id}`) window.history.pushState({ inside: true }, "", `#${id}`); if (dive.id && dive.id !== id) hop(id); else goIn(id, { link }); };
  page.leave = () => { if (!dive.id || dive.going === 0) return; goOut(); if (returning) next = null; else if (window.history.state?.inside) { returning = true; window.history.back(); } else window.history.replaceState(null, "", window.location.pathname); };
  window.addEventListener("popstate", () => {
    if (!returning) { obey(); return; }
    returning = false; if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    if (next) window.history.pushState({ inside: true }, "", `#${next}`); next = null;
  });

  /* A second world behind the first. */
  async function deeper() {
    const id = dive.id; const w = spec(id); const b = u.byId[id]; const more = $("[data-deeper]", panel); const d = w.deeper;
    if (page.busy || !b.world) return; page.busy = true;
    const on = !page.deep;
    b.first ??= b.world; if (on) b.second ??= await makeWorld(d, small);
    const swap = () => { if (dive.id !== id) return; u.solid.remove(b.world.group); b.set(on ? b.second : b.first); $("h2", panel).textContent = on ? d.name : w.name; $("[data-line]", panel).textContent = on ? d.line : about[id]?.asks ?? w.line; $("[data-facts]", panel).hidden = on; $("[data-how]", panel).textContent = on ? d.how : w.how; $("[data-truth]", panel).textContent = on ? d.truth : w.truth; more.textContent = on ? d.back : d.label; page.deep = on;
      tool?.leave?.(); work.replaceChildren(); $("[data-after]", panel).replaceChildren(); tool = panels[on ? `${id}/deeper` : id]?.(kit(b.world)) ?? null; page.canvas = tool; panel.scrollTop = 0; };
    closer(null);
    if (still) { swap(); page.busy = false; frames(); return; }
    gsap.timeline({ onComplete: () => { page.busy = false; } }).to(b, { bright: 0, duration: 0.45, ease: "power2.in" }).add(swap).to(b, { bright: 1, duration: 0.9, ease: "power2.out" });
  }
  $("[data-deeper]", panel).addEventListener("click", deeper);
  $("[data-back]", panel).addEventListener("click", page.leave);
  document.addEventListener("click", (e) => { const a = e.target.closest?.("[data-enter]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); page.enter(a.dataset.enter, a); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") page.leave(); });

  /* Pointing at, holding and throwing bubbles. On touch a sideways pull holds one; up and down always scrolls. */
  const over = (e) => { const a = e.target.closest?.("a[data-id]"); if (dive.id) return; u.point(a?.dataset.id ?? null); if (a) load(a.dataset.id); if (still) frames(); };
  const off = () => { if (!dive.id) { u.point(null); if (still) frames(); } };
  gates.addEventListener("pointerover", over); gates.addEventListener("pointerleave", off); gates.addEventListener("focusin", over); gates.addEventListener("focusout", off);
  let press = null; let dragged = false;
  gates.addEventListener("pointerdown", (e) => { const a = e.target.closest("a[data-id]"); dragged = false; if (!a || e.button || still) return; press = { id: a.dataset.id, a, x: e.clientX, y: e.clientY, p: e.pointerId, on: false }; });
  window.addEventListener("pointermove", (e) => {
    u.setPointer(e.clientX, e.clientY);
    if (!press || press.p !== e.pointerId) return;
    if (!press.on && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) { press.on = true; dragged = true; press.a.setPointerCapture?.(press.p); root.dataset.holding = ""; u.grab(u.byId[press.id], press.x, press.y); }
    if (press.on) u.drag(e.clientX, e.clientY);
  }, { passive: true });
  const letGo = (e) => { if (!press || press.p !== e.pointerId) return; if (press.on) u.drop(); press = null; delete root.dataset.holding; };
  window.addEventListener("pointerup", letGo); window.addEventListener("pointercancel", letGo);
  gates.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-id]");
    if (dragged) { e.preventDefault(); dragged = false; return; }
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); page.enter(a.dataset.id, a);
  });

  // The page behind a world stays where it was left.
  let left = 0; window.addEventListener("scroll", () => { if (root.dataset.inside && !page.moving) { if (window.scrollY !== left) window.scrollTo({ top: left, behavior: "instant" }); } else left = window.scrollY; });
  /* Pressing on empty space blows a bubble. A touch that turns out to be a scroll blows nothing. */
  const hint = $("[data-hint]"); let puff = null;
  const free = (t) => t === canvas || t === canvas.parentElement || t === gates || t === document.documentElement || t === document.body;
  // Touching an empty bubble bursts it; pulling on one moves it instead.
  let under = null; const feel = (x, y, t) => { const b = !dive.id && free(t) ? u.empty(x, y) : null; if (b !== under) { under = b; if (b) b.shake = Math.max(b.shake, 0.45); canvas.parentElement.style.cursor = b ? "pointer" : ""; } return b; };
  let poke = null;
  window.addEventListener("pointermove", (e) => { if (poke?.p === e.pointerId) { if (!poke.on && !still && e.pointerType !== "touch" && Math.hypot(e.clientX - poke.x, e.clientY - poke.y) > 7) { poke.on = true; u.grab(poke.b, poke.x, poke.y); } if (poke.on) u.drag(e.clientX, e.clientY); } else if (e.pointerType !== "touch" && !e.buttons) feel(e.clientX, e.clientY, e.target); }, { passive: true });
  window.addEventListener("pointerup", (e) => { if (poke?.p !== e.pointerId) return; if (poke.on) u.drop(); else { u.pop(poke.b, poke.x, poke.y); if (still) frames(); } poke = null; });
  window.addEventListener("pointercancel", (e) => { if (poke?.p !== e.pointerId) return; if (poke.on) u.drop(); poke = null; });
  const begin = () => { if (!puff || puff.b) return; puff.b = u.blow(puff.x, puff.y); hint?.setAttribute("data-done", ""); };
  window.addEventListener("pointerdown", (e) => { if (dive.id || e.button || !e.isPrimary || !free(e.target)) return; const b = u.empty(e.clientX, e.clientY); if (b) { poke = { p: e.pointerId, b, x: e.clientX, y: e.clientY, on: false }; b.shake = 1; return; } puff = { p: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), b: null }; if (!still) { if (e.pointerType === "touch") puff.wait = setTimeout(begin, 110); else begin(); } });
  window.addEventListener("pointermove", (e) => { if (puff?.p !== e.pointerId) return; puff.x = e.clientX; puff.y = e.clientY; u.guideBreath(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener("pointerup", (e) => { if (puff?.p !== e.pointerId) return; clearTimeout(puff.wait); const held = (performance.now() - puff.t) / 1000; begin(); if (still) { for (let s = 0; s < held; s += 0.03) u.grow(0.03); } u.release(); puff = null; if (still) frames(); });
  window.addEventListener("pointercancel", (e) => { if (puff?.p !== e.pointerId) return; clearTimeout(puff.wait); if (puff.b) u.release(true); puff = null; });
  canvas.parentElement.addEventListener("contextmenu", (e) => { if (puff) e.preventDefault(); });

  /* Inside: drag to turn the world, tap to touch what is in it. */
  const stage = $("#stage"); let turn = null;
  stage.addEventListener("pointerdown", (e) => { if (!dive.id || e.button) return; if (page.canvas?.down?.(e.clientX, e.clientY)) { turn = { own: true, x: e.clientX, y: e.clientY, far: 0 }; stage.setPointerCapture(e.pointerId); return; } turn = { x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 }; page.holding = true; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", (e) => {
    if (!dive.id) return;
    if (!turn) { page.canvas?.over?.(e.clientX, e.clientY, stage); return; }
    if (turn.own) { turn.far = Math.max(turn.far, Math.hypot(e.clientX - turn.x, e.clientY - turn.y)); page.canvas?.pull?.(e.clientX, e.clientY, turn.far); return; }
    const b = u.byId[dive.id]; const t = (b.turn ??= { v: 0, w: 0 }); const s = Math.max(0.004, (e.timeStamp - turn.t) / 1000); const dx = e.clientX - turn.x; const dy = e.clientY - turn.y; turn.far += Math.hypot(dx, dy);
    b.spin += dx * 0.0062; b.tilt += dy * 0.004; { const q = room(b); b.tilt = Math.max(q[0], Math.min(q[1] + 0.1, b.tilt)); b.spin = Math.max(q[2] - 0.08, Math.min(q[3] + 0.08, b.spin)); } t.v = t.v * 0.6 + ((dx * 0.0062) / s) * 0.4; t.w = t.w * 0.6 + ((dy * 0.004) / s) * 0.4; turn.x = e.clientX; turn.y = e.clientY; turn.t = e.timeStamp; if (still) { t.v = 0; t.w = 0; frames(); }
  });
  const endTurn = (e) => { if (!turn) return; if (turn.own) { const { far } = turn; turn = null; page.canvas?.free?.(e.clientX, e.clientY, far, e.type === "pointerup"); return; } if (turn.far < 6 && e.type === "pointerup") page.canvas?.tap?.(e.clientX, e.clientY); turn = null; page.holding = false; };
  stage.addEventListener("pointerup", endTurn); stage.addEventListener("pointercancel", endTurn);
  const ray = new Raycaster();
  /** The named part of a Blender scene under a point of the screen. */
  page.part = (x, y) => { const w = u.byId[dive.id]?.world; if (!w?.nodes) return null; ray.setFromCamera({ x: (x / u.size.w) * 2 - 1, y: 1 - (y / u.size.h) * 2 }, u.camera); const hit = ray.intersectObject(w.group, true)[0]; let o = hit?.object; while (o && !w.nodes[o.name]) o = o.parent; return o?.name ?? null; };
  const seeAt = new Vector3(); page.see = (p) => { seeAt.copy(p).project(u.camera); return { x: (seeAt.x * 0.5 + 0.5) * u.size.w, y: (0.5 - seeAt.y * 0.5) * u.size.h }; };

  const wake = () => { if (still) return; if (page.visible && !document.hidden) u.start(); else u.stop(); };
  new IntersectionObserver(([e]) => { page.visible = e.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener("visibilitychange", wake);
  let last = "";
  new ResizeObserver(() => { const now = `${canvas.parentElement.clientWidth}x${canvas.parentElement.clientHeight}`; if (now === last) return; last = now; u.resize(); page.onResize?.(); if (still && page.ready) frames(); }).observe(canvas.parentElement);
  document.fonts.ready.then(() => { page.onResize?.(); if (still && page.ready) frames(); });
  u.before.push(follow);

  // The first picture needs only the worlds that can be seen in it. The large one comes first.
  const start = fromAddress(); const first = [...new Set([start, ...ids.slice(0, page.firstWorlds ?? 3)].filter(Boolean))];
  page.visible = true;
  if (still) { await Promise.all(first.map(load)); page.ready = true; frames(); } else wake();
  root.dataset.live = "yes"; window.universe = page;
  if (start) { page.travel?.(start); goIn(start, { quick: true, link: links.find((a) => a.dataset.id === start) }); }
  page.opening?.(gsap);
  await Promise.all(first.map(load));
  page.ready = true; root.dataset.all = "yes"; setTimeout(() => { u.measure = true; }, 1500);
  return page;
}
export { WORLDS, spec };

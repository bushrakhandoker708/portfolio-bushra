import {
  DepthTexture, HalfFloatType, LinearFilter, LinearSRGBColorSpace, Mesh, NoBlending, NormalBlending, OrthographicCamera, PerspectiveCamera,
  PlaneGeometry, Raycaster, Scene, ShaderMaterial, SphereGeometry, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { createDrops } from "./drops";
import { BLUR, BRIGHT, COPY, GLASS_VERTEX, GRADE, QUAD, glassFragment } from "./glsl";

const v3 = () => new Vector3();
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

/**
 * The bubble universe without a composition: physics, glass and light. A prototype
 * supplies the place (its sky or room), the light reflected in the glass, where each
 * bubble lives, and what the camera does.
 *
 * Frame: everything solid is drawn first. Far bubbles then refract that picture, and
 * the nearest bubbles refract a picture that already has the far ones in it.
 */
export function createUniverse({ canvas, env, look, envUniforms = {}, fov = 35, near = 0.1, far = 200 }) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  renderer.debug.checkShaderErrors = Boolean(import.meta.env?.DEV); // asking for errors makes the page wait for the driver
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const solid = new Scene();
  const camera = new PerspectiveCamera(fov, 1, near, far);
  const L = { bloom: 0.5, vignette: 0.35, grain: 0.018, film: 1, bend: 0.5, dispersion: 0.12, lens: 0, glow: 0.05, envGain: 1, stiffness: 11, damping: 4.2, drift: 0.12, magnet: 0.15, tint: [0.8, 0.9, 1], ...look };

  const target = (o = {}) => new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, ...o });
  const back = target({ depthBuffer: true, samples: coarse ? 2 : 4, depthTexture: new DepthTexture(4, 4, UnsignedIntType) });
  const [mid, end, b1, b2, c1, c2] = Array.from({ length: 6 }, () => target());

  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new Mesh(new PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const pass = (fragmentShader, uniforms) => new ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });
  const copy = pass(COPY, { tMain: { value: null } });
  const bright = pass(BRIGHT, { tMain: { value: null }, uStep: { value: new Vector2() } });
  const blur = pass(BLUR, { tMain: { value: null }, uStep: { value: new Vector2() } });
  const grade = pass(GRADE, { tMain: { value: null }, tBloom: { value: b1.texture }, tBloom2: { value: c1.texture }, uTime: { value: 0 }, uBloom: { value: L.bloom }, uVignette: { value: L.vignette }, uGrain: { value: L.grain }, uDim: { value: 1 }, uSun: { value: new Vector3(0.5, 0.5, 0) } });
  const draw = (material, to) => { quad.material = material; renderer.setRenderTarget(to); renderer.render(quad, flat); };

  const sphere = new SphereGeometry(1, coarse ? 64 : 112, coarse ? 48 : 80);
  const glass = new Scene();
  const bubbles = [];
  const byId = {};
  const size = { w: 1, h: 1, dpr: 1 };
  let quality = 1;

  function addBubble({ id, r, home, world = null, depth = 0, drift = 1, look: own = {} }) {
    const o = { ...L, ...own };
    const material = new ShaderMaterial({
      vertexShader: GLASS_VERTEX, fragmentShader: glassFragment(env), transparent: true, depthTest: false, depthWrite: false, blending: NormalBlending,
      uniforms: {
        tBack: { value: null }, tDepth: { value: back.depthTexture }, uRes: { value: new Vector2(back.width, back.height) }, uView: { value: camera.matrixWorldInverse }, uProj: { value: camera.projectionMatrix },
        uCentre: { value: v3() }, uVel: { value: v3() }, uTint: { value: v3().fromArray(o.tint) }, uRadius: { value: r }, uTime: { value: 0 }, uSeed: { value: bubbles.length * 3.71 }, uSoft: { value: 0 }, uShake: { value: 0 }, uDent: { value: new Vector4(0, 1, 0, 0) }, uPop: { value: new Vector4(0, 1, 0, 0) }, uLamp: { value: [0, 1, 2].map(() => new Vector4()) }, uLampC: { value: [0, 1, 2].map(v3) }, ...envUniforms,
        uLens: { value: o.lens }, uBend: { value: o.bend }, uDisp: { value: o.dispersion }, uFilm: { value: o.film }, uFade: { value: 1 }, uLit: { value: 0 }, uInner: { value: v3() }, uInner2: { value: v3() }, uGlow: { value: o.glow }, uEnvGain: { value: o.envGain }, uNear: { value: near }, uFar: { value: far },
      },
    });
    const mesh = new Mesh(sphere, material);
    mesh.frustumCulled = false;
    glass.add(mesh);
    const b = { id, r, home: v3().copy(home), pos: v3().copy(home), vel: v3(), pull: v3(), world: null, depth, drift, mesh, u: material.uniforms, hover: 0, want: 0, fade: 1, scale: 1, shake: 0, held: false, seed: bubbles.length * 2.39, inner: 1, clip: 1, spin: 0, tilt: 0, closed: 0, bright: 1, face: 0.8, glow: v3(), offset: v3(), flee: v3(), sway: v3(), swayV: v3(), dir: new Vector3(0, 1, 0), dentAt: v3(), dent: 0, dentV: 0, press: 0, set(w) { b.world = w; solid.add(w.group); } };
    if (world) b.set(world);
    bubbles.push(b);
    if (id) byId[id] = b;
    return b;
  }

  /* Pointer: a ray through the universe. Bubbles near it lean towards it. */
  const ray = new Raycaster();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, on: false };
  const [a, c, f, g, e1, e2, e3] = Array.from({ length: 7 }, v3);
  const setPointer = (x, y) => { pointer.x = (x / size.w) * 2 - 1; pointer.y = 1 - (y / size.h) * 2; pointer.on = true; };
  const point = (id) => { for (const b of bubbles) b.want = id && b.id === id ? 1 : 0; };

  /*
   * Regions of the screen that belong to the words (in CSS pixels, measured from the page).
   * `keepOut` moves a point of the scene, at its own depth, until a ball of radius r drawn
   * there touches none of them and stays inside the window. Returns how far it had to go, in pixels.
   */
  const zones = []; let stuck = false; // no room was found at the last try
  const axes = () => { e1.setFromMatrixColumn(camera.matrixWorld, 0); e2.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(e3); };
  function keepOut(p, r, margin = 14) {
    axes();
    const deep = Math.max(0.5, g.copy(p).sub(camera.position).dot(e3));
    const px = size.h / (2 * Math.tan((camera.fov * Math.PI) / 360) * deep); // pixels per unit at this depth
    const R = r * px; let x = size.w / 2 + g.dot(e1) * px; let y = size.h / 2 - g.dot(e2) * px; const [x0, y0] = [x, y];
    for (let k = 0; k < 6; k += 1) {
      for (const z of zones) {
        const nx = Math.min(z.x1, Math.max(z.x0, x)); const ny = Math.min(z.y1, Math.max(z.y0, y));
        const dx = x - nx; const dy = y - ny; const d = Math.hypot(dx, dy); const need = R + margin;
        if (d >= need) continue;
        if (d > 0.01) { x += (dx / d) * (need - d); y += (dy / d) * (need - d); } else if (z.y0 > size.h * 0.35) y = z.y0 - need; else y = z.y1 + need;
      }
      const m = Math.min(R + 8, size.w / 2); const tall_ = Math.max(size.h, api.floor); const n = Math.min(R + 8, tall_ / 2);
      x = Math.min(size.w - m, Math.max(m, x)); y = Math.min(tall_ - n, Math.max(n, y));
    }
    stuck = zones.some((z) => Math.hypot(x - Math.min(z.x1, Math.max(z.x0, x)), y - Math.min(z.y1, Math.max(z.y0, y))) < R + margin - 2);
    const [dx, dy] = [x - x0, y - y0];
    if (dx || dy) p.addScaledVector(e1, dx / px).addScaledVector(e2, -dy / px);
    return Math.hypot(dx, dy);
  }

  /* Holding a bubble: it follows the hand in the plane it was in, and keeps its speed when let go. */
  let hand = null;
  const onPlane = (b, x, y, out) => { axes(); ray.setFromCamera({ x: (x / size.w) * 2 - 1, y: 1 - (y / size.h) * 2 }, camera); const deep = g.copy(b.pos).sub(camera.position).dot(e3); return out.copy(camera.position).addScaledVector(ray.ray.direction, deep / ray.ray.direction.dot(e3)); };
  function grab(b, x, y) { hand = { b, off: onPlane(b, x, y, v3()).sub(b.pos).negate() }; b.pull.copy(b.pos); b.held = true; }
  function drag(x, y) { if (!hand) return; const { b, off } = hand; onPlane(b, x, y, c).add(off); keepOut(c, b.r * b.scale, 10); if (!stuck) b.pull.copy(c); }
  function drop() { if (!hand) return; const { b } = hand; hand = null; b.held = false; b.vel.clampLength(0, 7); b.offset.copy(b.pos).addScaledVector(b.vel, 0.22); keepOut(b.offset, b.r * b.scale); if (stuck) b.offset.set(0, 0, 0); else b.offset.sub(b.home); }

  /*
   * Blowing a bubble: press on empty space and the film fills for as long as you hold it, quickly
   * at first and then ever more slowly, like breath. `BLOWN` is how many may float at once; the
   * oldest bursts to make room.
   */
  const BLOWN = 14; const blown = []; let breath = null;
  const SPAN = () => Math.min(size.w, size.h);
  const sizeAfter = (s) => SPAN() * (0.014 + 0.15 * (1 - Math.exp(-s / 1.25))); // radius in pixels
  function blow(x, y, deep = 12) {
    const alive = blown.filter((o) => !o.gone && !o.pop); if (alive.length >= BLOWN) pop(alive[0]);
    const spare = blown.find((o) => o.gone > 1); if (spare) { blown.splice(blown.indexOf(spare), 1); spare.gone = 0; spare.pop = 0; spare.u.uPop.value.w = 0; }
    const b = spare ?? addBubble({ id: null, r: 0.01, home: v3(), depth: 1, drift: 1.6 });
    axes(); ray.setFromCamera({ x: (x / size.w) * 2 - 1, y: 1 - (y / size.h) * 2 }, camera);
    b.pos.copy(camera.position).addScaledVector(ray.ray.direction, deep / ray.ray.direction.dot(e3)); b.pull.copy(b.pos); b.home.copy(b.pos); b.offset.set(0, 0, 0); b.flee.set(0, 0, 0); b.vel.set(0, 0, 0); b.dent = 0; b.dentV = 0; b.shake = 0; b.ghost = false; b.blown = true; b.held = true; b.r = 0.001; b.seed = clock * 1.7;
    blown.push(b); breath = { b, x, y, deep, age: 0, full: false }; return b;
  }
  /*
   * Bursting. Touched, the film tears at that point; the tear crosses a small bubble in about a
   * sixth of a second and a large one in a quarter. The air it held nudges what floats nearby.
   */
  const drops = createDrops({ solid, size, camera }); const hole = v3(); const spot_ = v3();
  function pop(b, x, y) {
    if (!b || b.id || b.gone || b.pop) return;
    const R = b.r * b.scale; b.held = false;
    if (x === undefined) hole.set(Math.random() - 0.5, 1, Math.random() - 0.2).normalize();
    else { axes(); ray.setFromCamera({ x: (x / size.w) * 2 - 1, y: 1 - (y / size.h) * 2 }, camera); const o = g.copy(camera.position).sub(b.pos); const m = o.dot(ray.ray.direction); const q = m * m - o.lengthSq() + R * R; hole.copy(o).addScaledVector(ray.ray.direction, -m - Math.sqrt(Math.max(0, q))).normalize(); }
    b.popTakes = 0.13 + 0.09 * Math.min(1.6, R); b.pop = 0.0001; b.u.uPop.value.set(hole.x, hole.y, hole.z, 0.0001); drops.burst(b, hole, clock, b.popTakes);
    for (const o of bubbles) { if (o === b || o.gone) continue; g.copy(o.pos).sub(b.pos); const d = g.length(); const near_ = 1 - d / (R * 2.4 + o.r * o.scale); if (near_ > 0) { o.vel.addScaledVector(g, (near_ * 0.9 * Math.min(1, R / (o.r * o.scale))) / d); o.shake = Math.max(o.shake, near_ * 0.8); } }
  }
  function burst(dt) {
    drops.step(clock);
    // In a crowd a blown bubble can be pressed over the words with nowhere to go. After a moment it gives in and bursts.
    if (api.guard > 0.01) for (const b of blown) { if (b.held || b.gone || b.pop) { b.caught = 0; continue; } spot_.copy(b.pos); const cut = keepOut(spot_, b.r * b.scale); b.caught = cut > 4 || stuck ? (b.caught ?? 0) + dt : 0; if (b.caught > 2) { b.caught = 0; pop(b); } }
    for (const b of bubbles) {
      if (b.pop) { b.pop += dt / b.popTakes; b.u.uPop.value.w = b.pop; if (b.pop > 1.15) { b.pop = 0; b.gone = 2; b.again = b.blown ? 0 : 8; } } // the ones that belong to the picture return later
      else if (b.again > 0) b.again -= dt; else if (b.gone > 0 && !b.blown) { b.u.uPop.value.w = 0; b.gone = Math.max(0, Math.min(1, b.gone) - dt / 2.5); }
    }
  }
  /** The empty bubble under a point of the screen, the nearest one first. */
  function empty(x, y) { let best = null; for (const b of bubbles) { if (b.id || b.ghost || b.gone || b.pop || b.fade < 0.3) continue; const s = where(b); if (s.front && Math.hypot(s.x - x, s.y - y) < Math.max(s.r, 13) && (!best || s.deep < best.deep)) best = { b, deep: s.deep }; } return best?.b ?? null; }

  const guideBreath = (x, y) => { if (breath) { breath.x = x; breath.y = y; } };
  /** Lets go: the bubble leaves with a shiver and rises a little. `drop_` takes it back instead. */
  function release(drop_) {
    if (!breath) return; const { b } = breath; breath = null; b.held = false;
    if (drop_ || b.r < 0.01) { b.gone = 0.001; b.ghost = true; return; } // also when there was no room to blow one
    b.home.copy(b.pos); axes(); b.home.addScaledVector(e2, b.r * 0.5 + 0.15); if (api.guard > 0.01) { keepOut(b.home, b.r); if (stuck) b.home.copy(b.pos); } b.vel.clampLength(0, 4).addScaledVector(e2, 0.5); b.shake = 0.9;
  }
  function breathe(dt) {
    for (const b of blown) if (b.gone > 0) { b.gone += dt * 4; if (b.gone > 1) { b.r = 0.0001; } }
    if (!breath) return;
    const { b } = breath; breath.age += dt; onPlane(b, breath.x, breath.y, c);
    const unit = size.h / (2 * Math.tan((camera.fov * Math.PI) / 360) * breath.deep); const want = sizeAfter(breath.age) / unit;
    if (api.guard > 0.01) keepOut(c, want, 10); if (api.guard < 0.01 || !stuck) { b.pull.copy(c); b.r = want; } // it stops growing where there is no more room
    b.shake = Math.max(b.shake, 0.12);
  }

  const TICK = 1 / 120; let rest = 0;
  const aim = (b, out) => out.copy(b.home).add(b.offset).addScaledVector(b.flee, api.scatter);
  function tick(h, time) {
    for (const b of bubbles) {
      const R = b.r * b.scale;
      // Warm air under a light thing: slow, uneven, and never twice the same.
      const w = L.drift * b.drift * Math.min(1, R) * (1 - 0.9 * b.closed); const s = b.seed;
      aim(b, f);
      f.x += (Math.sin(time * 0.31 + s) + 0.5 * Math.sin(time * 0.173 + s * 2.7)) * w; f.y += (Math.sin(time * 0.43 + s * 1.7) + 0.6 * Math.sin(time * 0.257 + s * 3.1)) * w; f.z += Math.cos(time * 0.27 + s * 2.3) * w;
      if (api.guard > 0.01 && !b.held) { a.copy(b.pos); if (keepOut(a, R, 8) > 0.5 && !stuck) f.lerp(a, 0.8 * api.guard); }
      f.sub(b.pos);
      if (pointer.on && !coarse && b.id && !b.held && !hand && b.closed < 0.05) {
        ray.ray.closestPointToPoint(b.pos, a); a.sub(b.pos);
        const reach = a.length() / (R * 1.9);
        if (reach < 1) f.addScaledVector(a, L.magnet * (1 - reach * reach));
      }
      if (b.held) f.copy(b.pull).sub(b.pos).multiplyScalar(90).addScaledVector(b.vel, -15); else f.multiplyScalar(L.stiffness).addScaledVector(b.vel, -L.damping);
      b.vel.addScaledVector(f, h);
      // What is inside hangs loosely: it is left behind when the glass sets off, and swings on when it stops.
      b.swayV.addScaledVector(b.sway, -46 * h).addScaledVector(b.swayV, -5.2 * h).addScaledVector(f, -0.16 * h); b.sway.addScaledVector(b.swayV, h).clampLength(0, 0.16);
      b.press = 0;
    }
    for (let i = 0; i < bubbles.length; i += 1) for (let j = i + 1; j < bubbles.length; j += 1) {
      const p = bubbles[i]; const q = bubbles[j];
      if (p.ghost || q.ghost || p.gone > 0.5 || q.gone > 0.5 || p.pop || q.pop) continue;
      const [P, Q] = [p.r * p.scale, q.r * q.scale]; const gap = (P + Q) * 1.02;
      a.copy(p.pos).sub(q.pos);
      const d = a.length();
      if (d >= gap || d < 0.0001) continue;
      const soft = Math.min(P, Q); const deepIn = (gap - d) / soft;
      a.multiplyScalar(1 / d); const closing = c.copy(p.vel).sub(q.vel).dot(a);
      const push = (deepIn * 60 * soft - closing * 5) * h; const m = Q ** 3 / (P ** 3 + Q ** 3);
      if (!p.held) p.vel.addScaledVector(a, push * m); if (!q.held) q.vel.addScaledVector(a, -push * (1 - m));
      if (deepIn > p.press) { p.press = deepIn * Math.min(1, Q / P); p.dentAt.copy(a).negate(); }
      if (deepIn > q.press) { q.press = deepIn * Math.min(1, P / Q); q.dentAt.copy(a); }
      if (closing < -0.5) { p.shake = Math.max(p.shake, Math.min(1, -closing * 0.4)); q.shake = Math.max(q.shake, Math.min(1, -closing * 0.4)); }
    }
    for (const b of bubbles) {
      b.pos.addScaledVector(b.vel, h);
      b.dentV += ((Math.min(0.5, b.press * 1.3) - b.dent) * 180 - b.dentV * 11) * h; b.dent += b.dentV * h;
      if (api.guard > 0.01 && !b.held) { a.copy(b.pos); if (keepOut(a, b.r * b.scale, 3) > 0.2 && !stuck) { c.copy(a).sub(b.pos).normalize(); const into = b.vel.dot(c); if (into < 0) b.vel.addScaledVector(c, -into); b.pos.lerp(a, 0.12 * api.guard); } }
      // Pressed against something, it gives up the place it wanted and settles for the one it has.
      if (!b.held && (b.press > 0 || b.offset.lengthSq() > 0)) { if (b.press > 0) { aim(b, a); b.offset.addScaledVector(a.subVectors(b.pos, a), 1.6 * h); } else b.offset.multiplyScalar(1 - 0.03 * h); }
      if (b.press > 0) b.dir.lerp(b.dentAt, ease(14, h)).normalize();
    }
  }
  function physics(dt, time) {
    pointer.sx += (pointer.x - pointer.sx) * ease(2.6, dt);
    pointer.sy += (pointer.y - pointer.sy) * ease(2.6, dt);
    breathe(dt); burst(dt); ray.setFromCamera(pointer, camera);
    // The same small step whatever the screen's refresh rate, so the motion is the same on every machine.
    rest = Math.min(rest + dt, 0.1);
    while (rest >= TICK) { tick(TICK, time - rest); rest -= TICK; }
  }

  const lit = [];
  function place(dt, time) {
    for (const b of bubbles) {
      const was = b.hover;
      b.hover += (b.want - b.hover) * ease(5, dt);
      if (b.want && was < 0.02) b.shake = Math.max(b.shake, 0.7);
      b.shake *= Math.exp(-2.2 * dt);
      b.scale = 1 + 0.035 * b.hover * (1 - b.closed);
      const R = b.r * b.scale;
      const u = b.u;
      u.uCentre.value.copy(b.pos); u.uVel.value.copy(b.vel).multiplyScalar(1 / Math.max(R, 0.4)); u.uRadius.value = R; u.uTime.value = time; u.uShake.value = b.shake; u.uFade.value = b.fade * (b.gone ? Math.max(0, 1 - b.gone) : 1); u.uDent.value.set(b.dir.x, b.dir.y, b.dir.z, b.dent);
      // The three nearest worlds light this film.
      lit.length = 0; for (const o of bubbles) if (o !== b && o.world && o.bright * (o.veil ?? 1) * o.fade > 0.05) { o.near_ = o.pos.distanceTo(b.pos) / o.r; lit.push(o); }
      lit.sort((x, y) => x.near_ - y.near_);
      for (let i = 0; i < 3; i += 1) { const o = lit[i]; if (o) { u.uLamp.value[i].set(o.pos.x, o.pos.y, o.pos.z, o.r); u.uLampC.value[i].copy(o.glow).multiplyScalar(o.bright * (o.veil ?? 1)); } else u.uLampC.value[i].set(0, 0, 0); }
      u.uLit.value = b.world ? b.bright * (b.veil ?? 1) * (1 - 0.75 * b.closed) * (1 + 0.5 * b.hover) : 0;
      const w = b.world;
      if (!w) continue;
      w.group.position.copy(b.pos).addScaledVector(b.sway, R * 0.75);
      w.group.scale.setScalar(R * b.inner);
      // The world inside keeps showing its front, and turns a little as the eye moves past it.
      a.copy(b.watch ?? camera.position).sub(b.pos);
      w.group.rotation.y = Math.atan2(a.x, a.z) * b.face + pointer.sx * 0.12 * (1 - b.closed) + b.spin + Math.sin(time * 0.21 + b.seed) * 0.06 * (1 - b.closed) + b.sway.x * 1.1;
      w.group.rotation.x = 0.1 - Math.atan2(a.y, Math.hypot(a.x, a.z)) * 0.5 - pointer.sy * 0.07 * (1 - b.closed) + b.tilt + b.sway.z * 0.6;
      w.group.rotation.z = -b.sway.x * 0.9;
      w.uniforms.uClip.value.set(b.pos.x, b.pos.y, b.pos.z, R * 0.975 * b.clip);
      w.uniforms.uShade.value = 0.86 + 0.14 * Math.min(1, Math.max(0, (b.clip - 1) * 1.5));
      w.uniforms.uGain.value = (w.gain ?? 1) * b.bright * (b.veil ?? 1) * (1 + b.hover * 0.22 * (1 - b.closed));
      w.uniforms.uTime.value = time; w.uniforms.uSize.value = R;
      w.group.visible = b.inner > 0.01 && b.bright * (b.veil ?? 1) > 0.01 && b.fade + b.clip > 0.02;
      if (w.group.visible) w.step?.(time, b.hover, dt, pointer);
    }
  }

  const before = [];
  function render(time) {
    renderer.info.reset();
    for (const fn of before) fn(renderer, time);
    renderer.setRenderTarget(back);
    renderer.clear();
    renderer.render(solid, camera);
    const groups = [[], []];
    for (const b of bubbles) { b.away = b.pos.distanceTo(camera.position); groups[b.depth ? 1 : 0].push(b); }
    const layer = (list, from, to) => {
      copy.uniforms.tMain.value = from.texture; draw(copy, to);
      for (const b of bubbles) b.mesh.visible = false;
      for (const b of list) { b.mesh.visible = b.fade > 0.002 && b.r > 0.0005 && !(b.gone >= 1); b.mesh.renderOrder = -b.away; b.u.tBack.value = from.texture; }
      renderer.render(glass, camera);
    };
    layer(groups[0], back, mid);
    let last = mid;
    if (groups[1].length) { layer(groups[1], mid, end); last = end; }
    bright.uniforms.tMain.value = last.texture; bright.uniforms.uStep.value.set(1.3 / size.w, 1.3 / size.h); draw(bright, b1);
    const soft = (p, q, k) => {
      blur.uniforms.tMain.value = p.texture; blur.uniforms.uStep.value.set(k / p.width, 0); draw(blur, q);
      blur.uniforms.tMain.value = q.texture; blur.uniforms.uStep.value.set(0, k / p.height); draw(blur, p);
    };
    soft(b1, b2, 1);
    copy.uniforms.tMain.value = b1.texture; draw(copy, c1);
    soft(c1, c2, 1); soft(c1, c2, 1.7);
    grade.uniforms.tMain.value = last.texture; grade.uniforms.uTime.value = time;
    draw(grade, null);
  }

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    size.w = Math.max(1, Math.round(box.width)); size.h = Math.max(1, Math.round(box.height));
    size.dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.6 : 1.75) * quality;
    renderer.setPixelRatio(size.dpr); renderer.setSize(size.w, size.h, false);
    const w = Math.round(size.w * size.dpr); const h = Math.round(size.h * size.dpr);
    for (const t of [back, mid, end]) t.setSize(w, h);
    for (const t of [b1, b2]) t.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    for (const t of [c1, c2]) t.setSize(Math.ceil(w / 14), Math.ceil(h / 14));
    for (const b of bubbles) b.u.uRes.value.set(w, h);
    camera.aspect = size.w / size.h; camera.clearViewOffset(); api.slid = 0;
  }

  /** Moves the whole picture up by some pixels, so that it scrolls with the words. Places are kept in the page's own pixels, where nothing has moved. */
  function slide(px) { if (Math.abs(px - api.slid) < 0.05) return; api.slid = px; if (px) camera.setViewOffset(size.w, size.h, 0, px, size.w, size.h); else camera.clearViewOffset(); }

  /** Where a bubble is on the screen, in CSS pixels. */
  function where(b) {
    a.copy(b.pos).project(camera);
    const deep = Math.max(0.1, c.copy(b.pos).sub(camera.position).dot(camera.getWorldDirection(f)));
    return { x: (a.x * 0.5 + 0.5) * size.w, y: (0.5 - a.y * 0.5) * size.h, r: (b.r * b.scale * size.h) / (2 * Math.tan((camera.fov * Math.PI) / 360) * deep), front: deep > 0.2, deep };
  }

  let running = false; let raf = 0; let last = 0; let clock = 20; let slow = 0; let count = 0;
  const ticks = [];
  function step(dt) {
    clock += dt;
    for (const t of ticks) t(dt, clock);
    camera.updateMatrixWorld();
    physics(dt, clock); place(dt, clock); render(clock);
  }
  /** Has the graphics driver translate shaders without holding up the page. Without a part, the glass, sky and finishing passes. */
  const warm = async (part) => { const gap = () => new Promise((f) => { setTimeout(f, 0); }); if (part) { await renderer.compileAsync(part, camera, solid); return; } const all = [renderer.compileAsync(glass, camera)]; await gap(); all.push(renderer.compileAsync(solid, camera)); for (const m of [copy, bright, blur, grade]) { quad.material = m; all.push(renderer.compileAsync(quad, flat)); } await Promise.all(all); }; // the driver translates them side by side
  /** Lets everything come to rest and draws it once, for people who asked for stillness. */
  function settle(n = 40) { for (let i = 0; i < n; i += 1) { clock += 0.03; for (const t of ticks) t(0.03, clock); camera.updateMatrixWorld(); physics(0.03, clock); place(0.03, clock); } step(0.0001); }
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    step(dt);
    // A machine that cannot keep up gets fewer pixels, never fewer bubbles.
    if (!api.measure) return;
    count += 1; slow += dt;
    if (count === 50) { if (slow / 50 > 0.0235 && quality > 0.55) { quality *= 0.82; resize(); } count = 0; slow = 0; }
  }
  const api = {
    measure: false, scatter: 0, guard: 0, floor: 0, slid: 0, slide, zones, keepOut, pop, empty, blow, release, grow: breathe, guideBreath, sizeAfter, blown, grab, drag, drop, renderer, solid, glass, camera, bubbles, byId, size, pointer, look: L, grade: grade.uniforms, ticks, before, coarse, back,
    addBubble, setPointer, point, where, resize, step, settle, warm,
    start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    get quality() { return quality; },
  };
  return api;
}

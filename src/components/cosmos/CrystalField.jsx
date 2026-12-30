import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { COLOURS } from "./colours";

/*
 * The crystals behind the art page. They fill the window behind the paintings and the words, follow
 * the scroll more slowly than the page does, and keep clear of one another.
 *
 *   tap         energises a crystal; three quick taps turn it into bubbles, and it grows back
 *   mouse       a crystal under the pointer waits and glows; it can be picked up and thrown
 *   words       whatever is behind a line of text turns faint, so the text stays easy to read
 *
 * The canvas lies under the page, so the whole window is listened to and anything on a link, a button
 * or a painting is left alone. Everything lives in one frame loop; React draws the scene once.
 */
const GEOS = [
  new THREE.OctahedronGeometry(1.1, 0),
  new THREE.IcosahedronGeometry(1, 0),
  new THREE.DodecahedronGeometry(0.95, 0),
  new THREE.TetrahedronGeometry(1.2, 0),
];
const EDGES = GEOS.map((g) => new THREE.EdgesGeometry(g, 12));
const { lavender, gold, sky, teal, rose } = COLOURS;

// lane: where it belongs across the window, −1 to 1. from: how far down it starts, 0 to 1.
// size: its radius. follow: how much of the scroll it takes part in, which reads as depth.
const SET = [
  { lane: 0.02, from: 0.2, size: 0.5, follow: 0.34, shape: 2, colour: sky },
  { lane: -0.9, from: 0.86, size: 0.62, follow: 0.42, shape: 1, colour: gold },
  { lane: 0.93, from: 0.62, size: 0.56, follow: 0.38, shape: 0, colour: rose },
  { lane: -0.34, from: 0.1, size: 0.42, follow: 0.24, shape: 3, colour: teal },
  { lane: -0.16, from: 0.78, size: 0.66, follow: 0.46, shape: 0, colour: lavender },
  { lane: 0.6, from: 0.96, size: 0.52, follow: 0.32, shape: 2, colour: gold },
  { lane: -0.62, from: 0.5, size: 0.36, follow: 0.2, shape: 1, colour: lavender },
  { lane: 0.36, from: 0.44, size: 0.4, follow: 0.26, shape: 3, colour: rose },
  { lane: 0.8, from: 0.12, size: 0.38, follow: 0.22, shape: 1, colour: teal },
];
const BUBBLES = 14; // per crystal
const BUBBLE_LIFE = 2.6;
const CONTROLS = "a, button, input, select, textarea, label, dialog, .site-header, .site-footer";
const WORDS = "main :is(h1, h2, .lede, .plaque, .scene-toggle, .playroom p), .further__words";
const damp = THREE.MathUtils.damp;

/** Every line of text on the page, in page coordinates. */
function lines() {
  const out = [];
  const range = document.createRange();
  document.querySelectorAll(WORDS).forEach((el) => {
    range.selectNodeContents(el);
    for (const r of range.getClientRects()) if (r.width > 1) out.push([r.left, r.top + window.scrollY, r.right, r.bottom + window.scrollY]);
  });
  return out;
}

function Field({ moving, api, onReady }) {
  const { get, invalidate } = useThree();
  const groups = useRef([]);
  const bubbles = useRef(null);
  const field = useMemo(() => ({
    items: SET.map((s, i) => ({ ...s, x: 0, y: 0, vx: 0, vy: 0, placed: false, energy: 0, hover: 0, grow: 0, shade: 1, gone: 0, taps: [], phase: i * 1.7 })),
    drops: [], words: [], scroll: 0, clock: 0, scale: 1, mouse: null, held: null, travelled: 0, slow: 0,
  }), []);
  const live = useRef(moving);
  useEffect(() => { live.current = moving; if (!moving) field.held = null; invalidate(); }, [moving, field, invalidate]);

  useEffect(() => {
    const root = document.documentElement;
    const toWorld = (e) => {
      const { size, viewport } = get();
      return [(e.clientX / size.width - 0.5) * viewport.width, (0.5 - e.clientY / size.height) * viewport.height];
    };
    /** The crystal at this point, unless something of the page is there first. */
    const at = (e) => {
      if (!live.current || !(e.target instanceof Element) || e.target.closest(CONTROLS)) return null;
      const [x, y] = toWorld(e);
      const finger = 24 / (get().size.height / get().viewport.height);
      let best = null;
      let least = Infinity;
      for (const c of field.items) {
        const d = Math.hypot(c.x - x, c.y - y);
        if (!c.gone && d < Math.max(finger, c.size * field.scale) && d < least) { best = c; least = d; }
      }
      return best;
    };
    const burst = (c) => {
      c.gone = 3.2;
      for (let i = 0; i < BUBBLES; i += 1)
        field.drops.push({ x: c.x, y: c.y, z: 0, vx: (Math.random() - 0.5) * 2.6, vy: Math.random() * 2 + 0.4, vz: (Math.random() - 0.5) * 2, s: (0.07 + Math.random() * 0.13) * field.scale, age: 0, colour: c.colour });
      // The others feel it.
      for (const o of field.items) {
        const d = Math.hypot(o.x - c.x, o.y - c.y);
        if (o !== c && d > 0.01 && d < 3) { const push = (3 - d) * 0.7; o.vx += ((o.x - c.x) / d) * push; o.vy += ((o.y - c.y) / d) * push; }
      }
    };
    const tap = (c) => {
      const now = performance.now();
      c.energy = 1;
      c.taps = [...c.taps.filter((t) => now - t < 900), now];
      if (c.taps.length >= 3) { c.taps = []; burst(c); }
    };
    api.current = { tapAll: () => field.items.filter((c) => !c.gone).forEach(tap) };

    const down = (e) => {
      field.travelled = 0;
      if (e.pointerType !== "mouse" || e.button) return;
      const c = at(e);
      // Words can still be selected: a crystal behind them can be tapped but not picked up.
      if (c && !e.target.closest("h1, h2, p")) { [c.tx, c.ty] = toWorld(e); field.held = c; root.dataset.crystal = "held"; }
    };
    const noSelection = (e) => { if (field.held) e.preventDefault(); };
    const move = (e) => {
      if (e.pointerType !== "mouse") return;
      const [x, y] = toWorld(e);
      const last = field.mouse;
      field.mouse = { x, y, free: e.target instanceof Element && !e.target.closest(CONTROLS) };
      if (!last || !live.current) return;
      field.travelled += Math.hypot(e.movementX, e.movementY);
      if (field.held) { field.held.tx = x; field.held.ty = y; return; }
      // A quick pass through empty space stirs whatever is close.
      const dx = THREE.MathUtils.clamp(x - last.x, -0.5, 0.5);
      const dy = THREE.MathUtils.clamp(y - last.y, -0.5, 0.5);
      if (field.mouse.free) for (const c of field.items) { const near = 1 - Math.hypot(c.x - x, c.y - y) / 1.5; if (near > 0) { c.vx += dx * near * 0.5; c.vy += dy * near * 0.5; } }
    };
    const up = () => { field.held = null; };
    const leave = () => { field.held = null; field.mouse = null; };
    const click = (e) => { if (field.travelled > 6) return; const c = at(e); if (c) tap(c); };
    const on = [["pointerdown", down], ["mousedown", noSelection], ["pointermove", move], ["pointerup", up], ["pointercancel", leave], ["blur", leave], ["click", click]];
    on.forEach(([name, fn]) => window.addEventListener(name, fn));
    root.addEventListener("pointerleave", leave);

    // Where the words are. They move when the page changes height and as pieces settle after a scroll.
    let timer = 0;
    const measure = () => { window.clearTimeout(timer); timer = window.setTimeout(() => { field.words = lines(); invalidate(); }, 180); };
    const watcher = new ResizeObserver(measure);
    watcher.observe(document.getElementById("main"));
    window.addEventListener("scroll", measure, { passive: true });
    field.words = lines();
    return () => {
      on.forEach(([name, fn]) => window.removeEventListener(name, fn));
      root.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", measure);
      watcher.disconnect();
      window.clearTimeout(timer);
      api.current = null;
      delete root.dataset.crystal;
    };
  }, [api, field, get, invalidate]);

  useEffect(() => { onReady(); }, [onReady]);

  const place = useMemo(() => new THREE.Object3D(), []);
  const paint = useMemo(() => new THREE.Color(), []);

  useFrame((state, real) => {
    const dt = Math.min(real, 1 / 30);
    const { width: W, height: H } = state.viewport;
    const px = state.size.height / H;
    const scale = THREE.MathUtils.clamp(W / 9, 0.62, 1.15);
    const run = live.current;
    const scrolled = window.scrollY;
    const first = !field.items[0].placed;
    const step = first || !run ? 0 : THREE.MathUtils.clamp((scrolled - field.scroll) / px, -H, H);
    field.scroll = scrolled;
    field.scale = scale;
    field.clock += run ? dt : 0;
    // A machine that cannot keep up draws fewer pixels.
    if (run && state.viewport.dpr > 1) { field.slow = damp(field.slow, real > 1 / 40 ? 1 : 0, 1, dt); if (field.slow > 0.8) state.setDpr(1); }

    const over = run && field.mouse?.free && !field.held
      ? field.items.reduce((best, c) => { const d = Math.hypot(c.x - field.mouse.x, c.y - field.mouse.y); return !c.gone && d < c.size * scale && d < (best?.d ?? Infinity) ? { c, d } : best; }, null)?.c
      : null;
    const root = document.documentElement;
    const cursor = field.held ? "held" : over ? "over" : undefined;
    if (root.dataset.crystal !== cursor) { if (cursor) root.dataset.crystal = cursor; else delete root.dataset.crystal; }

    /** Whether a circle here lies behind a line of text. */
    const covered = (x, y, r) => {
      const cx = (x + W / 2) * px;
      const cy = (H / 2 - y) * px + scrolled;
      return field.words.some(([l, t, right, b]) => Math.hypot(cx - THREE.MathUtils.clamp(cx, l, right), cy - THREE.MathUtils.clamp(cy, t, b)) < r * px);
    };

    field.items.forEach((c, i) => {
      const r = c.size * scale;
      const reach = H / 2 + r * 1.5;
      if (first) { c.x = c.lane * (W / 2 - r * 0.4); c.y = H / 2 - c.from * H; c.placed = true; if (!run) c.grow = 1; }
      if (run && c.gone) { c.gone = Math.max(0, c.gone - dt); if (!c.gone) { c.grow = 0; c.energy = 0; } }
      if (run) {
        if (c === field.held) {
          // Follows the hand closely; what is left of the speed is the throw.
          const k = Math.min(1, dt * 16);
          const nx = c.x + (c.tx - c.x) * k;
          const ny = c.y + (c.ty - c.y) * k;
          c.vx = damp(c.vx, THREE.MathUtils.clamp((nx - c.x) / dt, -14, 14), 14, dt);
          c.vy = damp(c.vy, THREE.MathUtils.clamp((ny - c.y) / dt, -14, 14), 14, dt);
          c.x = nx;
          c.y = ny;
        } else {
          const calm = Math.exp(-(c === over ? 7 : 0.8) * dt);
          c.vx = (c.vx + (c.lane * (W / 2 - r * 0.4) - c.x) * 0.3 * dt) * calm;
          c.vy = (c.vy + Math.sin(field.clock * 0.35 + c.phase) * 0.09 * dt) * calm;
          c.x += c.vx * dt;
          c.y += c.vy * dt + step * c.follow;
          if (c.y > reach) c.y -= 2 * reach;
          if (c.y < -reach) c.y += 2 * reach;
          const wall = W / 2 - r * 0.2;
          if (Math.abs(c.x) > wall) { c.x = Math.sign(c.x) * wall; c.vx *= -0.6; }
        }
      }
      // Bumping: they never share a place, so each stays easy to pick out.
      for (let j = 0; run && j < i; j += 1) {
        const o = field.items[j];
        if (c.gone || o.gone) continue;
        const dx = c.x - o.x;
        const dy = c.y - o.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const deep = (c.size + o.size) * scale * 1.04 - d;
        if (deep <= 0) continue;
        const nx = dx / d;
        const ny = dy / d;
        const closing = (c.vx - o.vx) * nx + (c.vy - o.vy) * ny;
        const kick = (closing < 0 ? -closing * 0.9 : 0) + deep * 6 * dt;
        const a = c === field.held ? 0 : o === field.held ? 2 : 1;
        c.vx += nx * kick * a; c.vy += ny * kick * a; o.vx -= nx * kick * (2 - a); o.vy -= ny * kick * (2 - a);
      }
      c.energy = damp(c.energy, 0, 1.6, dt);
      c.hover = damp(c.hover, c === over || c === field.held ? 1 : 0, 9, dt);
      c.grow = run ? damp(c.grow, c.gone ? 0 : 1, 3, dt) : c.grow;

      const behind = covered(c.x, c.y, r * 1.05);
      c.shade = run && !first ? damp(c.shade, behind ? 0.3 : 1, 5, dt) : behind ? 0.3 : 1;

      const g = groups.current[i];
      if (!g) return;
      const speed = Math.min(6, Math.hypot(c.vx, c.vy));
      g.visible = !c.gone;
      g.position.set(c.x, c.y, 0);
      if (run) { g.rotation.x += dt * (0.18 + c.energy * 7 + speed * 0.5); g.rotation.y += dt * (0.26 + c.energy * 9 + speed * 0.4); }
      g.scale.setScalar(Math.max(0.001, r * c.grow * (1 + c.energy * 0.22 + c.hover * 0.07)));
      const [body, edge] = g.children;
      body.material.opacity = (0.26 + c.hover * 0.1 + c.energy * 0.4) * c.shade;
      body.material.emissiveIntensity = 0.2 + c.hover * 0.4 + c.energy * 0.9;
      edge.material.opacity = 0.88 * c.shade;
    });

    const mesh = bubbles.current;
    field.drops = field.drops.filter((p) => p.age < BUBBLE_LIFE);
    field.drops.forEach((p, i) => {
      if (run) {
        p.age += dt;
        const slow = Math.pow(0.5, dt);
        p.vx *= slow; p.vz *= slow; p.vy = p.vy * slow + 0.4 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt + step * 0.5; p.z += p.vz * dt;
      }
      place.position.set(p.x, p.y, p.z);
      place.scale.setScalar(p.s * Math.min(1, p.age * 12) * Math.min(1, (BUBBLE_LIFE - p.age) * 1.4));
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
      p.shade = damp(p.shade ?? 1, covered(p.x, p.y, p.s) ? 0.22 : 1, 9, dt);
      mesh.setColorAt(i, paint.set(p.colour).multiplyScalar(p.shade));
    });
    mesh.count = field.drops.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <>
      {SET.map((c, i) => (
        <group key={i} ref={(g) => { groups.current[i] = g; }} rotation={[i * 0.9, i * 1.3, 0]} scale={0.001}>
          <mesh geometry={GEOS[c.shape]}>
            <meshStandardMaterial color={c.colour} emissive={c.colour} emissiveIntensity={0.2} transparent opacity={0.26} roughness={0.2} metalness={0.4} depthWrite={false} />
          </mesh>
          <lineSegments geometry={EDGES[c.shape]}>
            <lineBasicMaterial color={c.colour} transparent opacity={0.88} />
          </lineSegments>
        </group>
      ))}
      <instancedMesh ref={bubbles} args={[undefined, undefined, SET.length * BUBBLES * 2]} frustumCulled={false}>
        <sphereGeometry args={[1, 18, 14]} />
        <meshPhysicalMaterial roughness={0.05} clearcoat={1} transparent opacity={0.72} depthWrite={false} />
      </instancedMesh>
    </>
  );
}

export default function CrystalField({ moving, api, onReady }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 10], fov: 40 }}
      frameloop={moving ? "always" : "demand"}
      resize={{ scroll: false }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      style={{ pointerEvents: "none" }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} />
      <pointLight position={[-4, -2, 3]} intensity={18} color={lavender} />
      <Field moving={moving} api={api} onReady={onReady} />
    </Canvas>
  );
}

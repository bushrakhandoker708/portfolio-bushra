import { BackSide, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Scene, SphereGeometry, SRGBColorSpace, TextureLoader } from "three";
import { CITIES, OPENING, beat } from "../data/wayletter.js";
import { clamp, mix, paper2d, random, span } from "./studio.js";
import { envelope, row, strip, tex } from "./paper.js";

/* The city in the envelope. The sheet unfolds sideways, then upwards, and the streets stand up on it. */
const PAINT = import.meta.glob("./art/{bath,cambridge,bristol}.webp", { eager: true, query: "?url", import: "default" });
const SW = 3.7; const SH = 2.8; const SEED = { bath: 11, cambridge: 4, bristol: 31 }; const COLOURS = { bath: ["#dcb99c", "#f0e2c8", "#7c3844"], cambridge: ["#c9b7a6", "#efe3cc", "#24625c"], bristol: ["#d9a88a", "#eee0c6", "#2b3f70"] };
export const KIND = { Music: "#8e2f3c", "Arts & Theatre": "#1f6a62", Sports: "#2f4a8c" };
const spot = (e) => [e.x * 2.1, -0.42 - e.y * 1.35];

/* The map under the city: ink roads that meet at every venue, and one stretch of water. */
function chart(c) {
  const S = 520; const [cv, g] = paper2d(SW * S, SH * S); const X = (x) => (x + SW / 2) * S; const Y = (y) => (SH / 2 - y) * S; const r = random(c.name.length * 77 + 3); const bank = (x) => -0.36 + c.water * 0.5 + Math.sin(x * 1.5 + c.water * 9) * 0.1;
  g.fillStyle = "#dcc9a2"; g.fillRect(0, 0, cv.width, cv.height); for (let i = 0; i < 2600; i += 1) { g.fillStyle = `rgb(120 84 46 / ${r() * 0.05})`; g.fillRect(r() * cv.width, r() * cv.height, 1 + r() * 26, 1 + r() * 2); }
  const shore = (d) => { g.beginPath(); for (let i = 0; i <= 60; i += 1) { const x = -SW / 2 - 0.1 + ((SW + 0.2) * i) / 60; g.lineTo(X(x), Y(bank(x)) + d); } g.stroke(); };
  g.strokeStyle = "#8fa9a8"; g.lineWidth = 92; g.globalAlpha = 0.5; shore(0); g.globalAlpha = 1; g.strokeStyle = "#3a5a5e"; g.lineWidth = 1.6; [-50, 50, -38, 38].forEach(shore);
  const road = (pts, w = 15) => { for (const [col, q] of [["#4d3524", w + 5], ["#f3e6c8", w]]) { g.strokeStyle = col; g.lineWidth = q; g.lineJoin = "round"; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(X(x), Y(y))); g.stroke(); } };
  // The ground plan: small blocks of houses in ink, left out where the water and the streets run.
  for (let y = -1.34; y < 1.3; y += 0.135 + r() * 0.03) for (let x = -1.74; x < 1.74;) { const q = 0.07 + r() * 0.13; if (Math.abs(y - bank(x)) > 0.2 && r() < 0.66 && !(y < -0.95 && (x > 0.7 || x < -1.35))) { g.fillStyle = `rgb(94 62 40 / ${0.09 + r() * 0.15})`; g.fillRect(X(x), Y(y + 0.09 + r() * 0.015), q * S, (0.06 + r() * 0.035) * S); } x += q + 0.03 + (r() < 0.16 ? 0.07 : 0); }
  road([[-SW, -1.22], [SW, -1.22]], 22); for (const x of [-1.6, 0, 1.62]) road([[x, -2], [x, 2]]); for (const e of c.events) { const [x, y] = spot(e); road([[x, -1.22], [x, y]]); road([[x, y], [x < 0 ? -1.6 : 1.62, y]], 10); }
  g.strokeStyle = "#6b4a30"; g.lineWidth = 3; g.strokeRect(34, 34, cv.width - 68, cv.height - 68); g.lineWidth = 1.2; g.strokeRect(46, 46, cv.width - 92, cv.height - 92);
  g.fillStyle = "#4a2d22"; g.font = "92px Bellefair, Georgia, serif"; g.textAlign = "right"; g.fillText(c.name, cv.width - 92, cv.height - 76); g.textAlign = "left";
  g.save(); g.translate(150, cv.height - 130); g.strokeStyle = g.fillStyle; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.stroke(); for (let i = 0; i < 8; i += 1) { g.save(); g.rotate((i * Math.PI) / 4); const l = i % 2 ? 30 : 58; g.beginPath(); g.moveTo(0, -l); g.lineTo(6, -8); g.lineTo(-6, -8); g.fill(); g.restore(); } g.restore(); return tex(cv);
}

export function cityScene(studio, canvas, on) {
  const scene = new Scene(); const camera = studio.camera(28); const { lamp } = studio.desk(scene, { colour: "#33271f", reach: 8.5, size: 4.4 }); const world = new Group(); scene.add(world);
  const env = envelope(studio, "celestial"); const lying = new Group(); lying.rotation.x = -Math.PI / 2; lying.add(env.object); world.add(lying);
  // The sheet, in four quarters: the right half folds over the left, the upper half over the lower.
  const sheet = new Group(); sheet.visible = false; world.add(sheet); sheet.userData.name = "sheet"; const face = studio.card("#e6ded0", { bumpScale: 0.3 }); const plain = studio.card("#e9dabb", { side: BackSide }); const w = SW / 2; const h = SH / 2;
  const quarter = (i, j, to, x, y) => { const geo = new PlaneGeometry(w, h); const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, (uv.getX(k) + i) / 2, (uv.getY(k) + j) / 2); for (const m of [face, plain]) { const q = new Mesh(geo, m); q.position.set(x, y, 0); q.castShadow = q.receiveShadow = true; to.add(q); } };
  const left = new Group(); const right = new Group(); const leftUp = new Group(); const rightUp = new Group(); sheet.add(left, right); left.add(leftUp); right.add(rightUp); quarter(0, 0, left, -w / 2, -h / 2); quarter(0, 1, leftUp, -w / 2, h / 2); quarter(1, 0, right, w / 2, -h / 2); quarter(1, 1, rightUp, w / 2, h / 2);
  const town = new Group(); sheet.add(town); let rows = []; let flags = []; let place = "bath"; let kind = "All"; let chosen = null; const loader = new TextureLoader(); const maps = {};
  function build(id) {
    for (const x of [...rows, ...flags.map((f) => f.o)]) strip(x); rows = []; flags = []; place = id; const c = CITIES[id]; face.map = maps[id] ??= chart(c); face.needsUpdate = true;
    const art = loader.load(PAINT[`./art/${id}.webp`], () => s.ask()); art.colorSpace = SRGBColorSpace; art.anisotropy = 8; const pic = new Group(); const board = new Mesh(new PlaneGeometry(2.9, 2.9 * (id === "bath" ? 0.667 : 0.57)), new MeshStandardMaterial({ map: art, side: DoubleSide, alphaTest: 0.45, roughness: 0.9, envMapIntensity: 0.4 })); board.position.y = 0.8; board.castShadow = true; pic.add(board); pic.position.set(0, 1.12, 0.004); town.add(pic); rows.push(pic);
    [[0.62, 3.1, 0.5], [0.24, 2.9, 0.36], [-0.12, 2.5, 0.24]].forEach(([y, wide, tall], i) => { const q = row(studio, SEED[id] + i * 5, wide, tall, COLOURS[id][i]); q.position.set(0, y, 0.004); town.add(q); rows.push(q); });
    for (const e of c.events) {
      const o = new Group(); const [x, y] = spot(e); o.position.set(x, y, 0); o.rotation.x = Math.PI / 2; const col = KIND[e.kind]; const part = (g, m, up) => { const q = new Mesh(g, m); q.position.y = up; q.castShadow = q.receiveShadow = true; o.add(q); return q; };
      part(new CylinderGeometry(0.008, 0.008, 0.42, 10), new MeshStandardMaterial({ color: "#b89762", metalness: 1, roughness: 0.3, envMap: studio.env }), 0.21); const head = part(new SphereGeometry(0.056, 24, 18), new MeshStandardMaterial({ color: col, roughness: 0.28, envMap: studio.env, envMapIntensity: 0.8, emissive: col, emissiveIntensity: 0.12 }), 0.45); part(new CylinderGeometry(0.09, 0.1, 0.02, 32), studio.card("#f4e8cf"), 0.01);
      const ring = part(new CylinderGeometry(0.15, 0.15, 0.004, 48), new MeshBasicMaterial({ color: "#ffcf87" }), 0.004); ring.castShadow = false; ring.visible = false; const reach = part(new CylinderGeometry(0.2, 0.2, 0.62, 12), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0.3); reach.castShadow = reach.receiveShadow = false; o.userData.name = `event:${e.id}`; town.add(o); flags.push({ e, o, ring, head, up: 0 });
    }
  }
  let ms = -1; let going = false; let rise = 0; let wantRise = 1; let next = null; const LEN = 5600;
  const pose = (dt) => {
    const t = Math.max(0, ms); const b = (n) => beat(OPENING, n, t); const lift = b("lift"); const crack = b("seal"); const flap = b("flap"); const up = b("rise"); const out = span(t, 2500, 3300); const away = span(t, 2600, 3600); const wide = span(t, 3250, 4150); const tall = span(t, 3900, 4800); const flat = span(t, 3000, 4200);
    env.pose({ flap, crack, seal: 1 }); lying.position.set(mix(0, -1.6, away), 0.004 + 0.1 * Math.sin(lift * Math.PI) * (1 - crack * 0.4), mix(0.15, 1.95, away)); lying.rotation.z = 0.34 * away + 0.02 * lift; sheet.visible = t > 1500;
    right.rotation.y = -Math.PI * 0.9985 * (1 - wide); for (const q of [leftUp, rightUp]) q.rotation.x = Math.PI * 0.998 * (1 - tall); right.position.z = 0.006 * (1 - wide); leftUp.position.z = rightUp.position.z = 0.003 * (1 - tall);
    const k = mix(0.56, 1, flat); sheet.scale.setScalar(k); // folded small enough to fit the pocket
    sheet.position.set(mix(w * 0.28, 0, flat), mix(0.012, 0.05, flat) + 0.33 * Math.sin(out * Math.PI) + 0.2 * (out - flat), mix(mix(0.04, -1.05, up), 0, flat)); sheet.rotation.x = -Math.PI / 2 + 0.22 * (out - flat);
    const goal = t >= LEN - 1400 ? wantRise : 0; rise = studio.calm ? goal : rise + clamp(goal - rise, -dt / 0.5, dt / 1.5); if (next && rise < 0.01) { build(next); next = null; wantRise = 1; }
    rows.forEach((q, i) => { const f = span(rise, i * 0.13, 0.55 + i * 0.13); q.visible = f > 0.002; q.rotation.x = (Math.PI / 2) * f; q.scale.y = mix(0.2, 1, f); });
    flags.forEach((f, i) => { const here = kind === "All" || f.e.kind === kind ? 1 : 0; f.up = studio.calm ? here : f.up + clamp(here - f.up, -dt * 4, dt * 4); const q = span(rise, 0.6 + i * 0.1, 0.85 + i * 0.05) * f.up; const isIt = chosen === f.e.id; f.o.visible = q > 0.01; f.o.scale.setScalar(Math.max(0.001, q) * (isIt ? 1.28 : 1)); f.ring.visible = isIt; f.head.material.emissiveIntensity = isIt ? 0.7 : 0.12; }); lamp.intensity = mix(3, 5, rise);
  };
  const raised = () => flags.reduce((a, f) => a + f.up, 0);
  const s = studio.stage(canvas, {
    scene, camera, targets: () => (ms < 0 ? [lying] : [town]),
    frame(cam, a) { const k = span(Math.max(0, ms), 2600, 4800); const far = mix(5.6, 7.3, k) * Math.max(1, 1.35 / a); const e = mix(1.02, 0.6, k) + s.now.pitch; const y = s.now.yaw; const ty = mix(0, 0.36, k); cam.position.set(Math.sin(y) * Math.cos(e) * far, ty + Math.sin(e) * far, Math.cos(y) * Math.cos(e) * far); cam.lookAt(0, ty, 0.05); },
    step(dt) { const was = ms; if (going && ms < LEN) { ms = studio.calm ? LEN : Math.min(LEN, Math.max(0, ms) + dt * 1150); if (ms >= LEN) on.open?.(); } const r0 = rise; const f0 = raised(); pose(dt); return ms !== was || rise !== r0 || Math.abs(raised() - f0) > 1e-4 || Boolean(next); },
    warm: (h) => (ms < 0 ? "Open the letter" : h.name.startsWith("event:") ? CITIES[place].events.find((e) => `event:${e.id}` === h.name)?.title : null),
    tap(h) { if (ms < 0) { if (h || document.activeElement === canvas) on.start?.(); } else if (h?.name?.startsWith("event:")) on.pick?.(h.name.slice(6)); },
  }, { yaw: 0.7, pitch: [-0.2, 0.45] }); build("bath"); pose(0.016);
  return { start() { going = true; if (ms < 0) ms = 0; s.ask(); }, city(id) { if (id === place && !next) return; next = id; wantRise = 0; chosen = null; s.ask(); }, filter(k) { kind = k; s.ask(); }, choose(id) { chosen = id; s.ask(); }, get open() { return ms >= LEN; }, ask: s.ask };
}

import { BackSide, BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Plane, PlaneGeometry, RingGeometry, Scene, SRGBColorSpace, TextureLoader, Vector3 } from "three";
import { SPAN, STAMPS, settle } from "../data/wayletter.js";
import { clamp, mix, paper2d, span } from "./studio.js";
import { tex } from "./paper.js";

/* The passport: a cover and three leaves that bend as they turn. The first page is the visitor's own. */
const ART = import.meta.glob("./art/{cover,page,stamp-sheet}.webp", { eager: true, query: "?url", import: "default" }); const SHEET = ART["./art/stamp-sheet.webp"];
const PW = 1.5; const PH = 2; const CW = PW + 0.05; const CH = PH + 0.08; const FIELD = { x: 0.2, y: 0.22, w: 0.6, h: 0.56 }; // the free part of a page, as shares of it
const PICK = 0.46; export const SPREADS = 4; const COLS = 20; const SIDES = [null, ["inside", "mine"], ["c0", "c1"], ["c2", "c3"], ["c4", "end"]]; const HAND = "Bellefair, Georgia, serif";
const image = (src) => new Promise((f, no) => { const i = new Image(); i.onload = () => f(i); i.onerror = no; i.src = src; });
const cell = (n) => [0.295 + (n % 2) * 0.41, 0.245 + Math.floor(n / 2) * 0.245];
const toPage = (m) => [PW * (FIELD.x + (FIELD.w * m.x) / SPAN), PH * (0.5 - FIELD.y - (FIELD.h * m.y) / SPAN)]; const fromPage = (x, y) => [((x / PW - FIELD.x) / FIELD.w) * SPAN, ((0.5 - y / PH - FIELD.y) / FIELD.h) * SPAN];

export function bookScene(studio, canvas, on) {
  const scene = new Scene(); const camera = studio.camera(26); studio.desk(scene, { colour: "#2b201b", reach: 7.5, size: 3.6 }); const world = new Group(); world.rotation.x = -Math.PI / 2; scene.add(world);
  const coverMap = new TextureLoader().load(ART["./art/cover.webp"], () => s.ask()); coverMap.colorSpace = SRGBColorSpace; coverMap.anisotropy = 8;
  const hide = studio.card("#3d1420", { roughness: 0.5, bumpScale: 1.4 }); const slab = (w, h, d, x, z, m) => { const q = new Mesh(new BoxGeometry(w, h, d), m); q.position.set(x, 0, z); q.castShadow = q.receiveShadow = true; world.add(q); }; slab(CW, CH, 0.03, CW / 2, 0.015, hide); slab(PW, PH, 0.06, PW / 2 + 0.005, 0.06, studio.card("#d9c6a0", { roughness: 0.95 })); slab(0.06, CH, 0.15, -0.01, 0.06, hide);
  /* Each side of a leaf is a picture of its own, drawn when the art has arrived. */
  let page; let sheet; const sideOf = Object.fromEntries(["inside", "mine", "c0", "c1", "c2", "c3", "c4", "end"].map((id) => { const [c, g] = paper2d(768, 1024); g.fillStyle = "#e9d6b4"; g.fillRect(0, 0, 768, 1024); return [id, { g, map: tex(c) }]; }));
  const title = (g, text) => { g.fillStyle = "#4a2436"; g.textAlign = "center"; g.font = `italic 500 52px ${HAND}`; g.fillText(text, 384, 138); };
  function draw(id, marked = -1) {
    const { g, map } = sideOf[id]; if (!page) return; g.drawImage(page, 0, 0, 768, 1024);
    if (id === "mine") title(g, "My page"); else if (id === "end") title(g, "More to come"); else if (id === "inside") { title(g, "Passport"); g.font = `italic 500 40px ${HAND}`; ["Every stamp has a reason.", "Where it goes is up to you."].forEach((l, i) => g.fillText(l, 384, 470 + i * 56)); }
    else for (let n = 0; n < 6; n += 1) { const i = Number(id[1]) * 6 + n; const [x, y] = cell(n); g.save(); g.translate(x * 768, y * 1024); g.rotate((((i * 37) % 9) - 4) * 0.006); g.shadowColor = "rgb(50 25 10 / 0.5)"; g.shadowBlur = 9; g.shadowOffsetY = 4; g.drawImage(sheet, (i % 6) * 240, Math.floor(i / 6) * 222, 240, 222, -124, -114.7, 248, 229.4); g.shadowColor = "transparent"; if (i === marked) { g.strokeStyle = "#b9852f"; g.lineWidth = 7; g.strokeRect(-129, -120, 258, 240); } g.restore(); }
    map.needsUpdate = true;
  }
  function leaf(a, b, w, h, rigid) { // a is seen on the right, b once it has been turned
    const geo = new PlaneGeometry(w, h, rigid ? 1 : COLS, 1); geo.translate(w / 2, 0, 0); const gb = geo.clone(); const uv = gb.attributes.uv; for (let i = 0; i < uv.count; i += 1) uv.setX(i, 1 - uv.getX(i)); const o = new Group();
    for (const [g, map, side] of [[geo, a, 0], [gb, b, BackSide]]) { const m = new Mesh(g, studio.card(rigid && map === coverMap ? "#ffffff" : "#cfc7ba", { map, side, bumpScale: 0.3, roughness: rigid ? 0.55 : 0.88 })); m.castShadow = m.receiveShadow = true; o.add(m); } world.add(o); return { o, geos: [geo, gb], w, now: 0, want: 0, rigid };
  }
  const m_ = (id) => sideOf[id].map; const leaves = [leaf(coverMap, m_("inside"), CW, CH, true), leaf(m_("mine"), m_("c0"), PW, PH), leaf(m_("c1"), m_("c2"), PW, PH), leaf(m_("c3"), m_("c4"), PW, PH)]; leaves.forEach((l, i) => { l.o.userData.name = `leaf:${i}`; });
  const last = new Mesh(new PlaneGeometry(PW, PH), studio.card("#cfc7ba", { map: m_("end") })); last.position.set(PW / 2, 0, 0.0915); last.receiveShadow = true; last.userData.name = "leaf:end"; world.add(last);
  const board = new Mesh(new BoxGeometry(CW, CH, 0.02), hide); board.position.set(CW / 2, 0, 0); board.castShadow = true; leaves[0].o.add(board); leaves[0].o.children[0].position.z = 0.0108; leaves[0].o.children[1].position.z = -0.0108; // the stiff cover between its two pictures
  function bend(l, i, open) {
    const a = open * Math.PI; if (l.rigid) { l.o.rotation.y = -a; l.o.position.set(mix(0, -0.03, open), 0, mix(0.122, 0.03, span(open, 0.2, 1))); return; } l.o.position.z = mix(0.0935 + (leaves.length - i) * 0.004, 0.044 + i * 0.004, open);
    const curl = Math.sin(a) * 1.15; const xs = [0]; const zs = [0]; let x = 0; let z = 0; for (let k = 0; k < COLS; k += 1) { const q = clamp(a + curl * ((k + 0.5) / COLS - 0.62), 0, Math.PI); x += Math.cos(q) * (l.w / COLS); z += Math.sin(q) * (l.w / COLS); xs.push(x); zs.push(z); }
    for (const g of l.geos) { const p = g.attributes.position; for (let k = 0; k < p.count; k += 1) { const c = k % (COLS + 1); p.setX(k, xs[c]); p.setZ(k, zs[c]); } p.needsUpdate = true; g.computeVertexNormals(); }
  }
  let spread = 0; let mine = []; let chosen = null; let heldId = null; const loose = new Group(); world.add(loose); const stickers = {}; let art = null; const ring = new Mesh(new RingGeometry(0.325, 0.338, 64), new MeshBasicMaterial({ color: "#b9802a" })); ring.visible = false; world.add(ring);
  function lay() { // the stamps on the page the visitor arranges
    if (!art) return; for (const id of Object.keys(stickers)) if (!mine.some((m) => m.id === id)) { const q = stickers[id]; loose.remove(q.o); q.o.geometry.dispose(); delete stickers[id]; }
    mine.forEach((m, k) => {
      const [x, y] = toPage(m); if (!stickers[m.id]) { const i = STAMPS.findIndex((a) => a.id === m.id); const g = new PlaneGeometry(PICK, PICK * 0.925); const uv = g.attributes.uv; for (let n = 0; n < uv.count; n += 1) uv.setXY(n, (uv.getX(n) + (i % 6)) / 6, 1 - (1 - uv.getY(n) + Math.floor(i / 6)) / 5); const o = new Mesh(g, new MeshStandardMaterial({ map: art, color: "#ddd6ca", roughness: 0.85, envMapIntensity: 0.4 })); o.castShadow = o.receiveShadow = true; o.userData.name = `mine:${m.id}`; loose.add(o); stickers[m.id] = { o, z: 0.5 }; }
      Object.assign(stickers[m.id], { x, y, r: (-m.r * Math.PI) / 180, k });
    });
  }
  const ground = new Plane(new Vector3(0, 1, 0), -0.12); const at = new Vector3(); const place = (r) => (r.ray.intersectPlane(ground, at) ? world.worldToLocal(at.clone()) : null); const own = (id) => mine.find((m) => m.id === id);
  const still = () => leaves.every((l) => l.now === l.want); const mark = () => { const i = chosen === null ? -1 : STAMPS.findIndex((m) => m.id === chosen); for (let k = 0; k < 5; k += 1) draw(`c${k}`, i); };
  const turnTo = (n) => { spread = clamp(n, 0, SPREADS); leaves.forEach((l, i) => { l.want = i < spread ? 1 : 0; }); chosen = null; mark(); on.turned?.(spread); s.ask(); };
  function choose(id) { chosen = id; mark(); on.chosen?.(id, Boolean(own(id)), spread); s.ask(); }
  function stampAt(h) { // which stamp of the collection lies under the pointer
    if (!spread || !h.name?.startsWith("leaf:")) return -1; const left = h.point.x < 0; const id = SIDES[spread][left ? 0 : 1]; if (id[0] !== "c") return -1; const p = world.worldToLocal(h.point.clone()); const u = left ? 1 + p.x / PW : p.x / PW; const v = 0.5 - p.y / PH; for (let n = 0; n < 6; n += 1) { const [x, y] = cell(n); if (Math.abs(u - x) < 0.165 && Math.abs(v - y) < 0.115) return Number(id[1]) * 6 + n; } return -1;
  }
  const look = { x: CW / 2, far: 5.6 };
  const s = studio.stage(canvas, {
    scene, camera, targets: () => [loose, ...leaves.map((l) => l.o), last],
    frame(cam, a) { const e = 1.1 + s.now.pitch; const y = s.now.yaw; const far = look.far * Math.max(1, (spread ? 1.42 : 0.9) / a); cam.position.set(look.x + Math.sin(y) * Math.cos(e) * far, Math.sin(e) * far, 0.05 + Math.cos(y) * Math.cos(e) * far); cam.lookAt(look.x, 0, 0.05); },
    step(dt) {
      let moving = false; leaves.forEach((l, i) => { if (l.now !== l.want) { const wait = l.want ? leaves.slice(0, i).some((q) => q.now < 0.25) : leaves.slice(i + 1).some((q) => q.now > 0.75); if (studio.calm) l.now = l.want; else if (!wait) l.now = clamp(l.now + (Math.sign(l.want - l.now) * dt) / 0.95, 0, 1); moving = true; } bend(l, i, l.now * l.now * (3 - 2 * l.now)); });
      const k = studio.calm ? 1 : 1 - Math.exp(-4 * dt); const goalX = spread ? 0 : CW / 2; look.x += (goalX - look.x) * k; look.far += ((spread ? 5.9 : 5.6) - look.far) * k; if (Math.abs(goalX - look.x) > 0.001) moving = true;
      const here = spread === 1 && leaves[1].now === 0 && leaves[0].now > 0.6; loose.visible = here; ring.visible = false; for (const [id, q] of Object.entries(stickers)) { const goal = 0.11 + q.k * 0.0016 + (heldId === id ? 0.14 : 0); q.z += (goal - q.z) * (studio.calm ? 1 : 1 - Math.exp(-16 * dt)); if (here && Math.abs(goal - q.z) > 0.0008) moving = true; q.o.position.set(q.x, q.y, q.z); q.o.rotation.z = q.r; if (here && chosen === id && heldId !== id) { ring.visible = true; ring.position.set(q.x, q.y, 0.1085); } } return moving;
    },
    warm(h) { if (!still()) return null; if (h.name.startsWith("mine:")) return "Drag it where you like"; const i = stampAt(h); if (i >= 0) return STAMPS[i].name; if (h.point.x > 0 || !spread) return spread < SPREADS ? (spread ? "Turn the page" : "Open the passport") : null; return "Turn back"; },
    hold(h, _e, r) {
      if (!h?.name.startsWith("mine:") || !still()) return null; const id = h.name.slice(5); choose(id); const from = place(r); const m = own(id); mine = [...mine.filter((x) => x !== m), m]; const [sx, sy] = toPage(m); heldId = id; lay(); s.ask();
      return { move(r2) { const p = place(r2); if (!p || !from) return; const [x, y] = fromPage(sx + p.x - from.x, sy + p.y - from.y); Object.assign(m, settle({ ...m, x, y })); lay(); s.ask(); }, end() { heldId = null; on.changed?.(mine); s.ask(); } };
    },
    tap(h) { if (!still()) return; if (!h) { if (document.activeElement === canvas && !spread) turnTo(1); return; } if (h.name.startsWith("mine:")) return; const i = stampAt(h); if (i >= 0) choose(STAMPS[i].id); else turnTo(h.point.x > 0 || !spread ? spread + 1 : spread - 1); },
    key(e) { const d = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]; const m = spread === 1 && own(chosen); if (d && m) { Object.assign(m, settle({ ...m, x: m.x + d[0], y: m.y + d[1] })); lay(); on.changed?.(mine); s.ask(); return true; } if (e.key === "PageDown" || e.key === "PageUp") { turnTo(spread + (e.key === "PageDown" ? 1 : -1)); return true; } return false; },
  }, { yaw: 0.4, pitch: [-0.35, 0.3] });
  Promise.all([image(ART["./art/page.webp"]), image(SHEET), document.fonts?.ready]).then(([a, b]) => { page = a; sheet = b; art = new TextureLoader().load(SHEET, () => s.ask()); art.colorSpace = SRGBColorSpace; art.anisotropy = 8; Object.keys(sideOf).forEach((id) => draw(id)); lay(); s.ask(); });
  return {
    turn: (d) => turnTo(spread + d), go: turnTo, page(list) { mine = list.map((m) => ({ ...m })); lay(); s.ask(); },
    keep(id) { if (!own(id)) { const n = mine.length; mine.push(settle({ id, x: 120 + ((n * 330) % 760), y: 120 + ((n * 270) % 800), r: ((n * 7) % 5) * 5 - 10 })); lay(); on.changed?.(mine); } turnTo(1); choose(id); },
    tilt(d) { const m = own(chosen); if (m) { Object.assign(m, settle({ ...m, r: m.r + d })); lay(); on.changed?.(mine); s.ask(); } }, off() { mine = mine.filter((x) => x.id !== chosen); chosen = null; lay(); on.changed?.(mine); s.ask(); }, get spread() { return spread; }, ask: s.ask,
  };
}
export { SHEET };

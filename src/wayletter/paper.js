import { BackSide, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Path, PlaneGeometry, Shape, ShapeGeometry, SRGBColorSpace, Vector2 } from "three";
import { PAPERS } from "../data/wayletter.js";
import { mix, paper2d, random } from "./studio.js";

/* Envelopes, letters and paper streets. Measures are in envelope heights, more or less: an envelope is 2.5 by 1.62. */
export const W = 2.5; export const H = 1.62; export const LW = 2.14; export const P = 0.94;
const shapeOf = (pts) => new Shape(pts.map(([x, y]) => new Vector2(x, y)));
const rounded = (w, h, r) => { const s = new Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
const extrude = (s, d, bevel = 0.0022) => new ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 10 });
const shade = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; return m; };
export const tex = (c) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };

/* The four marks, drawn the same way on a seal and in a lining. */
const MARKS = {
  moon(g) { g.beginPath(); g.arc(0, 0, 0.6, 0.75, Math.PI * 2 - 0.75); g.arc(0.22, 0, 0.46, Math.PI * 2 - 1.02, 1.02, true); g.closePath(); g.fill(); for (const [x, y, r] of [[0.42, -0.28, 0.1], [0.56, 0.16, 0.07], [0.26, 0.06, 0.06]]) { g.beginPath(); for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4; const q = i % 2 ? r * 0.35 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); } },
  sprig(g) { g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 0.66); g.quadraticCurveTo(0.08, 0, 0, -0.62); g.stroke(); for (let i = 0; i < 6; i += 1) for (const s of [-1, 1]) { const y = 0.42 - i * 0.19; const l = 0.34 - i * 0.035; g.save(); g.translate(0.03, y); g.rotate(s * 0.9 - Math.PI / 2); g.beginPath(); g.ellipse(l * 0.62, 0, l * 0.55, 0.075, 0, 0, 7); g.fill(); g.restore(); } },
  lighthouse(g) { g.beginPath(); g.moveTo(-0.17, 0.5); g.lineTo(-0.1, -0.24); g.lineTo(0.1, -0.24); g.lineTo(0.17, 0.5); g.fill(); g.fillRect(-0.15, -0.32, 0.3, 0.06); g.fillRect(-0.08, -0.48, 0.16, 0.15); g.beginPath(); g.moveTo(-0.13, -0.48); g.lineTo(0, -0.64); g.lineTo(0.13, -0.48); g.fill(); g.lineWidth = 0.045; for (const s of [-1, 1]) for (const a of [-0.18, 0.06]) { g.beginPath(); g.moveTo(s * 0.17, -0.41); g.lineTo(s * 0.62, -0.41 + a); g.stroke(); } g.beginPath(); for (let i = 0; i <= 24; i += 1) g.lineTo(-0.6 + i * 0.05, 0.56 + Math.sin(i * 0.8) * 0.04); g.stroke(); },
  peaks(g) { g.lineWidth = 0.06; g.lineJoin = "round"; g.beginPath(); g.moveTo(-0.62, 0.34); g.lineTo(-0.2, -0.34); g.lineTo(0.06, 0.06); g.lineTo(0.22, -0.16); g.lineTo(0.62, 0.34); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-0.33, -0.12); g.lineTo(-0.2, -0.02); g.lineTo(-0.08, -0.14); g.stroke(); g.beginPath(); g.arc(0.36, -0.42, 0.11, 0, 7); g.fill(); },
};
/** The lining of one envelope: the paper’s colour with its own pattern. */
function lining(p) {
  const [c, g] = paper2d(1024, 664); const r = random(31); g.fillStyle = p.liner; g.fillRect(0, 0, 1024, 664); g.strokeStyle = g.fillStyle = p.linerInk;
  if (p.mark === "peaks") { g.lineWidth = 2; g.globalAlpha = 0.7; for (let k = 0; k < 5; k += 1) { const cx = r() * 1024; const cy = r() * 664; for (let q = 30; q < 330; q += 26) { g.beginPath(); for (let i = 0; i <= 60; i += 1) { const a = (i / 60) * Math.PI * 2; const w = q * (1 + 0.16 * Math.sin(a * 3 + k) + 0.09 * Math.sin(a * 5 + q * 0.01)); g.lineTo(cx + Math.cos(a) * w * 1.3, cy + Math.sin(a) * w); } g.stroke(); } } } else {
    const gap = p.mark === "moon" ? 128 : 112; for (let y = 0, row = 0; y < 720; y += gap * 0.62, row += 1) for (let x = (row % 2) * gap * 0.5; x < 1080; x += gap) { g.save(); g.translate(x, y); const s = p.mark === "moon" ? 20 : 34; g.globalAlpha = 0.75; g.scale(s, s); if (p.mark === "moon" && (row + Math.round(x / gap)) % 3) { g.beginPath(); for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4; const q = i % 2 ? 0.16 : 0.55; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); } else if (p.mark === "lighthouse") { g.lineWidth = 0.07; for (let i = 0; i < 4; i += 1) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0.1); g.bezierCurveTo(0.55, 0.25, 0.55, 0.85, 0, 1.05); g.bezierCurveTo(-0.55, 0.85, -0.55, 0.25, 0, 0.1); g.stroke(); g.beginPath(); g.arc(0, 0.58, 0.13, 0, 7); g.fill(); } } else MARKS[p.mark](g); g.restore(); }
  } return tex(c);
}
/** UVs by position, so that a cut shape shows the part of the picture it covers. */
const flatUV = (g, w, h, dx = 0, dy = 0) => { const p = g.attributes.position; const uv = g.attributes.uv; for (let i = 0; i < p.count; i += 1) uv.setXY(i, (p.getX(i) + dx) / w + 0.5, (p.getY(i) + dy) / h + 0.5); uv.needsUpdate = true; return g; };

/** One half of a seal pressed by hand: an uneven rim, a ring, and the mark raised in the middle. */
function half(from, to, material, R) {
  const N = 48; const M = 22; const pos = []; const uv = []; const ix = [];
  for (let j = 0; j <= M; j += 1) for (let i = 0; i <= N; i += 1) { const q = j / M; const a = mix(from, to, i / N); const wob = 1 + (0.06 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5 + 2) + 0.018 * Math.sin(a * 11)) * Math.max(0, (q - 0.72) / 0.28); const z = q < 0.7 ? 0.22 : q < 0.78 ? 0.22 + 0.06 * Math.sin(((q - 0.7) / 0.08) * Math.PI * 0.5) : 0.28 * Math.sqrt(Math.max(0, 1 - ((q - 0.78) / 0.22) ** 2.4)); const x = Math.cos(a) * q * wob; const y = Math.sin(a) * q * wob; pos.push(x * R, y * R, z * R); uv.push(x / 2 + 0.5, y / 2 + 0.5); }
  for (let j = 0; j < M; j += 1) for (let i = 0; i < N; i += 1) { const a = j * (N + 1) + i; const b = a + N + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); g.computeVertexNormals(); return shade(new Mesh(g, material));
}
const sealBump = (mark) => { const [c, g] = paper2d(512, 512); g.fillStyle = "#404040"; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.scale(250, 250); g.filter = "blur(2.5px)"; g.fillStyle = g.strokeStyle = "#fff"; g.save(); g.scale(0.74, 0.74); MARKS[mark](g); g.restore(); g.lineWidth = 0.02; g.beginPath(); g.arc(0, 0, 0.64, 0, 7); g.stroke(); return new CanvasTexture(c); };

/** An envelope that opens along its real folds. It lies in the x–y plane with the seal towards +z. */
export function envelope(studio, id) {
  const p = PAPERS[id]; const o = new Group(); const skin = studio.card(p.envelope); const deep = studio.card(p.inside, { side: DoubleSide }); const line = studio.card("#ffffff", { map: lining(p) });
  const add = (g, m, z, to = o) => { const x = shade(new Mesh(g, m)); x.position.z = z; to.add(x); return x; };
  add(extrude(rounded(W, H, 0.04), 0.005), skin, 0); add(flatUV(new ShapeGeometry(rounded(W - 0.07, H - 0.07, 0.03)), W, H), line, 0.0085);
  const x = W / 2; const y = H / 2;
  for (const s of [-1, 1]) { const g = extrude(shapeOf(s < 0 ? [[-x, -y + 0.03], [-0.08, -0.22], [-0.08, -0.06], [-x, y - 0.03]] : [[x, y - 0.03], [0.08, -0.06], [0.08, -0.22], [x, -y + 0.03]]), 0.004); add(g, skin, 0.03); }
  add(extrude(shapeOf([[-x + 0.03, -y], [x - 0.03, -y], [0.16, -0.07], [0.06, -0.01], [-0.06, -0.01], [-0.16, -0.07]]), 0.005), skin, 0.037);
  // The soft shade a flap leaves on the paper under it.
  const under_ = (pts, z) => { const [c, g] = paper2d(512, 332); g.filter = "blur(9px)"; g.fillStyle = "rgb(6 4 8 / 0.62)"; g.beginPath(); pts.forEach(([a, b]) => g.lineTo((a / W + 0.5) * 512, (0.5 - b / H) * 332 + 4)); g.fill(); const m = new Mesh(new PlaneGeometry(W - 0.03, H - 0.03), new MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false })); m.position.z = z; m.renderOrder = 1; o.add(m); return m; };
  under_([[-x, -y], [x, -y], [0.18, -0.04], [0, 0.03], [-0.18, -0.04]], 0.0352); const shadow = under_([[-x, y], [-0.18, y - H * 0.57], [0, y - H * 0.645], [0.18, y - H * 0.57], [x, y]], 0.0428);
  const hinge = new Group(); hinge.position.set(0, y, 0); o.add(hinge); const tip = [[-x + 0.015, 0], [-0.17, -H * 0.575], [-0.06, -H * 0.62], [0.06, -H * 0.62], [0.17, -H * 0.575], [x - 0.015, 0]];
  add(extrude(shapeOf(tip), 0.004), skin, 0.001, hinge); const under = add(flatUV(new ShapeGeometry(shapeOf(tip.map(([a, b]) => [a * 0.95, b * 0.95 - 0.008]))), W, H, 0, 0.2), studio.card("#ffffff", { map: line.map, side: BackSide }), -0.0026, hinge); under.castShadow = false;
  const wax = new MeshPhysicalMaterial({ color: p.wax, roughness: 0.34, clearcoat: 0.45, clearcoatRoughness: 0.25, envMap: studio.env, envMapIntensity: 0.9, bumpMap: sealBump(p.mark), bumpScale: 7 }); const at = -H * 0.5 - 0.02; const R = 0.21;
  const upper = half(0, Math.PI, wax, R); upper.position.set(0, at, 0.008); hinge.add(upper); const lower = half(Math.PI, Math.PI * 2, wax, R); lower.position.set(0, y + at, 0.045); o.add(lower);
  // The side with the address, seen when the envelope is turned over.
  const [c, g] = paper2d(1000, 648); g.fillStyle = p.envelope; g.fillRect(0, 0, 1000, 648); const dark = id === "celestial"; g.fillStyle = dark ? "#e8d9b0" : p.ink; g.font = "76px Bellefair, Georgia, serif"; g.fillText("To my friend", 330, 360); g.font = "46px Bellefair, Georgia, serif"; g.fillText("wherever this finds you", 330, 430); g.lineWidth = 3; g.strokeStyle = g.fillStyle; g.globalAlpha = 0.6; for (let i = 0; i < 4; i += 1) { g.beginPath(); for (let q = 0; q <= 30; q += 1) g.lineTo(620 + q * 6, 90 + i * 22 + Math.sin(q * 0.5) * 6); g.stroke(); } g.beginPath(); g.arc(590, 122, 52, 0, 7); g.stroke(); g.globalAlpha = 1;
  const front = tex(c); const address = add(flatUV(new ShapeGeometry(rounded(W - 0.01, H - 0.01, 0.04)), W, H), studio.card("#ffffff", { map: front, side: BackSide }), -0.0035); { const uv = address.geometry.attributes.uv; for (let i = 0; i < uv.count; i += 1) uv.setX(i, 1 - uv.getX(i)); } address.castShadow = false;
  o.userData.name = "envelope"; upper.userData.name = lower.userData.name = "seal";
  return { object: o, theme: id, stamp(img, i) { g.drawImage(img, (i % 6) * 240, Math.floor(i / 6) * 222, 240, 222, 770, 34, 196, 181); front.needsUpdate = true; },
    /** flap: 0 shut, 1 open. seal: 0 no wax yet, 1 pressed. crack: 0 whole, 1 parted. */
    pose({ flap = 0, seal = 1, crack = 0 }) { shadow.material.opacity = Math.max(0, 1 - flap * 3); shadow.visible = flap < 0.34; hinge.rotation.x = -Math.PI * 0.985 * flap; hinge.position.z = mix(0.0445, 0.004, Math.min(1, flap * 1.6)); for (const m of [upper, lower]) { m.visible = seal > 0.01; const s = mix(1.5, 1, seal); m.scale.set(s, s, mix(0.4, 1, seal)); } upper.position.z = mix(0.5, 0.008, seal) ; lower.position.z = mix(0.5, 0.045, seal); upper.position.y = at + 0.012 * crack; lower.position.y = y + at - 0.012 * crack; },
    dispose() { o.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose?.(); }); o.removeFromParent(); deep.dispose(); } };
}

/* Words on the letter, wrapped by hand. */
const wrap = (g, text, width) => { const out = []; for (const para of text.split("\n")) { let line = ""; for (const w of para.split(/\s+/)) { const next = line ? `${line} ${w}` : w; if (line && g.measureText(next).width > width) { out.push(line); line = w; } else line = next; } out.push(line); } return out; };
/** A letter in three panels that folds bottom first and then top, as in the app. */
export function letter(studio, id) {
  const p = PAPERS[id]; const o = new Group(); const S = 1024 / LW; const full = P * 3; const [c, g] = paper2d(1024, Math.round(full * S)); const map = tex(c); const face = studio.card("#ffffff", { map, bumpScale: 0.35 }); const back = studio.card(p.paper, { side: BackSide });
  const rows = 12; const panels = [1, 0, -1].map((k) => {
    const geo = new PlaneGeometry(LW, P, 1, rows); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i += 1) uv.setY(i, (uv.getY(i) + 1 + k) / 3); geo.translate(0, k * P * 0.5 * 1, 0); const grp = new Group(); grp.position.y = k * P * 0.5; for (const m of [face, back]) grp.add(shade(new Mesh(geo, m))); o.add(grp); return { k, grp, geo };
  });
  o.userData.name = "letter";
  function write({ words, event, from = "With love", to = "Dear friend," }) {
    const F = (s, style = "400") => `${style} ${s}px Bellefair, Georgia, serif`; g.globalAlpha = 1; g.fillStyle = p.paper; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = g.fillStyle = p.linerInk; g.lineWidth = 2; g.globalAlpha = 0.55; g.strokeRect(34, 34, c.width - 68, c.height - 68); for (const [x, y, a] of [[92, 92, 0], [c.width - 92, 92, 1], [92, c.height - 92, 0], [c.width - 92, c.height - 92, 1]]) { g.save(); g.translate(x, y); g.scale(a ? -30 : 30, 30); MARKS[p.mark](g); g.restore(); } g.globalAlpha = 1;
    g.fillStyle = p.ink; g.font = F(74); g.fillText(to, 120, 208); let size = 66; let lines; do { g.font = F(size); lines = wrap(g, words.trim() || " ", 784); size -= 4; } while (lines.length * size * 1.16 > 470 && size > 30); lines.forEach((l, i) => g.fillText(l, 120, 306 + i * (size + 4) * 1.16));
    if (event) { const y = P * 2 * S - 70; g.fillStyle = p.liner === "#F1EAD6" ? p.linerInk : p.liner; g.fillRect(120, y, 784, 196); g.fillStyle = id === "botanical" ? "#f5f5ea" : "#f3e7cb"; g.font = F(58, "500"); g.fillText(wrap(g, event.title, 700)[0], 152, y + 78); g.font = "500 32px 'Manrope Variable', sans-serif"; g.fillText(`${event.day}, ${event.time}`, 152, y + 128); g.fillText(`${event.venue}, ${event.city}`, 152, y + 168); }
    g.fillStyle = p.ink; g.font = F(66); g.textAlign = "right"; g.fillText(`${from},`, c.width - 120, c.height - 168); g.fillText("me", c.width - 120, c.height - 98); g.textAlign = "left"; map.needsUpdate = true;
  }
  let last = "";
  function pose(top, bottom) { // each from 0, flat, to 1, folded
    const key = `${top.toFixed(4)} ${bottom.toFixed(4)}`; if (key === last) return; last = key;
    for (const { k, grp, geo } of panels) { const f = k > 0 ? top : k < 0 ? bottom : 0; grp.rotation.x = k * Math.PI * 0.9995 * f; grp.position.z = k ? (k > 0 ? 0.0075 : 0.004) * f : 0; const bow = k ? Math.sin(f * Math.PI) * 0.13 : 0.012 * (1 - Math.max(top, bottom)); const a = geo.attributes.position; for (let i = 0; i < a.count; i += 1) { const v = Math.abs(a.getY(i)) / P; const q = k ? v : a.getY(i) / P + 0.5; a.setZ(i, -bow * Math.sin(q * Math.PI)); } a.needsUpdate = true; geo.computeVertexNormals(); }
  }
  pose(0, 0); return { object: o, write, pose, dispose() { o.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose?.(); }); o.removeFromParent(); } };
}

/** One row of houses cut from a single sheet, windows and all. */
export function street(seed, width, tall) {
  const r = random(seed * 991 + 7); r(); const pts = [[-width / 2, 0]]; const holes = []; let X = -width / 2;
  const win = (x, y, w, h, arch) => holes.push(arch ? [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 4], ...[0.5, 1.05, 1.57, 2.1, 2.64].map((t) => [x + (w / 2) * Math.cos(t), y + h / 4 + (w / 2) * Math.sin(t)]), [x - w / 2, y + h / 4]] : [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]);
  const kinds = ["gable", "gable", "flat", "dome", "tower", "gable", "steps"]; let last = "";
  while (X < width / 2 - 0.12) {
    let kind = kinds[Math.floor(r() * kinds.length)]; if (kind === last && kind !== "gable") kind = "gable"; last = kind; const w = Math.min(width / 2 - X, { tower: 0.16, dome: 0.36 }[kind] ?? 0.2 + r() * 0.14); let h = tall * (0.5 + r() * 0.32) * (0.78 + 0.4 * Math.cos(((X + w / 2) / width) * 2.4)); const c = X + w / 2; const b = X + w;
    const dome = (from, to) => { for (let k = from; k < to; k += 1) { const t = Math.PI - (Math.PI * k) / 14; pts.push([c + (w / 2 - 0.03) * Math.cos(t), h + (w / 2 - 0.03) * 0.9 * Math.sin(t)]); } };
    if (kind === "gable") { pts.push([X, h], [c, h + w * 0.62], [b, h]); win(c, h + w * 0.14, 0.034, 0.06, true); } else if (kind === "flat") pts.push([X, h], [X - 0.012, h], [X - 0.012, h + 0.024], [b + 0.012, h + 0.024], [b + 0.012, h], [b, h]); else if (kind === "steps") pts.push([X, h], [X + w * 0.2, h], [X + w * 0.2, h + 0.06], [X + w * 0.36, h + 0.06], [X + w * 0.36, h + 0.12], [b - w * 0.36, h + 0.12], [b - w * 0.36, h + 0.06], [b - w * 0.2, h + 0.06], [b - w * 0.2, h], [b, h]);
    else if (kind === "dome") { pts.push([X, h], [X + 0.03, h]); dome(1, 7); pts.push([c - 0.012, h + w * 0.46], [c, h + w * 0.74], [c + 0.012, h + w * 0.46]); dome(8, 14); pts.push([b - 0.03, h], [b, h]); } else { h += 0.14; pts.push([X, h], [X - 0.014, h], [X - 0.014, h + 0.03], [X + 0.02, h + 0.03], [c, h + 0.3], [b - 0.02, h + 0.03], [b + 0.014, h + 0.03], [b + 0.014, h], [b, h]); win(c, h - 0.1, 0.05, 0.1, true); }
    const n = Math.max(1, Math.floor(w / 0.1)); for (let y = 0.1; y < h - 0.08 - (kind === "tower" ? 0.14 : 0); y += 0.125) for (let i = 0; i < n; i += 1) if (r() < 0.88) win(X + (w * (i + 0.5)) / n, y, 0.036, 0.058, kind === "dome" || kind === "tower"); X = b;
  }
  pts.push([width / 2, 0]); const solid = shapeOf(pts); const cut = shapeOf(pts); cut.holes = holes.map((q) => new Path(q.map(([a, b]) => new Vector2(a, b)))); return { solid, cut };
}
/** A street that stands on its lower edge, with light behind its windows. */
export function row(studio, seed, width, tall, colour) { const s = street(seed, width, tall); const g = new Group(); const front = shade(new Mesh(extrude(s.cut, 0.008, 0.0015), studio.card(colour, { bumpScale: 0.4 }))); const glow = new Mesh(new ShapeGeometry(s.solid), new MeshBasicMaterial({ color: "#f2a951", side: DoubleSide })); glow.position.z = -0.02; glow.scale.set(0.985, 0.97, 1); g.add(front, glow); return g; }
export const strip = (o) => { o.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose?.(); }); o.removeFromParent(); };

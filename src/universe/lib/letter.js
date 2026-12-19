import { BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";

/*
 * The letter on the bench, as something that can be opened. The sealed one comes lit from
 * Blender; the moment it is touched this one takes its place: the seal breaks, the flap
 * turns over its hinge, the page slides out of the pocket and comes towards the reader.
 */
export const SAYS = "A response can sound reassuring without necessarily being useful. I wanted to understand how small language models respond, where they fail, and what evidence would justify trusting their behaviour.";
const W = 0.95; const H = 0.62;
const part = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const shape = (points, faces) => { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(points.flat()), 3)); g.setIndex(faces.flat()); g.setAttribute("uv", new BufferAttribute(new Float32Array(points.flatMap(([x, y]) => [x / W + 0.5, y / H + 0.5])), 2)); return g; };

function page() {
  const c = document.createElement("canvas"); c.width = 1500; c.height = 1080; const x = c.getContext("2d"); const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  const write = () => {
    const sheet = x.createLinearGradient(0, 0, 1500, 1080); sheet.addColorStop(0, "#f0e6d2"); sheet.addColorStop(0.55, "#e7dac1"); sheet.addColorStop(1, "#dccdb1"); x.fillStyle = sheet; x.fillRect(0, 0, 1500, 1080);
    let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 5200; i += 1) { x.strokeStyle = r() > 0.5 ? "rgb(255 250 236 / 0.10)" : "rgb(96 70 44 / 0.06)"; x.lineWidth = 0.6 + r(); const a = r() * 6.28; const p = r() * 1500; const q = r() * 1080; const l = 6 + r() * 26; x.beginPath(); x.moveTo(p, q); x.quadraticCurveTo(p + Math.cos(a) * l * 0.5 + r() * 5, q + Math.sin(a) * l * 0.5, p + Math.cos(a) * l, q + Math.sin(a) * l); x.stroke(); }
    const fold = x.createLinearGradient(0, 525, 0, 562); fold.addColorStop(0, "rgb(90 62 36 / 0)"); fold.addColorStop(0.48, "rgb(90 62 36 / 0.2)"); fold.addColorStop(0.56, "rgb(255 252 240 / 0.45)"); fold.addColorStop(1, "rgb(255 252 240 / 0)"); x.fillStyle = fold; x.fillRect(0, 525, 1500, 37);
    x.fillStyle = "#2c2019"; x.font = "78px Bellefair, Georgia, serif"; x.textBaseline = "alphabetic"; const lines = []; let line = ""; for (const w of SAYS.split(" ")) { const next = line ? `${line} ${w}` : w; if (x.measureText(next).width > 1220 && line) { lines.push(line); line = w; } else line = next; } lines.push(line);
    const top = 540 - ((lines.length - 1) * 112) / 2 - 22; lines.forEach((l, i) => x.fillText(l, 140, top + i * 112));
    x.font = "500 46px Bellefair, Georgia, serif"; x.fillStyle = "#6b4a33"; x.fillText("Bushra", 140, top + lines.length * 112 + 24); map.needsUpdate = true;
  };
  write(); document.fonts?.load?.("78px Bellefair").then(write).catch(() => {});
  return map;
}

export function openable(letter, uniforms, within) {
  const skin = (o, behind = 0) => within(new MeshBasicMaterial({ side: DoubleSide, polygonOffset: behind !== 0, polygonOffsetFactor: behind, ...o }), uniforms);
  const env = new Group(); env.visible = false; env.name = "letter"; env.scale.setScalar(0.0001); letter.parent.add(env); env.rotation.order = "YXZ";
  const [w, h] = [W / 2, H / 2];
  const back = new Mesh(new PlaneGeometry(W, H), skin({ color: "#7d7a86" }));
  const front = new Mesh(shape([[-w, h, 0.016], [0, -0.03, 0.02], [w, h, 0.016], [w, -h, 0.016], [-w, -h, 0.016]], [[0, 4, 1], [1, 4, 3], [1, 3, 2]]), skin({ color: "#a9a7b4" }));
  // The folds of the pocket: two slightly darker sides that meet under the seal.
  const folds = new Mesh(shape([[-w, h, 0.0165], [0, -0.03, 0.0205], [-w, -h, 0.0165], [w, h, 0.0165], [w, -h, 0.0165]], [[0, 2, 1], [3, 1, 4]]), skin({ color: "#9b99a8" }, -1));
  const flap = new Group(); flap.position.set(0, h, 0.02); const tongue = new Mesh(shape([[-w, 0, 0], [w, 0, 0], [0, -H * 0.58, 0.004]], [[0, 2, 1]]), skin({ color: "#b9b6c2" }));
  const seal = new Mesh(new CircleGeometry(0.068, 40), skin({ color: "#4a1018" }, -2)); seal.position.set(0, -H * 0.58 + 0.02, 0.012); const rim = new Mesh(new CircleGeometry(0.044, 32), skin({ color: "#651a22" }, -3)); rim.position.copy(seal.position); rim.position.z += 0.003; flap.add(tongue, seal, rim);
  const stamp = new Mesh(new PlaneGeometry(0.12, 0.15), skin({ color: "#8c3a34" }, -2)); stamp.position.set(0.37, 0.2, 0.024);
  const sheet = new Mesh(new PlaneGeometry(0.86, 0.6), skin({ map: page(), color: "#a39d94" })); env.add(back, sheet, front, folds, flap, stamp);
  return {
    env, sheet,
    /** Set when the page shows the words itself: the sheet leaves the envelope and becomes that one, so there are never two. */
    handOver: false,
    /** `k` runs from 0, sealed, to 1, read. */
    pose(k, t) { sheet.visible = !(this.handOver && k > 0.7);
      const on = k > 0.004; env.visible = on; letter.visible = !on; if (!on) { env.scale.setScalar(0.0001); return; }
      env.position.copy(letter.position); env.scale.setScalar(0.5 * (letter.scale.x / letter.userData.size));
      env.rotation.set(1.28 - Math.PI / 2 + letter.rotation.x - letter.userData.turn.x + 0.29 * part(0, 0.3, k), 0.1 * (1 - k) + letter.rotation.y - letter.userData.turn.y, letter.rotation.z - letter.userData.turn.z);
      flap.rotation.x = -3.34 * part(0.16, 0.48, k); flap.position.z = 0.022 - 0.024 * part(0.3, 0.48, k);
      const up = part(0.42, 0.72, k); const near = part(0.68, 1, k);
      sheet.position.set(0.02 * Math.sin(t * 0.6) * near, 0.62 * up - 0.28 * near, 0.008 + 0.62 * near); sheet.scale.setScalar(1 + 1.2 * near); sheet.rotation.set(Math.sin(t * 0.7) * 0.02 * near, Math.sin(t * 0.5) * 0.03 * near, 0);
      const fall = part(0.72, 1, k); for (const m of [back, front, folds, flap, stamp]) m.position.y = (m === flap ? h : m === stamp ? 0.2 : 0) - 0.34 * fall;
    },
  };
}

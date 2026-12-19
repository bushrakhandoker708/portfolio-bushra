import { BufferAttribute, CanvasTexture, CircleGeometry, Color, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, Plane, PlaneGeometry, Quaternion, Raycaster, RingGeometry, SRGBColorSpace, ShaderMaterial, Vector2, Vector3 } from "three";

/*
 * The making table. The chess pieces are lit one by one in Blender and set up here, so each can be
 * picked up, and a taken piece goes to stand beside the board. The palette holds wet paint.
 */
const SQUARE = 0.27; const TURN = 0.5; const KINDS = "prnbqk"; const ROWS = { w: [0, 2], b: [5, 7] }; const TOP = 0.0915;
const c = Math.cos(TURN); const s = Math.sin(TURN);
/** A place on the board (or beside it) in the model's own metres. */
const place = (i, j, up = TOP) => { const x = (i - 3.5) * SQUARE; const y = (j - 3.5) * SQUARE; return new Vector3(-0.25 + x * c - y * s, up, 0.75 - (x * s + y * c)); };
const back = (p) => { const x = p.x + 0.25; const y = 0.75 - p.z; return [(x * c + y * s) / SQUARE + 3.5, (-x * s + y * c) / SQUARE + 3.5]; };
const spot = (q) => place(q & 7, q >> 3);
/** Where taken pieces stand: white ones along one side of the board, blue ones along the other. */
const tray = (colour, n) => { const row = Math.floor(n / 7); const k = n % 7; const wobble = Math.sin(n * 12.9 + (colour === "w" ? 1 : 4)) * 0.12; return colour === "w" ? place(8.75 + row * 0.95 + wobble, 7.2 - k * 1.2, 0.001) : place(-1.75 - row * 0.95 + wobble, -0.1 + k * 1.2, 0.001); };
const ease = (t) => t * t * (3 - 2 * t);

/* The wooden shape of the palette, so that paint stays on it. */
const EDGE = [[-0.62, -0.02], [-0.56, 0.3], [-0.26, 0.44], [0.1, 0.43], [0.44, 0.35], [0.64, 0.1], [0.58, -0.2], [0.34, -0.36], [0.1, -0.24], [-0.08, -0.27], [-0.28, -0.4], [-0.52, -0.3]];
export const PAINTS = [["White", "#eae6da"], ["Yellow", "#e8b21a"], ["Ochre", "#b5772a"], ["Red", "#a81f1c"], ["Umber", "#4a2a1a"], ["Green", "#3f5f2a"], ["Turquoise", "#3f97b5"], ["Blue", "#1b2f86"]];
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Paint takes light away, so colours multiply instead of adding: yellow and blue make green. */
export const blend = (a, b, k) => a.map((v, i) => Math.exp(Math.log(v + 4) * (1 - k) + Math.log(b[i] + 4) * k) - 4);

/** One brush for the whole table. It carries paint from the palette to the canvas, gives it away as it moves, and picks up what it crosses. */
function tool() {
  let seed = 3; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  return { load: null, wet: 0, r, hairs: Array.from({ length: 34 }, (_, i) => ({ at: (i / 33 - 0.5) * 2 + (r() - 0.5) * 0.05, w: 1.2 + r() * 2.6, shade: 0.86 + r() * 0.26, wet: 0.2 + r() * 0.8 })) };
}

/** A surface that takes paint: the wood of the palette, or the canvas on its easel. */
function surface(mesh, uniforms, ROOM, brush, { W, H, shape, weave = 0 }) {
  const uv = mesh.geometry.attributes.uv; const pos = mesh.geometry.attributes.position;
  { // The packed model keeps its corners in small numbers; spread them over the picture again.
    const at = new Float32Array(uv.count * 2); for (const k of [0, 1]) { const v = Array.from({ length: uv.count }, (_, i) => uv.getComponent(i, k)); const low = Math.min(...v); const wide = Math.max(...v) - low; v.forEach((x, i) => { at[i * 2 + k] = (x - low) / wide; }); }
    mesh.geometry.setAttribute("uv", new BufferAttribute(at, 2));
  }
  /* Which way the picture runs across the surface, and which way the surface faces. */
  const flat = mesh.geometry.attributes.uv; const near = (u, v) => { let best = 0; let d = 9; for (let i = 0; i < flat.count; i += 1) { const e = Math.hypot(flat.getX(i) - u, flat.getY(i) - v); if (e < d) { d = e; best = i; } } return new Vector3().fromBufferAttribute(pos, best); };
  const o = near(0, 0); const across = near(1, 0).sub(o).normalize(); const down = near(0, 1).sub(o).normalize(); const out = across.clone().cross(down).normalize(); { const face = out.clone().transformDirection(mesh.matrix); if (face.y + face.z < 0) out.negate(); }
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; const g = canvas.getContext("2d", { willReadFrequently: true }); if (shape) g.clip(shape, "evenodd");
  const map = new CanvasTexture(canvas); map.flipY = false; map.colorSpace = SRGBColorSpace; map.anisotropy = 8; let last = null; const before = [];
  const under = (x, y) => { const d = g.getImageData(Math.max(0, Math.min(W - 1, Math.round(x))), Math.max(0, Math.min(H - 1, Math.round(y))), 1, 1).data; return d[3] > 60 ? [d[0], d[1], d[2]] : null; };
  const copy = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; c.getContext("2d").drawImage(canvas, 0, 0); return c; };
  const api = {
    canvas, normal: out, get steps() { return before.length; },
    lift() { last = null; },
    keep() { before.push(copy()); if (before.length > 12) before.shift(); },
    undo() { const c = before.pop(); if (!c) return; g.clearRect(0, 0, W, H); g.drawImage(c, 0, 0); map.needsUpdate = true; },
    clear() { g.clearRect(0, 0, W, H); before.length = 0; map.needsUpdate = true; },
    /** Wet paint already lying here goes into the bristles. */
    soak(u, v) { const there = under(u * W, v * H); if (!there) return false; brush.load = brush.load && brush.wet > 0.15 ? blend(brush.load, there, 0.5) : there; brush.wet = Math.min(1, brush.wet + 0.45); return true; },
    /** The brush moves over the surface, at a place given from 0 to 1 each way, and leaves what it carries. */
    touch(u, v, width = 22) {
      if (!brush.load) return; const x = u * W; const y = v * H; if (!last) { last = Object.assign([x, y], { fresh: true, run: 0 }); return; }
      const dx = x - last[0]; const dy = y - last[1]; const far = Math.hypot(dx, dy); if (far < 2) return; const aim = Math.atan2(dy, dx); brush.angle = last.fresh ? aim : brush.angle; const steps = Math.ceil(far / 5); g.lineCap = "round";
      for (let k = 0; k < steps; k += 1) {
        const ax = last[0] + (dx * k) / steps; const ay = last[1] + (dy * k) / steps; const bx = last[0] + (dx * (k + 1)) / steps; const by = last[1] + (dy * (k + 1)) / steps; const { wet } = brush;
        const there = under(bx, by); if (there) { brush.load = blend(brush.load, there, 0.05); brush.wet = Math.min(1, wet + 0.004); } else brush.wet = wet * (weave ? 0.9978 : 0.9955);
        // Bristles drag behind the hand, so a turn becomes a curve instead of a corner.
        { let d = aim - brush.angle; d = Math.atan2(Math.sin(d), Math.cos(d)); brush.angle += d * 0.16; } const [nx, ny] = [-Math.sin(brush.angle), Math.cos(brush.angle)]; brush.gone = (brush.gone ?? 0) + 5; const edge = width * (0.6 + 0.4 * wet) * (0.92 + 0.08 * Math.sin(brush.gone * 0.021)) * Math.min(1, 0.45 + (last.run ?? 1) * 0.02 + k * 0.1);
        for (const h of brush.hairs) { if (h.wet > wet * 1.5 + 0.08) continue; const off = h.at * edge; g.strokeStyle = `rgb(${brush.load.map((q) => Math.round(Math.min(255, Math.max(0, q * h.shade)))).join(" ")} / ${(0.42 + 0.5 * wet).toFixed(2)})`; g.lineWidth = h.w * (width / 17); g.beginPath(); g.moveTo(ax + nx * off, ay + ny * off); g.lineTo(bx + nx * off, by + ny * off); g.stroke(); }
      }
      last = Object.assign([x, y], { run: (last.run ?? 0) + far }); map.needsUpdate = true;
    },
    draw(path, width) { for (let k = 1; k < path.length; k += 1) for (let t = 0; t <= 8; t += 1) api.touch(path[k - 1][0] + ((path[k][0] - path[k - 1][0]) * t) / 8, path[k - 1][1] + ((path[k][1] - path[k - 1][1]) * t) / 8, width); api.lift(); },
  };
  mesh.material = new ShaderMaterial({
    uniforms: { ...uniforms, tPaint: { value: map }, uU: { value: across }, uV: { value: down }, uN: { value: out } }, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: "varying vec2 vUv; varying vec3 vV, vAt, vU, vW, vN; uniform vec3 uU, uV, uN; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; mat3 k = mat3(viewMatrix) * mat3(modelMatrix); vU = normalize(k * uU); vW = normalize(k * uV); vN = normalize(k * uN); vec4 m = viewMatrix * w; vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }",
    fragmentShader: /* glsl */ `varying vec2 vUv; varying vec3 vV, vAt, vU, vW, vN; uniform sampler2D tPaint; uniform vec4 uClip; uniform float uGain, uShade; ${ROOM}
      float thick(vec2 p) { vec4 t = texture2D(tPaint, p); return t.a * (0.5 + 1.6 * dot(t.rgb, vec3(0.3, 0.6, 0.1))); }
      void main() { float out_ = length(vAt - uClip.xyz) / uClip.w; if (out_ > 1.0) discard; vec4 t = texture2D(tPaint, vUv); if (t.a < 0.02) discard; vec2 e = vec2(1.6 / ${W}.0, 1.6 / ${H}.0);
        // The threads of the canvas: thin paint catches only on their tops.
        float thread = ${weave.toFixed(2)} * (0.5 + 0.25 * sin(vUv.x * ${W}.0 * 1.05) + 0.25 * sin(vUv.y * ${H}.0 * 1.05)); float body = smoothstep(0.02 + thread * 0.45, 0.4 + thread * 0.6, t.a);
        vec2 d = vec2(thick(vUv + vec2(e.x, 0.0)) - thick(vUv - vec2(e.x, 0.0)), thick(vUv + vec2(0.0, e.y)) - thick(vUv - vec2(0.0, e.y))); vec3 n = normalize(vN - vU * d.x * 1.15 - vW * d.y * 1.15);
        float f = 0.035 + 0.5 * pow(1.0 - max(0.0, dot(n, vV)), 5.0); vec3 col = t.rgb * (0.2 + 0.66 * key(n)) + room(reflect(-vV, n), 0.14) * f; gl_FragColor = vec4(col * uGain * (1.0 - uShade * smoothstep(0.5, 1.0, out_)), body); }`,
  });
  return api;
}

/** The outline of the palette, with its thumb hole left out, so that paint stays on the wood. */
function wood(W, H) {
  const px = ([x, y]) => [(x / 1.3 + 0.5) * W, (0.5 - y / 0.92) * H]; const inner = EDGE.map(([x, y]) => px([x * 0.94 + 0.005, y * 0.92 + 0.005])); const n = inner.length; const shape = new Path2D(); const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  shape.moveTo(...mid(inner[n - 1], inner[0])); inner.forEach((p, i) => shape.quadraticCurveTo(...p, ...mid(p, inner[(i + 1) % n]))); shape.closePath(); const hole = px([0.36, -0.13]); shape.moveTo(hole[0] + 72, hole[1]); shape.ellipse(...hole, 72, 60, 0, 0, 6.2832); return shape;
}
/* What was mixed before the visitor came. */
const MORNING = [[7, [[0.6, 0.44], [0.52, 0.5], [0.58, 0.54], [0.5, 0.6]]], [6, [[0.66, 0.46], [0.57, 0.52], [0.62, 0.58], [0.54, 0.62]]], [0, [[0.5, 0.54], [0.6, 0.57], [0.55, 0.63]]], [1, [[0.28, 0.46], [0.36, 0.5], [0.3, 0.56]]], [5, [[0.33, 0.44], [0.4, 0.51], [0.33, 0.58]]], [3, [[0.24, 0.6], [0.31, 0.65], [0.26, 0.7]]], [2, [[0.29, 0.6], [0.34, 0.67]]]];

/** The brush itself: lacquered wood, a brass collar, and bristles that show what they hold. */
function handle(uniforms, ROOM) {
  const tint = { value: new Color("#5a4632") }; const g = new Group(); g.visible = false;
  const coat = (colour, blur, shine) => new ShaderMaterial({ uniforms: { uGain: uniforms.uGain, uC: colour }, vertexShader: "varying vec3 vN, vV, vO; void main() { vO = position; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }", fragmentShader: `varying vec3 vN, vV, vO; uniform vec3 uC; uniform float uGain; ${ROOM} void main() { vec3 n = normalize(vN); float f = 0.05 + pow(1.0 - max(0.0, dot(n, vV)), 4.0) * 0.6; gl_FragColor = vec4((uC * (0.16 + 0.8 * key(n)) + room(reflect(-vV, n), ${blur.toFixed(2)}) * (f * ${shine.toFixed(2)} + uC * ${(shine * 0.12).toFixed(3)})) * uGain, 1.0); }` });
  const turned = (points) => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 28);
  g.add(new Mesh(turned([[0.0005, 0], [0.006, 0.012], [0.0135, 0.04], [0.0165, 0.075], [0.0135, 0.1]]), coat(tint, 0.3, 0.5)), new Mesh(turned([[0.0138, 0.092], [0.0142, 0.1], [0.0125, 0.135], [0.0142, 0.139], [0.0125, 0.143], [0.0122, 0.18]]), coat({ value: new Color("#b98d4c") }, 0.06, 1.6)), new Mesh(turned([[0.0122, 0.178], [0.0165, 0.24], [0.0175, 0.3], [0.012, 0.46], [0.0078, 0.64], [0.0062, 0.8], [0.0005, 0.812]]), coat({ value: new Color("#5d1f16") }, 0.05, 1)));
  return { g, tint };
}

export function table(n, { within, ROOM }) {
  const home = n.wp.parent; const uniforms = n.wp.userData.uniforms; const solid = []; const ray = new Raycaster(); const flat = new Plane(); const up = new Vector3(); const hit = new Vector3(); const o = new Vector3();
  const only = (m) => { m.renderOrder = 2; home.add(m); return m; };
  /* A soft shadow under each piece: the pieces can move, so the bake leaves it out. */
  const dark = document.createElement("canvas"); dark.width = dark.height = 64; { const g = dark.getContext("2d"); const d = g.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, "rgb(255 255 255 / 0.95)"); d.addColorStop(0.45, "rgb(255 255 255 / 0.7)"); d.addColorStop(1, "rgb(255 255 255 / 0)"); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }
  const soft = new CanvasTexture(dark); const ground = new PlaneGeometry(1, 1); ground.rotateX(-Math.PI / 2);
  const glow = (colour, opacity, map) => within(new MeshBasicMaterial({ color: colour, map, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), uniforms);
  const shade = new Group(); home.add(shade);

  const kinds = {}; for (const colour of "wb") [...KINDS].forEach((k, i) => { const t = n[colour + k]; kinds[colour + k] = { t, off: t.position.clone().sub(place((i % 3) * 3, ROWS[colour][Math.floor(i / 3)])) }; t.visible = false; });
  let men = []; const make = (kind, count) => {
    const { t, off } = kinds[kind]; const g = new Group(); const body = t.clone(); body.visible = true; body.position.copy(off); body.name = ""; g.add(body); g.rotation.y = Math.sin(count * 7.3) * 0.1; home.add(g);
    const under = only(new Mesh(ground, glow("#05060a", 0.6, soft))); const size = kind[1] === "p" ? 0.27 : 0.33; under.scale.set(size * 1.12, 1, size); shade.add(under);
    const man = { kind, g, body, under, from: new Vector3(), to: new Vector3(), t: 1, time: 1, arc: 0, lift: 0, up: 0, at: -1, lean: 0, wait: 0 }; body.userData.man = man; solid.push(body); return man;
  };
  const clear = () => { for (const m of men) { home.remove(m.g); shade.remove(m.under); m.under.material.dispose(); } men = []; solid.length = 0; for (let k = 0; k < 8; k += 1) if (paints[k]) solid.push(paints[k]); solid.push(n.mix, n.easel); };
  const paints = Array.from({ length: 8 }, (_, k) => n[`paint${k}`]); 
  const brush = tool(); for (const m of [n.mix, n.easel]) m.updateMatrix(); const mix = surface(n.mix, uniforms, ROOM, brush, { W: 1300, H: 920, shape: wood(1300, 920) }); const easel = surface(n.easel, uniforms, ROOM, brush, { W: 1392, H: 1044, weave: 1 });
  const wand = handle(uniforms, ROOM); home.add(wand.g); const reach = { on: false, at: new Vector3(), dir: new Vector3(0, 1, 0), press: 0, down: 0 }; const want = new Quaternion(); const tall = new Vector3(0, 1, 0);
  const morning = () => { for (const [i, path] of MORNING) { brush.load = rgb(PAINTS[i][1]); brush.wet = 1; mix.draw(path, 26); } brush.load = null; brush.wet = 0; }; morning();
  const show = () => { if (brush.load) wand.tint.value.setRGB(...brush.load.map((v) => v / 255), SRGBColorSpace); else wand.tint.value.set("#5a4632"); };
  const art = {
    get loaded() { return Boolean(brush.load); }, get wet() { return brush.wet; }, get colour() { return brush.load; }, get strokes() { return easel.steps; }, picture: easel.canvas,
    take(i) { brush.load = rgb(PAINTS[i][1]); brush.wet = 1; show(); },
    begin(h) { if (h.canvas) { easel.keep(); easel.touch(...h.canvas); } else if (h.mix) { mix.soak(...h.mix); mix.touch(...h.mix, 30); } reach.down = 1; show(); },
    pull(h) { if (h.canvas) { mix.lift(); easel.touch(...h.canvas, 20); } else if (h.mix) { easel.lift(); mix.touch(...h.mix, 30); } else { mix.lift(); easel.lift(); } show(); },
    end() { mix.lift(); easel.lift(); reach.down = 0; },
    /** One stroke on the canvas without a pointer, for keyboards. */
    stroke(i) { art.take(i); easel.keep(); const { r } = brush; const x = 0.15 + r() * 0.5; const y = 0.15 + r() * 0.65; const bend = (r() - 0.5) * 0.2; easel.draw([[x, y], [x + 0.1, y + bend], [x + 0.22, y + bend * 0.4]], 24); show(); },
    undo() { easel.undo(); }, fresh() { easel.clear(); mix.clear(); morning(); show(); },
    /** Where the brush is held. Nothing puts it away. */
    hold(h) { reach.on = Boolean(h); if (!h?.point) return; reach.at.copy(h.point); if (h.canvas) reach.dir.set(0.62, -0.1, 0.78); else reach.dir.set(0.55, 0.8, 0.3); reach.dir.normalize(); },
  };

  /* Marks on the squares: where a piece may go, what it may take, the last move, a king in danger. */
  const disc = new CircleGeometry(0.036, 28); disc.rotateX(-Math.PI / 2); const ring = new RingGeometry(0.108, 0.126, 44); ring.rotateX(-Math.PI / 2); const tile = new PlaneGeometry(SQUARE * 0.985, SQUARE * 0.985); tile.rotateX(-Math.PI / 2);
  const marks = new Group(); home.add(marks); let wash = {}; const put = (geometry, colour, opacity, q, y = 0.003) => { const m = new Mesh(geometry, glow(colour, opacity)); m.position.copy(spot(q)); m.position.y += y; m.rotation.y = TURN; m.renderOrder = 1; marks.add(m); };
  const repaint = () => { for (const m of [...marks.children]) { marks.remove(m); m.material.dispose(); } for (const q of wash.last ?? []) put(tile, "#f0c060", 0.3, q, 0.0015); if (wash.danger >= 0) put(tile, "#e0442c", 0.62, wash.danger, 0.002); if (wash.hover >= 0) put(tile, "#ffd98a", 0.28, wash.hover, 0.002); if (wash.chosen >= 0) put(tile, "#ffc44a", 0.62, wash.chosen, 0.0025); for (const [q, takes] of wash.may ?? []) put(takes ? ring : disc, takes ? "#e2452d" : "#7a4a08", takes ? 0.95 : 0.85, q, 0.004); };

  let lost = { w: 0, b: 0 }; const at = (q) => men.find((m) => m.at === q);
  const settle = (m) => { m.g.position.copy(m.to); m.t = 1; m.g.rotation.z = m.lean; };
  const send = (m, to, time, arc, wait = 0) => { m.from.copy(m.g.position); m.to.copy(to); m.t = 0; m.time = time; m.arc = arc; m.wait = wait; if (api.still) { m.wait = 0; settle(m); } };
  const away = (m, wait) => { const k = lost[m.kind[0]]; lost[m.kind[0]] += 1; m.at = -1; m.lean = 0; const to = tray(m.kind[0], k); if (m.lean) to.y += 0.085; send(m, to, 0.95, 0.5, wait); };
  const api = {
    still: false, art,
    /** Sets up a position at once. `gone` lists the pieces already taken. */
    set(board, gone) { clear(); lost = { w: 0, b: 0 }; board.forEach((kind, q) => { if (!kind) return; const m = make(kind, q); m.at = q; m.to.copy(spot(q)); settle(m); men.push(m); }); gone.forEach((kind, i) => { const m = make(kind, i + 70); men.push(m); away(m, 0); settle(m); }); shadows(); },
    move(m) { const man = at(m.from); const slow = 0.34 + man.to.distanceTo(spot(m.to)) * 0.34; if (m.taken !== undefined) away(at(m.taken), slow * 0.62); man.at = m.to; send(man, spot(m.to), slow, man.kind[1] === "n" ? 0.34 : 0.15); if (m.rook) { const r = at(m.rook[0]); r.at = m.rook[1]; send(r, spot(m.rook[1]), 0.5, 0.4, 0.2); } if (m.promote) man.crown = man.kind[0] + m.promote; if (api.still) crown(man); },
    marks(now) { wash = now; repaint(); }, hover(q) { if (wash.hover === q) return; wash.hover = q; repaint(); },
    lift(q) { for (const m of men) m.lift = m.at === q && q >= 0 ? 1 : 0; if (api.still) for (const m of men) m.up = m.lift; },
    /** A held piece follows the pointer; letting go of it returns the square it is over. */
    carry(q, x, y) { const m = at(q); if (!m) return; const p = onBoard(x, y, TOP + 0.12); if (p) { m.held = true; m.g.position.set(p.x, TOP, p.z); } },
    drop(q) { const m = at(q); if (!m?.held) return -1; m.held = false; const [i, j] = back(m.g.position).map(Math.round); m.from.copy(m.g.position); send(m, spot(q), 0.3, 0.02); return i >= 0 && i < 8 && j >= 0 && j < 8 ? j * 8 + i : -1; },
    /** What is under a point of the screen: a square of the board, a heap of paint, or a place on the palette. */
    at(x, y) {
      aim(x, y); const first = ray.intersectObjects(solid, false).find((h) => h.object.visible); const man = first?.object.userData.man; if (man) return man.at >= 0 ? { square: man.at } : { gone: man.kind };
      if (first) { const k = paints.indexOf(first.object); const point = home.worldToLocal(first.point.clone()); return k >= 0 ? { paint: k, point } : { [first.object === n.easel ? "canvas" : "mix"]: [first.uv.x, first.uv.y], point }; }
      const p = onBoard(x, y, TOP); if (!p) return {}; const [i, j] = back(p).map(Math.round); return i >= 0 && i < 8 && j >= 0 && j < 8 ? { square: j * 8 + i } : {};
    },
    get busy() { return men.some((m) => m.t < 1); }, see: null, spot,
  };
  const aim = (x, y) => { const { camera, size } = api.see; home.updateWorldMatrix(true, false); ray.setFromCamera({ x: (x / size.w) * 2 - 1, y: 1 - (y / size.h) * 2 }, camera); };
  const onBoard = (x, y, high) => { aim(x, y); up.set(0, 1, 0).transformDirection(home.matrixWorld); flat.setFromNormalAndCoplanarPoint(up, o.set(0, high, 0).applyMatrix4(home.matrixWorld)); return ray.ray.intersectPlane(flat, hit) ? home.worldToLocal(hit) : null; };
  const crown = (m) => { const kind = m.crown; m.crown = null; const fresh = make(kind, m.at); fresh.at = m.at; fresh.to.copy(spot(m.at)); settle(fresh); home.remove(m.g); shade.remove(m.under); men[men.indexOf(m)] = fresh; solid.splice(solid.indexOf(m.body), 1); };
  function shadows() { for (const m of men) { const p = m.g.position; const floor = m.at >= 0 || m.t < 0.5 ? TOP : 0.001; const high = Math.max(0, p.y + m.up * 0.06 - floor - (m.lean ? 0.085 : 0)); m.under.position.set(p.x + 0.022 + high * 0.5, floor + 0.0045, p.z - 0.012 - high * 0.25); m.under.material.opacity = 0.62 / (1 + high * 7); m.body.position.y = kinds[m.kind].off.y + m.up * 0.06; } }
  return { api, step(t, h, dt) {
    let moving = false;
    for (const m of men) {
      m.up += (m.lift - m.up) * (1 - Math.exp(-14 * dt)); if (m.held) { moving = true; continue; } if (m.t >= 1) continue; moving = true; if (m.wait > 0) { m.wait -= dt; continue; }
      m.t = Math.min(1, m.t + dt / m.time); const k = ease(m.t); m.g.position.lerpVectors(m.from, m.to, k); m.g.position.y += Math.sin(Math.PI * k) * m.arc; m.g.rotation.z = m.lean * k; if (m.t >= 1) { settle(m); if (m.crown) crown(m); }
    }
    if (reach.on) { // a hand is never quite still, and the tip lifts between strokes
      const fresh = !wand.g.visible; const k = api.still || fresh ? 1 : 1 - Math.exp(-30 * dt); reach.press += ((reach.down ? 0 : 0.035) - reach.press) * (api.still ? 1 : 1 - Math.exp(-18 * dt)); want.setFromUnitVectors(tall, reach.dir); wand.g.quaternion.slerp(want, fresh ? 1 : 1 - Math.exp(-9 * dt));
      hit.copy(reach.at).addScaledVector(reach.dir, reach.press); wand.g.position.lerp(hit, k); moving = true;
    }
    wand.g.visible = reach.on; shadows(); return moving;
  } };
}

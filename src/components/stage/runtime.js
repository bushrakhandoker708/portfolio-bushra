import { BoxGeometry, Color, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Vector3, WebGLRenderer } from "three";

/*
 * Relevia's runtime as an object: 28 translucent plates, one for each layer of
 * Qwen2.5-1.5B, with twelve columns of cells for its twelve attention heads. A
 * word passes through every plate, waits with the rest of its sentence, and goes
 * through the gate when the sentence is released. The cell brightness is drawn,
 * not measured. Same interface as engine.js, so ModelStage can hold either.
 */
const LAYERS = 28;
const FROM = -4.6;
const GAP = 0.2;
const WAIT = 1.75;
const GATE = 2.3;
const READ = 3.0;
const LINE = 1.75;
const ease = (t) => t * t * (3 - 2 * t);

/** Where each word sits: lines of a sentence, read from left to right by someone looking along the stack. */
export function setWords(sentences) {
  const out = [];
  let row = 0;
  sentences.forEach((s, n) => {
    let x = 0;
    s.text.split(" ").forEach((w, i, all) => {
      const width = 0.055 + w.length * 0.034;
      if (x + width > LINE) { x = 0; row += 1; }
      out.push({ n, held: Boolean(s.held), last: i === all.length - 1, width, z: LINE / 2 - x - width / 2, row });
      x += width + 0.06;
    });
    row += 1.5;
  });
  const rows = row - 1.5;
  return out.map((w) => ({ ...w, y: (rows / 2 - w.row) * 0.2 }));
}

/**
 * Whether a word has been let through. As in the app, only whole sentences pass,
 * and once one fails the rest waits until the complete reply has been checked.
 */
export function isReleased(words, i, { words: made = 0, policy }) {
  const w = words[i];
  if (i >= made) return false;
  const finished = made >= words.length;
  if (policy === "word") return !(w.held && finished);
  if (w.held) return false;
  const whole = words.every((x, k) => x.n !== w.n || k < made);
  const stuck = !finished && words.some((x) => x.held && x.n < w.n);
  return whole && !stuck;
}

export async function createStage({ canvas, state, onPick, onReady, onLost }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  const scene = new Scene();
  const root = new Group();
  scene.add(root);
  const camera = new PerspectiveCamera(27, 1.6, 0.1, 60);

  /* ---- The stack ---- */
  const plate = new PlaneGeometry(2.0, 2.0).rotateY(Math.PI / 2);
  const heat = new InstancedBufferAttribute(new Float32Array(LAYERS), 1);
  plate.setAttribute("heat", heat);
  plate.setAttribute("order", new InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => i), 1));
  const glass = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: `attribute float heat; attribute float order; varying vec2 vUv; varying float vHeat; varying float vOrder;
      void main() { vUv = uv; vHeat = heat; vOrder = order; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying float vHeat; varying float vOrder;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        vec2 q = abs(p) - 0.9;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.1;
        float w = fwidth(d);
        float inside = 1.0 - smoothstep(-w, w, d);
        float rim = 1.0 - smoothstep(0.008, 0.008 + w * 1.6, abs(d + 0.012));
        vec2 grid = (p * 0.5 / 0.84 + 0.5) * 12.0;
        vec2 cell = floor(grid);
        float within = step(0.0, grid.x) * step(0.0, grid.y) * step(grid.x, 12.0) * step(grid.y, 12.0);
        float on = hash(cell + vOrder * 7.0);
        float dots = within * (1.0 - smoothstep(0.07, 0.07 + fwidth(grid.x) * 1.3, length(fract(grid) - 0.5)));
        dots *= 0.04 + 0.6 * pow(on, 5.0) + vHeat * smoothstep(0.35, 0.9, on) * 1.2;
        vec3 c = mix(mix(vec3(0.43, 0.40, 0.95), vec3(0.80, 0.70, 1.0), vOrder / 27.0), vec3(1.0, 0.93, 0.98), clamp(vHeat * 0.75, 0.0, 1.0));
        float sheen = 0.5 + 0.5 * smoothstep(-1.0, 1.0, p.y + p.x * 0.35);
        float a = inside * (0.012 + 0.03 * sheen + 0.13 * vHeat + dots * 0.8) + rim * (0.1 + 0.34 * sheen * sheen + 0.55 * vHeat) * (0.45 + 0.55 * vOrder / 27.0);
        gl_FragColor = vec4(c, clamp(a, 0.0, 0.95));
      }`,
  });
  const stack = new InstancedMesh(plate, glass, LAYERS);
  const m4 = new Matrix4();
  for (let i = 0; i < LAYERS; i += 1) stack.setMatrixAt(i, m4.makeTranslation(FROM + i * GAP, 0, 0));
  stack.frustumCulled = false;
  root.add(stack);

  /* ---- The gate ---- */
  const bar = new BoxGeometry(1, 1, 1);
  const metal = new MeshBasicMaterial({ color: "#c9a06a" });
  const gate = new InstancedMesh(bar, metal, 4);
  const G = 1.16;
  const flat = new Quaternion();
  [[0, G, 0.022, 2 * G + 0.022], [0, -G, 0.022, 2 * G + 0.022], [G, 0, 2 * G, 0.022], [-G, 0, 2 * G, 0.022]].forEach(([z, y, h, d], i) => gate.setMatrixAt(i, m4.compose(new Vector3(GATE, y, z), flat, new Vector3(0.05, h, d))));
  root.add(gate);
  const veil = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uShut: { value: 1 }, uBad: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vUv; uniform float uShut; uniform float uBad;
      void main() { float y = vUv.y * 22.0; float l = abs(fract(y) - 0.5);
        gl_FragColor = vec4(mix(vec3(0.95, 0.80, 0.56), vec3(1.0, 0.55, 0.6), uBad), uShut * (0.05 + 0.2 * (1.0 - smoothstep(0.04, 0.04 + fwidth(y), l)))); }`,
  });
  const door = new PlaneGeometry(2 * G, 2 * G).rotateY(Math.PI / 2).translate(GATE, 0, 0);
  const curtain = new InstancedMesh(door, veil, 1);
  curtain.setMatrixAt(0, m4.identity());
  curtain.renderOrder = 3;
  root.add(curtain);

  /* ---- Words ---- */
  const words = setWords(state?.sentences ?? []);
  const ink = new MeshBasicMaterial({ transparent: true });
  const tiles = new InstancedMesh(bar, ink, Math.max(1, words.length));
  tiles.frustumCulled = false;
  tiles.renderOrder = 4;
  root.add(tiles);
  const calm = new Color("#fff3dc");
  const bad = new Color("#d4695e");
  const colour = new Color();
  const at = words.map(() => ({ born: -1, out: 0 }));
  let given = state ?? {};
  let spark = -1;
  let idle = 2;
  let shut = 1;
  let wrong = 0;
  const pos = new Vector3();
  const size = new Vector3();
  const glow = (x, k) => { for (let i = 0; i < LAYERS; i += 1) heat.array[i] = Math.max(heat.array[i], k * Math.exp(-(((FROM + i * GAP - x) / 0.34) ** 2))); };

  function step(dt) {
    let busy = false;
    let open = false;
    let seesBad = false;
    const finished = (given.words ?? 0) >= words.length;
    heat.array.fill(0);
    words.forEach((w, i) => {
      const a = at[i];
      const made = i < (given.words ?? 0);
      if (!made) { a.born = -1; a.out = 0; } else if (a.born < 0) a.born = 0;
      if (made && a.born < 1) { a.born = Math.min(1, a.born + dt / 0.75); busy = true; }
      const want = made && a.born >= 1 && isReleased(words, i, given) ? 1 : 0;
      if (a.out !== want) { a.out = want ? Math.min(1, a.out + dt / 0.7) : Math.max(0, a.out - dt / 0.5); busy = true; open ||= want === 1; }
      const t = Math.max(0, a.born);
      const travel = FROM - 0.6 + (WAIT - FROM + 0.6) * t;
      if (made && t < 1) glow(travel, 1);
      const settle = ease(Math.max(0, (t - 0.72) / 0.28));
      const struck = made && w.held && t >= 1 && finished;
      seesBad ||= made && w.held && !struck && t >= 1;
      pos.set(travel + ease(a.out) * (READ - WAIT), w.y * settle, w.z * settle);
      size.set(0.02, made ? 0.07 + 0.045 * settle : 0, made ? 0.07 + (w.width - 0.07) * settle : 0);
      if (struck) size.y *= 0.24;
      tiles.setMatrixAt(i, m4.compose(pos, flat, size));
      colour.copy(calm).lerp(bad, w.held ? settle : 0);
      if (struck) colour.multiplyScalar(0.62);
      tiles.setColorAt(i, colour);
    });
    // At rest one quiet pulse shows that the plates are one machine.
    if (spark < 0 && !busy) { idle += dt; if (idle > 3) { spark = 0; idle = 0; } }
    if (spark >= 0) { spark += dt / 2.6; glow(FROM - 0.4 + spark * 5.6, 0.55 * Math.sin(Math.min(1, spark) * Math.PI)); if (spark >= 1) spark = -1; busy = true; }
    const shutTo = open || given.policy === "word" ? 0 : 1;
    const wrongTo = seesBad ? 1 : 0;
    busy ||= Math.abs(shutTo - shut) + Math.abs(wrongTo - wrong) > 0.01;
    shut += (shutTo - shut) * (1 - Math.exp(-9 * dt));
    wrong += (wrongTo - wrong) * (1 - Math.exp(-7 * dt));
    veil.uniforms.uShut.value = shut;
    veil.uniforms.uBad.value = wrong;
    metal.color.set("#c9a06a").lerp(bad, wrong);
    heat.needsUpdate = true;
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    return busy;
  }

  /* ---- Looking round it ---- */
  const turn = { yaw: 0, to: 0, down: false, x: 0, moved: 0 };
  const onDown = (e) => { Object.assign(turn, { down: true, x: e.clientX, moved: 0 }); canvas.setPointerCapture?.(e.pointerId); };
  const onMove = (e) => {
    if (!turn.down) { if (e.pointerType === "mouse") { const b = canvas.getBoundingClientRect(); turn.to = ((e.clientX - b.left) / b.width - 0.5) * 0.12; } return; }
    const dx = e.clientX - turn.x;
    turn.moved += Math.abs(dx);
    turn.to = Math.max(-0.45, Math.min(0.4, turn.to + dx * 0.004));
    turn.x = e.clientX;
  };
  const onUp = (e) => { if (turn.down && turn.moved < 6 && e.type === "pointerup") onPick?.("runtime"); turn.down = false; };
  const onLeave = () => { turn.to = 0; };
  const listeners = { pointerdown: onDown, pointermove: onMove, pointerup: onUp, pointercancel: onUp, pointerleave: onLeave };
  Object.entries(listeners).forEach(([k, f]) => canvas.addEventListener(k, f, { passive: true }));

  let frame = 0;
  let last = 0;
  let dirty = 2;
  function draw() {
    root.rotation.y = turn.yaw;
    camera.position.set(5.6, 2.7, 9.2);
    camera.lookAt(-0.35, -0.3, 0);
    renderer.render(scene, camera);
  }
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // The whole run, from the first plate to the reader, stays in view at any shape.
    camera.fov = (2 * Math.atan(Math.max(0.375 / camera.aspect, 0.158)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    dirty = 2;
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const move = (turn.to - turn.yaw) * (1 - Math.exp(-5 * dt));
    turn.yaw += move;
    if (!step(dt) && Math.abs(move) < 1e-5 && dirty <= 0) return;
    dirty -= 1;
    draw();
  }
  function start() { if (!frame) { last = 0; dirty = 2; frame = requestAnimationFrame(tick); } }
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  const lost = (e) => { e.preventDefault(); stop(); onLost?.(); };
  canvas.addEventListener("webglcontextlost", lost);
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  step(0);
  resize();
  draw();
  onReady?.();
  return {
    run: (on) => (on ? start() : stop()),
    set: (next) => { given = next ?? {}; dirty = 2; },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose: () => {
      stop();
      watcher.disconnect();
      Object.entries(listeners).forEach(([k, f]) => canvas.removeEventListener(k, f));
      canvas.removeEventListener("webglcontextlost", lost);
      [plate, bar, door, glass, metal, veil, ink, stack, gate, curtain, tiles].forEach((x) => x.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

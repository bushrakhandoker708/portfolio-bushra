import { BackSide, CustomBlending, FrontSide, Group, ImageBitmapLoader, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Texture, WebGLRenderer } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/*
 * A credential on display: the official artwork on a white card, inside a block of
 * clear glass on a champagne foot. The artwork is drawn in its own colours with no
 * lighting, so nothing here alters it. The room is a few soft lights worked out in
 * the shader. Same interface as engine.js, so ModelStage can hold it.
 */
const W = 2.62;
const H = 2.86;
const FOOT = -H / 2 - 0.02;
const FAR = 0.85;
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const VERTEX = `varying vec3 vN; varying vec3 vO; varying vec3 vP; varying vec3 vL;
  void main() { vN = normalize(mat3(modelMatrix) * normal); vO = normal; vL = position; vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const ROOM = `varying vec3 vN; varying vec3 vO; varying vec3 vP; varying vec3 vL;
  float lamp(vec2 p, vec2 c, vec2 s, float soft) { vec2 d = abs(p - c) - s; return (1.0 - smoothstep(0.0, soft, d.x)) * (1.0 - smoothstep(0.0, soft, d.y)); }
  vec3 room(vec3 r) {
    vec2 a = vec2(atan(r.x, r.z), r.y);
    vec3 c = mix(vec3(0.035, 0.03, 0.022), vec3(0.16, 0.15, 0.13), smoothstep(-0.4, 1.0, r.y));
    c += vec3(0.92, 0.95, 1.0) * lamp(a, vec2(-0.95, 0.25), vec2(0.16, 0.6), 0.22);
    c += vec3(0.95, 0.76, 0.50) * lamp(a, vec2(1.25, 0.1), vec2(0.22, 0.65), 0.3);
    c += vec3(0.80, 0.74, 0.64) * smoothstep(0.72, 0.98, r.y);
    return c;
  }`;
// Light is added and the page shows through by what is left, as with real glass.
const CLEAR = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor };

export async function createStage({ canvas, atlas, state, onReady, onLost }) {
  const loader = new ImageBitmapLoader();
  loader.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" });
  const image = await loader.loadAsync(atlas);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  const scene = new Scene();
  const root = new Group();
  scene.add(root);
  const camera = new PerspectiveCamera(26, 1, 0.1, 40);
  camera.position.set(0, 0.55, 9);
  camera.lookAt(0, -0.14, 0);

  const art = new Texture(image);
  art.colorSpace = SRGBColorSpace;
  art.flipY = false;
  art.anisotropy = renderer.capabilities.getMaxAnisotropy();
  art.minFilter = LinearMipmapLinearFilter;
  art.needsUpdate = true;

  const glass = (side) => new ShaderMaterial({
    ...CLEAR, side, vertexShader: VERTEX,
    fragmentShader: `${ROOM}
      void main() {
        vec3 v = normalize(vP - cameraPosition); vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        float f = 0.04 + 0.96 * pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 5.0);
        float edge = 1.0 - smoothstep(0.5, 0.995, abs(vO.z));
        vec3 c = room(reflect(v, n)) * mix(0.02 + f, 0.5, edge);
        c += edge * mix(vec3(0.30, 0.31, 0.28), vec3(0.42, 0.34, 0.22), 0.5 + 0.5 * vO.x) * ${side === BackSide ? "0.35" : "0.55"};
        gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)) * 0.45 + edge * 0.1, 0.0, 0.9));
      }`,
  });
  const [inside, outside] = [glass(BackSide), glass(FrontSide)];
  const white = new MeshBasicMaterial({ color: "#ffffff" });
  const ink = new MeshBasicMaterial({ map: art, transparent: true });
  const metal = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: `${ROOM}
      void main() {
        vec3 v = normalize(vP - cameraPosition); vec3 n = normalize(normalize(vN) + vec3(0.0, sin(vL.y * 420.0) * 0.012, 0.0));
        gl_FragColor = vec4((room(reflect(v, n)) * 1.15 + 0.16 + 0.22 * max(n.y, 0.0)) * vec3(0.90, 0.72, 0.48), 1.0);
      }`,
  });
  const ground = new ShaderMaterial({
    ...CLEAR, uniforms: { uYaw: { value: 0 } },
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vAt; uniform float uYaw;
      void main() {
        float pool = 1.0 - smoothstep(0.0, 1.0, length(vAt / vec2(1.72, 1.2)));
        float s = sin(uYaw); float k = cos(uYaw); vec2 q = abs(vec2(k * vAt.x - s * vAt.y, s * vAt.x + k * vAt.y)) - vec2(0.98, 0.37);
        float shade = 1.0 - smoothstep(-0.05, 0.6, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); shade *= shade;
        gl_FragColor = vec4(vec3(0.95, 0.76, 0.50) * pool * pool * 0.34 * (1.0 - shade * 0.95), max(shade * 0.85, pool * pool * 0.12));
      }`,
  });

  const put = (to, geometry, material, order, y = 0, z = 0) => { const m = new Mesh(geometry, material); m.position.set(0, y, z); m.renderOrder = order; to.add(m); return geometry; };
  const block = new RoundedBoxGeometry(W, H, 0.3, 6, 0.07);
  const shapes = [
    put(scene, new PlaneGeometry(7, 4).rotateX(-Math.PI / 2), ground, -1, FOOT - 0.125),
    put(root, new RoundedBoxGeometry(2.0, 0.2, 0.78, 6, 0.05), metal, 0, FOOT - 0.02),
    put(root, block, inside, 1),
    put(root, new RoundedBoxGeometry(2.22, 2.4, 0.03, 3, 0.014), white, 2),
    put(root, new PlaneGeometry(1.98, 1.98), ink, 3, 0, 0.018),
  ];
  put(root, block, outside, 4);

  /* It follows the hand, leans a little towards the pointer and then settles. It never spins by itself. */
  const turn = { yaw: 0, rest: 0, speed: 0, pitch: 0, pitchTo: 0, lean: 0, leanTo: 0, down: false, x: 0 };
  let dirty = 2;
  const limit = (v) => Math.max(-FAR, Math.min(FAR, v));
  const onDown = (e) => { Object.assign(turn, { down: true, x: e.clientX, speed: 0 }); canvas.setPointerCapture?.(e.pointerId); };
  const onMove = (e) => {
    if (turn.down) {
      const dx = (e.clientX - turn.x) * 0.0075;
      turn.x = e.clientX;
      turn.rest = limit(turn.rest + dx);
      if (!still()) turn.speed = dx * 22;
      return;
    }
    if (e.pointerType !== "mouse" || still()) return;
    const b = canvas.getBoundingClientRect();
    turn.leanTo = ((e.clientX - b.left) / b.width - 0.5) * 0.3;
    turn.pitchTo = ((e.clientY - b.top) / b.height - 0.5) * 0.12;
  };
  const onUp = () => { turn.down = false; };
  const onLeave = () => { turn.leanTo = 0; turn.pitchTo = 0; };
  const listeners = { pointerdown: onDown, pointermove: onMove, pointerup: onUp, pointercancel: onUp, pointerleave: onLeave };
  Object.entries(listeners).forEach(([k, f]) => canvas.addEventListener(k, f, { passive: true }));

  let frame = 0;
  let last = 0;
  function draw() {
    root.rotation.set(turn.pitch, turn.yaw + turn.lean, 0);
    ground.uniforms.uYaw.value = turn.yaw + turn.lean;
    renderer.render(scene, camera);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    if (!turn.down && turn.speed) {
      turn.rest = limit(turn.rest + turn.speed * dt);
      turn.speed *= Math.exp(-5 * dt);
      if (Math.abs(turn.speed) < 0.003) turn.speed = 0;
    }
    const near = (k, to, rate) => {
      const d = to - turn[k];
      const there = Math.abs(d) < 1e-4;
      turn[k] = there || still() ? to : turn[k] + d * (1 - Math.exp(-rate * dt));
      return !there;
    };
    const moving = [near("yaw", turn.rest, 9), near("lean", turn.leanTo, 4.5), near("pitch", turn.pitchTo, 4.5)].some(Boolean);
    if (!moving && dirty <= 0) return;
    dirty -= 1;
    draw();
  }
  function start() { if (!frame) { last = 0; dirty = 2; frame = requestAnimationFrame(tick); } }
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = (2 * Math.atan(Math.max(0.205, 0.195 / camera.aspect)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    draw();
  }
  const lost = (e) => { e.preventDefault(); stop(); onLost?.(); };
  canvas.addEventListener("webglcontextlost", lost);
  const set = (next) => { if (typeof next?.yaw === "number") { turn.rest = limit(next.yaw); turn.speed = 0; } dirty = 2; };
  set(state);
  turn.yaw = turn.rest;
  resize();
  draw();
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  onReady?.();
  return {
    run: (on) => (on ? start() : stop()),
    set,
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose: () => {
      stop();
      watcher.disconnect();
      Object.entries(listeners).forEach(([k, f]) => canvas.removeEventListener(k, f));
      canvas.removeEventListener("webglcontextlost", lost);
      [...shapes, inside, outside, white, ink, metal, ground, art].forEach((x) => x.dispose());
      image.close();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

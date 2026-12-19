import { ACESFilmicToneMapping, BackSide, BoxGeometry, BufferAttribute, CanvasTexture, CircleGeometry, Color, DirectionalLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Raycaster, RepeatWrapping, Scene, SRGBColorSpace, Vector2, WebGLRenderer } from "three";

/*
 * One renderer for every paper scene on the page. Each scene is drawn into an ordinary canvas, and only
 * while it is on screen and something in it moves.
 */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); export const mix = (a, b, k) => a + (b - a) * k; export const ease = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); }; export const span = (t, a, b) => ease((t - a) / (b - a));
export const random = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
export const paper2d = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };

export function createStudio({ small = false, calm = false } = {}) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.outputColorSpace = SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.setClearColor(0, 0);
  const room = new Scene(); room.add(new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ color: "#1b1815", side: BackSide })));
  const pane = (w, h, x, y, z, colour, power) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  pane(12, 14, -13, 13, 4, "#ffdcae", 7); pane(5, 18, 18, 5, -4, "#a9c2ff", 4); pane(20, 8, 0, 19, -6, "#fff0da", 2.2);
  const pm = new PMREMGenerator(renderer); const env = pm.fromScene(room, 0.04).texture; pm.dispose();

  /* Fibres: many short faint strokes and a soft unevenness. Paper, leather and cloth all begin with it. */
  const grain = (() => { const [c, g] = paper2d(512, 512); const r = random(9); g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 90; i += 1) { const x = r() * 512; const y = r() * 512; const q = 30 + r() * 90; const v = r() > 0.5 ? 255 : 0; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { if (x + dx + q < 0 || x + dx - q > 512 || y + dy + q < 0 || y + dy - q > 512) continue; const f = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); f.addColorStop(0, `rgb(${v} ${v} ${v} / 0.07)`); f.addColorStop(1, `rgb(${v} ${v} ${v} / 0)`); g.fillStyle = f; g.fillRect(0, 0, 512, 512); } } for (let i = 0; i < 9000; i += 1) { const v = r() > 0.5 ? 255 : 0; g.strokeStyle = `rgb(${v} ${v} ${v} / ${0.04 + r() * 0.1})`; const x = r() * 512; const y = r() * 512; const a = r() * 6.3; const l = 2 + r() * 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; return t; })();
  const card = (colour, more = {}) => new MeshStandardMaterial({ color: colour, roughness: 0.86, metalness: 0, bumpMap: grain, bumpScale: 0.55, envMap: env, envMapIntensity: 0.55, ...more });

  const stages = []; let frame = 0; let before = 0;
  const wake = () => { if (!frame) { before = 0; frame = requestAnimationFrame(loop); } };
  function loop(now) {
    const dt = before ? Math.min(0.05, (now - before) / 1000) : 1 / 60; before = now; frame = 0; let more = false;
    for (const s of stages) { if (!s.seen || document.hidden) continue; const moving = s.step(dt, now / 1000); if (moving || s.dirty) { s.dirty = false; draw(s); more = true; } }
    if (more) frame = requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  let rw = 0; let rh = 0; const tick = { draws: 0 };
  function draw(s) {
    const { canvas, ctx, camera } = s; const ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.8); const w = Math.round(canvas.clientWidth * ratio); const h = Math.round(canvas.clientHeight * ratio); if (!w || !h) return; tick.draws += 1;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } if (w > rw || h > rh) { rw = Math.max(rw, w); rh = Math.max(rh, h); renderer.setSize(rw, rh, false); }
    camera.aspect = w / h; s.frame?.(camera, w / h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.setViewport(0, rh - h, w, h); renderer.setScissor(0, rh - h, w, h); renderer.setScissorTest(true); renderer.render(s.scene, camera); ctx.clearRect(0, 0, w, h); ctx.drawImage(renderer.domElement, 0, 0, w, h, 0, 0, w, h); canvas.parentElement.dataset.live = "";
  }
  const ray = new Raycaster(); const p2 = new Vector2();
  const aim = (s, e) => { const r = s.canvas.getBoundingClientRect(); p2.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(p2, s.camera); return ray; };
  const pick = (s, e) => { for (const h of aim(s, e).intersectObjects(s.targets?.() ?? [], true)) { let o = h.object; let seen = o.visible; while (o && !o.userData.name) { o = o.parent; if (o && !o.visible) seen = false; } if (o && seen) return { ...h, name: o.userData.name, of: o }; } return null; };
  /** Puts a scene on a canvas. Dragging turns it a little, a tap reports what was touched, and `s.hold` may take a drag for itself. */
  function stage(canvas, s, { yaw = 0.5, pitch = [-0.16, 0.3] } = {}) {
    Object.assign(s, { canvas, ctx: canvas.getContext("2d"), dirty: true, seen: false, now: { yaw: 0, pitch: 0 }, want: { yaw: 0, pitch: 0 } }); stages.push(s); const ask = () => { s.dirty = true; wake(); }; s.ask = ask; let grab = null;
    const step = s.step; s.step = (dt, t) => { const f = calm ? 1 : 1 - Math.exp(-7 * dt); let left = 0; for (const k of ["yaw", "pitch"]) { const g = s.want[k] - s.now[k]; s.now[k] += g * f; left = Math.max(left, Math.abs(g)); } return step(dt, t) || left > 0.0006; };
    new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; if (s.seen) ask(); }, { rootMargin: "60px" }).observe(canvas); new ResizeObserver(ask).observe(canvas);
    const bound = () => { s.want.yaw = clamp(s.want.yaw, -yaw, yaw); s.want.pitch = clamp(s.want.pitch, ...pitch); ask(); };
    canvas.addEventListener("pointerdown", (e) => { if (e.button) return; const hit = pick(s, e); const own = s.hold?.(hit, e, aim(s, e)) ?? null; grab = { x: e.clientX, y: e.clientY, far: 0, hit, own }; if (own || e.pointerType !== "touch") canvas.setPointerCapture(e.pointerId); if (own) { canvas.style.touchAction = "none"; } });
    canvas.addEventListener("pointermove", (e) => { if (!grab) { if (e.pointerType === "mouse") { const h = pick(s, e); const name = h && s.warm?.(h); canvas.style.cursor = name ? "pointer" : "grab"; canvas.title = typeof name === "string" ? name : ""; } return; } const dx = e.clientX - grab.x; const dy = e.clientY - grab.y; grab.far += Math.hypot(dx, dy); if (grab.own) grab.own.move?.(aim(s, e), grab.far > 5); else if (grab.far > 5) { s.want.yaw += dx * 0.005; s.want.pitch += dy * 0.003; bound(); } grab.x = e.clientX; grab.y = e.clientY; });
    const end = (e) => { if (!grab) return; const g = grab; grab = null; canvas.style.touchAction = ""; g.own?.end?.(g.far > 5); if (e.type === "pointerup" && g.far <= 5) s.tap?.(g.hit); }; canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("keydown", (e) => { if (s.key?.(e)) { e.preventDefault(); return; } const d = { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key]; if (d) { e.preventDefault(); s.want.yaw += d; bound(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); s.tap?.(null); } });
    return s;
  }
  /** A dark desk with no edge, a warm lamp from the upper left and a cold window behind. */
  function desk(scene, { colour = "#2a211b", reach = 7, size = 4 } = {}) {
    scene.environment = env; scene.environmentIntensity = 0.3;
    const [c, g] = paper2d(256, 256); const f = g.createRadialGradient(128, 128, 20, 128, 128, 127); f.addColorStop(0, "#fff"); f.addColorStop(0.45, "#c8c8c8"); f.addColorStop(1, "#000"); g.fillStyle = f; g.fillRect(0, 0, 256, 256); const alpha = new CanvasTexture(c); const bump = grain.clone(); bump.repeat.set(7, 7); bump.needsUpdate = true;
    const top = new Mesh(new CircleGeometry(reach, 64), new MeshStandardMaterial({ color: colour, roughness: 0.62, bumpMap: bump, bumpScale: 1.6, alphaMap: alpha, transparent: true, envMap: env, envMapIntensity: 0.5 })); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; scene.add(top);
    const key = new DirectionalLight("#ffe0b8", 2.7); key.position.set(-3.2, 6.4, 3.4); key.castShadow = true; key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 16 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 5;
    const rim = new DirectionalLight("#9db6ff", 0.7); rim.position.set(4, 3, -5); const lamp = new PointLight("#ffb56a", 3, 9, 1.8); lamp.position.set(-2.8, 1.7, 0.4); scene.add(key, key.target, rim, lamp); return { top, key, lamp };
  }
  const camera = (fov = 30) => new PerspectiveCamera(fov, 1, 0.5, 60);
  return { renderer, env, grain, card, stage, desk, camera, small, calm, tick, wake, BufferAttribute };
}

import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";

/*
 * The three instruments of the diffusion study: the board of 784 pins, the network as glass
 * plates, and the 49 places the Transformer looks at. One renderer draws all of them into
 * ordinary canvases, and only while one is on screen and something in it moves.
 */
const IVORY = new Color("#efe5d0"); const CERAMIC = new Color("#16181c"); const RED = new Color("#c9402a"); const BLUE = new Color("#2f7fc4"); const AMBER = "#e9a544";
const TRAVEL = 4.4; const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createLab({ small = false, calm = false } = {}) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.outputColorSpace = SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.setClearColor(0, 0);

  /* A dark studio with one tall window, one cool strip and a dim ceiling, for the metal to reflect. */
  const studio = new Scene(); const wall = new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ color: "#26282d", side: BackSide })); studio.add(wall);
  const pane = (w, h, x, y, z, colour, power) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  pane(12, 16, -14, 8, 12, "#ffe8c8", 10); pane(5, 20, 17, 2, 7, "#bcd4ff", 7); pane(26, 9, 0, 18, 4, "#f2f0ff", 4); pane(18, 5, 2, -15, 12, "#ffd9b0", 2); pane(17, 14, 4, 5, 19, "#fff6ea", 2.4);
  const pm = new PMREMGenerator(renderer); const env = pm.fromScene(studio, 0.035).texture; pm.dispose();

  /* Fine brushed lines for the metal. */
  const grain = (() => { const c = document.createElement("canvas"); c.width = 512; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#909090"; g.fillRect(0, 0, 512, 64); for (let i = 0; i < 900; i += 1) { const v = 110 + ((i * 7919) % 90); g.fillStyle = `rgb(${v} ${v} ${v} / 0.5)`; g.fillRect((i * 193) % 512 - 100, (i * 31) % 64, 120 + ((i * 17) % 220), 1); } const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(1.5, 2); return t; })();
  const alloy = (colour, rough, brushed) => new MeshStandardMaterial({ color: colour, metalness: 1, roughness: rough, envMap: env, envMapIntensity: 1.5, roughnessMap: brushed ? grain : null });

  const stages = []; let frame = 0; let before = 0; let held = false;
  const wake = () => { if (!frame) { before = 0; frame = requestAnimationFrame(loop); } };
  function loop(now) {
    const dt = before ? Math.min(0.05, (now - before) / 1000) : 1 / 60; before = now; frame = 0; let more = false;
    for (const s of stages) { if (!s.seen || document.hidden) continue; const moving = s.step(calm ? 10 : dt, now / 1000); if (moving || s.dirty) { s.dirty = false; draw(s); more = true; } }
    if (more) frame = requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  let [rw, rh] = [0, 0];
  function draw(s) {
    const { canvas, ctx, camera } = s; const ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2); const w = Math.round(canvas.clientWidth * ratio); const h = Math.round(canvas.clientHeight * ratio); if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } if (w > rw || h > rh) { rw = Math.max(rw, w); rh = Math.max(rh, h); renderer.setSize(rw, rh, false); }
    camera.aspect = w / h; s.frame?.(camera, w / h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.setViewport(0, rh - h, w, h); renderer.render(s.scene, camera); ctx.clearRect(0, 0, w, h); ctx.drawImage(renderer.domElement, 0, 0, w, h, 0, 0, w, h); s.after?.(w / ratio, h / ratio);
  }
  /** Puts a scene on a canvas: turning by drag or arrow keys, taps, and drawing only when needed. */
  function stage(canvas, s, { turn = true, yaw = [-0.9, 0.9], pitch = [-0.5, 0.9] } = {}) {
    Object.assign(s, { canvas, ctx: canvas.getContext("2d"), dirty: true, seen: false }); stages.push(s); const ask = () => { s.dirty = true; wake(); }; s.ask = ask;
    new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; if (s.seen) ask(); }, { rootMargin: "80px" }).observe(canvas); new ResizeObserver(ask).observe(canvas);
    if (!turn) return s; let grab = null;
    const limit = () => { s.want.yaw = clamp(s.want.yaw, ...yaw); s.want.pitch = clamp(s.want.pitch, ...pitch); ask(); };
    canvas.addEventListener("pointerdown", (e) => { if (e.button) return; grab = { x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => { if (!grab) return; const dx = e.clientX - grab.x; const dy = e.clientY - grab.y; grab.far += Math.hypot(dx, dy); if (grab.far > 5) { s.want.yaw += dx * 0.006; s.want.pitch += dy * 0.005; limit(); } grab.x = e.clientX; grab.y = e.clientY; });
    const end = (e) => { if (!grab) return; const tap = grab.far <= 5 && e.type === "pointerup"; grab = null; if (tap) s.tap?.(pick(s, e.clientX, e.clientY)); }; canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]; if (!d) return; e.preventDefault(); s.want.yaw += d[0]; s.want.pitch += d[1]; limit(); });
    return s;
  }
  const ray = new Raycaster(); const p2 = new Vector2();
  const pick = (s, x, y) => { const r = s.canvas.getBoundingClientRect(); p2.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2); ray.setFromCamera(p2, s.camera); return ray.intersectObjects(s.targets, false)[0] ?? null; };
  const sun = (scene, size, at, power = 3.4) => { const l = new DirectionalLight("#fff0da", power); l.position.set(...at); l.castShadow = true; l.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 120 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 4; scene.add(l, l.target); return l; };
  const eased = (now, want, dt, k = 7) => { const f = 1 - Math.exp(-k * dt); let left = 0; for (const key of Object.keys(want)) { const g = want[key] - now[key]; now[key] += g * f; left = Math.max(left, Math.abs(g)); } return left > 0.0008; };

  /* ---- The board: every pixel is a steel pin with a ceramic tip that slides through a plate. ---- */
  function board(canvas, { opening = false } = {}) {
    const scene = new Scene(); scene.environment = env; const camera = new PerspectiveCamera(24, 1, 10, 260); const body = new Group(); scene.add(body); const sides = small ? 14 : 26;
    const R = 0.43; const pinShape = new CylinderGeometry(R * 0.86, R * 0.86, 12, sides, 1, true); pinShape.rotateX(Math.PI / 2); pinShape.translate(0, 0, -6.5);
    const tip = new LatheGeometry([[0.0001, 0], [R * 0.5, -0.015], [R * 0.78, -0.06], [R * 0.94, -0.16], [R, -0.3], [R, -0.82], [R * 0.86, -0.9]].reverse().map(([x, y]) => new Vector2(x, y)), sides); tip.rotateX(Math.PI / 2);
    const steel = alloy("#a9adb3", 0.3, true); const glaze = new MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.25, envMap: env, envMapIntensity: 0.75 });
    const shafts = new InstancedMesh(pinShape, steel, 784); const tips = new InstancedMesh(tip, glaze, 784); for (const m of [shafts, tips]) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; body.add(m); }
    const plate = new Mesh(new BoxGeometry(29.6, 29.6, 0.5), alloy("#2a2c31", 0.46, true)); plate.position.z = -0.25; plate.receiveShadow = true; body.add(plate);
    const rail = alloy("#7d7f84", 0.34, true); const dark = alloy("#1b1c20", 0.5, true); for (const [x, y, w, h] of [[0, 15.3, 32.2, 1.5], [0, -15.3, 32.2, 1.5], [15.3, 0, 1.5, 29.1], [-15.3, 0, 1.5, 29.1]]) { const b = new Mesh(new BoxGeometry(w, h, 2.6, 1, 1, 1), rail); b.position.set(x, y, -0.5); b.castShadow = b.receiveShadow = true; body.add(b); }
    const back = new Mesh(new BoxGeometry(31.6, 31.6, 12), dark); back.position.z = -6.9; body.add(back);
    for (const x of [-15.3, 15.3]) for (const y of [-15.3, 15.3]) { const s = new Mesh(new CylinderGeometry(0.42, 0.42, 0.25, 24), alloy("#c9b183", 0.25)); s.rotation.x = Math.PI / 2; s.position.set(x, y, 0.85); s.castShadow = true; body.add(s); }
    const ring = new Mesh(new TorusGeometry(0.72, 0.09, 12, 40), new MeshStandardMaterial({ color: AMBER, emissive: AMBER, emissiveIntensity: 0.9, roughness: 0.4 })); ring.visible = false; body.add(ring);
    const lamp = sun(body, 24, [-26, 24, 34]); lamp.target.position.set(0, 0, 0);
    const goal = new Float32Array(784); const high = new Float32Array(784); const tint = new Float32Array(784); const tintGoal = new Float32Array(784); const wait = new Float32Array(784); let chosen = -1; const m4 = new Matrix4(); const col = new Color(); let settled = false;
    const place = (i) => [(i % 28) - 13.5, 13.5 - Math.floor(i / 28)];
    const s = stage(canvas, {
      scene, camera, targets: [tips, shafts], now: { yaw: opening ? -0.5 : -0.32, pitch: opening ? 0.26 : 0.2, out: 0 }, want: { yaw: opening ? -0.36 : -0.32, pitch: opening ? 0.22 : 0.2, out: 0 }, pick: null,
      frame(cam, a) { const far = (opening ? (a > 1 ? 74 : 96) : 40 / Math.tan((24 * Math.PI) / 360) / 2) * (opening ? 1 : Math.max(1, 1.12 / a)) * 1.0; body.rotation.set(s.now.pitch, s.now.yaw, 0); const side = opening ? (a > 1 ? -far * Math.tan((12 * Math.PI) / 180) * a * 0.42 : 0) : 0; const drop = opening && a <= 1 ? -far * Math.tan((12 * Math.PI) / 180) * 0.42 : 0; cam.position.set(side, drop, far); cam.lookAt(side, drop, 0); },
      step(dt) {
        const turning = eased(s.now, s.want, dt); let moving = false;
        if (!settled) {
          const k = 1 - Math.exp(-9 * dt);
          for (let i = 0; i < 784; i += 1) {
            if (wait[i] > 0) { wait[i] -= dt; moving = true; continue; } const g = goal[i] + (i === chosen ? 0.36 : 0) - high[i]; const c = tintGoal[i] - tint[i]; if (Math.abs(g) + Math.abs(c) < 0.0006) continue; moving = true; high[i] += g * k; tint[i] += c * k; set(i);
          }
          shafts.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true; tips.instanceColor.needsUpdate = true; settled = !moving;
          ring.visible = chosen >= 0; if (chosen >= 0) { const [x, y] = place(chosen); ring.position.set(x, y, high[chosen] * TRAVEL + 0.2); }
        }
        return turning || moving;
      },
      tap(h) { if (h?.instanceId !== undefined) s.pick?.(h.instanceId); },
    }, { turn: !opening });
    function set(i) {
      const v = high[i]; const [x, y] = place(i); m4.makeTranslation(x, y, 0.75 + clamp(v, -0.12, 1.5) * TRAVEL); shafts.setMatrixAt(i, m4); tips.setMatrixAt(i, m4);
      const shown = clamp(v, 0, 1); col.copy(CERAMIC).lerp(IVORY, shown ** 1.15); if (tint[i]) { const t = Math.min(1, Math.abs(tint[i])); col.copy(CERAMIC).lerp(tint[i] > 0 ? RED : BLUE, t); } tips.setColorAt(i, col);
    }
    for (let i = 0; i < 784; i += 1) set(i);
    Object.assign(s, {
      /** Moves the pins to 784 values. `marks` colours them instead: above 0 red, below 0 blue. `wave` lets the change run across the board. */
      show(values, marks, wave = 0) { for (let i = 0; i < 784; i += 1) { goal[i] = values[i]; tintGoal[i] = marks?.[i] ?? 0; wait[i] = calm ? 0 : wave * ((i % 28) + Math.floor(i / 28)) / 54; } settled = false; s.ask(); },
      choose(i) { chosen = i; settled = false; s.ask(); }, reset() { Object.assign(s.want, { yaw: -0.32, pitch: 0.2 }); s.ask(); },
      look(yaw, pitch) { s.want.yaw = yaw; s.want.pitch = pitch; s.ask(); },
    });
    return s;
  }

  /* ---- The network: feature maps as frosted plates, joined by straight lines. ---- */
  function network(canvas, names, parts) {
    const scene = new Scene(); scene.environment = env; const camera = new PerspectiveCamera(22, 1, 10, 300); const body = new Group(); scene.add(body); sun(scene, 34, [-20, 34, 40], 2.2); const targets = [];
    const glass = (colour) => new MeshPhysicalMaterial({ color: colour, roughness: 0.28, metalness: 0, transparent: true, opacity: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, envMap: env, envMapIntensity: 1.1, depthWrite: false, emissive: AMBER, emissiveIntensity: 0 });
    const wire = new MeshStandardMaterial({ color: "#8e949c", metalness: 0.9, roughness: 0.35, envMap: env }); const copy = new MeshStandardMaterial({ color: "#62a6dd", emissive: "#2f6fa8", emissiveIntensity: 0.6, roughness: 0.5 });
    const TOP = 6.4; const MID = -1.6; const LOW = -7.4; const at = { enc1: [-17, TOP], enc2: [-10.5, MID], middle: [-4.2, LOW], refiner: [3, LOW], up1: [10.5, MID], up2: [17, TOP], time: [-4.2, LOW - 5.4], down1: [-17, MID], down2: [-10.5, LOW], out: [22.6, TOP] }; const of = {};
    const slab = (id, n, size, tone) => { const g = new Group(); const mat = glass(tone); for (let k = 0; k < n; k += 1) { const m = new Mesh(new BoxGeometry(0.16, size, size), mat); m.position.x = (k - (n - 1) / 2) * 0.46; m.castShadow = true; m.renderOrder = k; m.userData.id = id; g.add(m); targets.push(m); } g.position.set(...at[id], 0); body.add(g); of[id] = { g, mat, size, n }; };
    slab("enc1", 4, 7, "#c9d3de"); slab("enc2", 6, 4.4, "#c9d3de"); slab("middle", 8, 2.6, "#c9d3de"); slab("up1", 6, 4.4, "#d9d2c6"); slab("up2", 4, 7, "#d9d2c6");
    const dot = (id, shape, colour) => { const m = new Mesh(shape, new MeshStandardMaterial({ color: colour, metalness: 0.85, roughness: 0.32, envMap: env, emissive: AMBER, emissiveIntensity: 0 })); m.position.set(...at[id], 0); m.castShadow = true; m.userData.id = id; body.add(m); targets.push(m); of[id] = { g: m, mat: m.material, size: 1.4, n: 1 }; };
    dot("down1", new BoxGeometry(1.3, 1.3, 1.3), "#9aa1a9"); dot("down2", new BoxGeometry(1.3, 1.3, 1.3), "#9aa1a9"); dot("time", new CylinderGeometry(1, 1, 0.5, 40).rotateX(Math.PI / 2), "#b9a47c"); dot("out", new BoxGeometry(0.16, 7, 7), "#b9c0c8");
    /* The Transformer is 49 tokens: seven by seven beads, joined to one another by a frame. */
    const tokens = new InstancedMesh(new SphereGeometry(0.24, small ? 12 : 20, small ? 8 : 14), new MeshStandardMaterial({ color: AMBER, roughness: 0.28, metalness: 0.2, envMap: env, emissive: AMBER, emissiveIntensity: 0.25 }), 49); const m4 = new Matrix4(); for (let i = 0; i < 49; i += 1) tokens.setMatrixAt(i, m4.makeTranslation(0, (3 - Math.floor(i / 7)) * 0.62, ((i % 7) - 3) * 0.62)); tokens.position.set(...at.refiner, 0); tokens.userData.id = "refiner"; tokens.castShadow = true; tokens.computeBoundingSphere(); body.add(tokens); targets.push(tokens);
    const shell = new Mesh(new BoxGeometry(1.5, 5, 5), glass("#f0c070")); shell.position.copy(tokens.position); shell.userData.id = "refiner"; body.add(shell); targets.push(shell); of.refiner = { g: shell, mat: shell.material, size: 5, n: 1 };
    const run = (points, mat, arrow = true, r = 0.075) => { const list = []; for (let i = 1; i < points.length; i += 1) { const [a, b] = [points[i - 1], points[i]]; const w = Math.abs(b[0] - a[0]); const h = Math.abs(b[1] - a[1]); const m = new Mesh(new BoxGeometry(w + r * 2, h + r * 2, r * 2), mat); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); body.add(m); list.push(m); } if (arrow) { const [a, b] = points.slice(-2); const cone = new Mesh(new CylinderGeometry(0, 0.3, 0.75, 20), mat); cone.position.set(b[0], b[1], 0); const dx = Math.sign(b[0] - a[0]); const dy = Math.sign(b[1] - a[1]); cone.rotation.z = dx ? (-dx * Math.PI) / 2 : dy < 0 ? Math.PI : 0; cone.position.x -= dx * 0.37; cone.position.y -= dy * 0.37; body.add(cone); list.push(cone); } return list; };
    run([[-23, TOP], [-18.2, TOP]], wire); run([[-17, TOP - 3.6], [-17, MID], [-12.2, MID]], wire); run([[-10.5, MID - 2.3], [-10.5, LOW], [-6.3, LOW]], wire); const skip = run([[-2.2, LOW], [2.1, LOW]], wire); const straight = run([[-2.2, LOW], [10.5, LOW], [10.5, MID - 2.4]], wire); const bent = run([[3.9, LOW], [10.5, LOW], [10.5, MID - 2.4]], wire);
    run([[12.1, MID], [17, MID], [17, TOP - 3.7]], wire); run([[18.2, TOP], [22.2, TOP]], wire); run([[-4.2, LOW - 4.2], [-4.2, LOW - 1.5]], wire); run([[-15.8, TOP], [15.9, TOP]], copy, true, 0.06); run([[-8.7, MID], [8.9, MID]], copy, true, 0.06);
    /* The picture that goes in. */
    const face = document.createElement("canvas"); face.width = face.height = 28; const faceMap = new CanvasTexture(face); faceMap.colorSpace = SRGBColorSpace; faceMap.magFilter = 1003; const input = new Mesh(new BoxGeometry(0.16, 7, 7), [0, 1, 2, 3, 4, 5].map((i) => (i < 2 ? new MeshBasicMaterial({ map: faceMap, toneMapped: false }) : wire))); input.position.set(-23.4, TOP, 0); input.visible = false; body.add(input);
    const bead = new Mesh(new SphereGeometry(0.34, 24, 16), new MeshStandardMaterial({ color: "#fff2d8", emissive: "#ffd79a", emissiveIntensity: 2.4 })); bead.visible = false; body.add(bead);
    const trip = (on) => [[-23, TOP], [-17, TOP], [-17, MID], [-10.5, MID], [-10.5, LOW], [-4.2, LOW], ...(on ? [[3, LOW]] : []), [10.5, LOW], [10.5, MID], [17, MID], [17, TOP], [22.2, TOP]]; let going = -1; let pathNow = []; const v = new Vector3(); let on = true; let chosen = "refiner";
    const label = {}; for (const p of parts) { const e = document.createElement("span"); e.innerHTML = `${p.name}<small>${p.out}</small>`; names.append(e); label[p.id] = e; }
    const s = stage(canvas, {
      scene, camera, targets, now: { yaw: -0.5, pitch: 0.2, add: 1 }, want: { yaw: -0.5, pitch: 0.2, add: 1 }, onPick: null,
      frame(cam, a) { const wide = 25.4; const far = Math.max(17, wide / a) / Math.tan((11 * Math.PI) / 180); cam.position.set(0, -1.6, far); cam.lookAt(0, -1.6, 0); body.rotation.set(s.now.pitch, s.now.yaw, 0); },
      step(dt) {
        let moving = eased(s.now, s.want, dt); const k = s.now.add; shell.scale.setScalar(Math.max(0.001, k)); tokens.scale.setScalar(Math.max(0.001, k)); shell.visible = tokens.visible = k > 0.02;
        for (const [id, p] of Object.entries(of)) { const goal = id === chosen ? 0.5 : 0; const g = goal - p.mat.emissiveIntensity; if (Math.abs(g) > 0.004) { p.mat.emissiveIntensity += g * Math.min(1, dt * 8); moving = true; } }
        if (going >= 0) { going += dt * 13; let left = going; moving = true; for (let i = 1; i < pathNow.length; i += 1) { const [a, b] = [pathNow[i - 1], pathNow[i]]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (left <= d) { bead.position.set(a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d, 0); left = -1; break; } left -= d; } if (left >= 0) { going = -1; bead.visible = false; } }
        return moving;
      },
      after(w, h) { body.updateMatrixWorld(); for (const p of parts) { const [x, y] = at[p.id]; const size = of[p.id].size; v.set(x, y + (p.id === "time" ? -1.2 : size / 2 + 0.5), 0).applyMatrix4(body.matrixWorld).project(camera); const e = label[p.id]; const below = p.id === "time"; e.style.transform = `translate(${((v.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((0.5 - v.y * 0.5) * h).toFixed(1)}px) translate(-50%, ${below ? "0" : "-100%"})`; e.toggleAttribute("data-on", p.id === chosen); e.toggleAttribute("data-off", p.id === "refiner" && !on); } },
      tap(h) { if (h) s.onPick?.(h.object.userData.id); },
    }, { yaw: [-0.95, 0.5], pitch: [-0.2, 0.6] });
    const join = () => { for (const m of skip) m.visible = on; for (const m of bent) m.visible = on; for (const m of straight) m.visible = !on; }; join();
    Object.assign(s, {
      choose(id) { chosen = id; s.ask(); }, model(with_) { on = with_; s.want.add = on ? 1 : 0; join(); s.send(); }, send() { pathNow = trip(on); if (calm) { s.ask(); return; } going = 0; bead.visible = true; s.ask(); },
      digit(values) { const g = face.getContext("2d"); const d = g.createImageData(28, 28); for (let i = 0; i < 784; i += 1) { const q = clamp(values[i], 0, 1) * 255; d.data.set([q, q, q, 255], i * 4); } g.putImageData(d, 0, 0); faceMap.needsUpdate = true; input.visible = true; s.ask(); },
    });
    return s;
  }

  /* ---- Attention: 49 places over the digit, and how much weight the centre gave to each. ---- */
  function sky(canvas) {
    const scene = new Scene(); scene.environment = env; const camera = new PerspectiveCamera(24, 1, 5, 200); const body = new Group(); scene.add(body); sun(scene, 18, [-14, 26, 22], 2.4);
    const face = document.createElement("canvas"); face.width = face.height = 28; const map = new CanvasTexture(face); map.colorSpace = SRGBColorSpace; map.magFilter = 1003; map.generateMipmaps = false; map.minFilter = 1006;
    const floor = new Mesh(new PlaneGeometry(14, 14), new MeshBasicMaterial({ map, toneMapped: false, color: "#b9c2cd" })); floor.rotation.x = -Math.PI / 2; body.add(floor); const rim = new Mesh(new BoxGeometry(14.5, 0.5, 14.5), alloy("#55585e", 0.4, true)); rim.position.y = -0.27; body.add(rim);
    const at = (i) => [((i % 7) - 3) * 2, (Math.floor(i / 7) - 3) * 2]; const ballMat = new MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, envMap: env }); const balls = new InstancedMesh(new SphereGeometry(1, small ? 18 : 32, small ? 12 : 22), ballMat, 49); balls.castShadow = true; balls.frustumCulled = false; body.add(balls);
    const beam = new CylinderGeometry(1, 1, 1, 12, 1); beam.translate(0, 0.5, 0); const beams = new InstancedMesh(beam, new MeshStandardMaterial({ color: AMBER, emissive: AMBER, emissiveIntensity: 0.55, roughness: 0.5 }), 49); beams.frustumCulled = false; body.add(beams);
    const stems = new InstancedMesh(beam, alloy("#8a8d93", 0.4), 49); stems.frustumCulled = false; body.add(stems); const cross = new Mesh(new TorusGeometry(0.62, 0.07, 12, 48), new MeshStandardMaterial({ color: "#e8705a", emissive: "#e8705a", emissiveIntensity: 0.7 })); cross.rotation.x = Math.PI / 2; body.add(cross);
    const goal = new Float32Array(49); const now = new Float32Array(49); let top = 0.3; let chosen = -1; let settled = false; const m = new Matrix4(); const [a, b, y, x, z] = Array.from({ length: 5 }, () => new Vector3()); const col = new Color(); const low = new Color("#565b64"); const hot = new Color("#ffc46a");
    const lift = (w) => 0.9 + (w / 0.3) * 5.2;
    const s = stage(canvas, {
      scene, camera, targets: [balls], now: { yaw: -0.5, pitch: 0.62 }, want: { yaw: -0.5, pitch: 0.62 }, onPick: null,
      frame(cam, q) { const far = Math.max(11.4, 12.6 / q) / Math.tan((12 * Math.PI) / 180); cam.position.set(0, Math.sin(s.now.pitch) * far, Math.cos(s.now.pitch) * far); cam.lookAt(0, 1.6, 0); body.rotation.y = s.now.yaw; },
      step(dt) {
        const turning = eased(s.now, s.want, dt); if (settled) return turning; let moving = false; const k = 1 - Math.exp(-6 * dt); for (let i = 0; i < 49; i += 1) { const g = goal[i] - now[i]; if (Math.abs(g) > 1e-5) { now[i] += g * k; moving = true; } }
        const [cx, cz] = at(24); a.set(cx, lift(now[24]), cz); cross.position.copy(a);
        for (let i = 0; i < 49; i += 1) {
          const [px, pz] = at(i); const h = lift(now[i]); const size = 0.17 + Math.sqrt(now[i]) * 0.95 + (i === chosen ? 0.1 : 0); m.makeScale(size, size, size).setPosition(px, h, pz); balls.setMatrixAt(i, m); col.copy(low).lerp(hot, clamp((now[i] / top) ** 0.7, 0, 1)); if (i === chosen) col.set("#ffffff"); balls.setColorAt(i, col);
          m.makeScale(0.035, Math.max(0.01, h), 0.035).setPosition(px, 0, pz); stems.setMatrixAt(i, m);
          b.set(px, h, pz); y.copy(b).sub(a); const r = i === 24 ? 0 : 0.004 + now[i] * 0.85; x.set(y.z, 0, -y.x).normalize().multiplyScalar(r); z.crossVectors(x, y).normalize().multiplyScalar(r); m.makeBasis(x, y, z).setPosition(a); if (i === 24) m.makeScale(0, 0, 0); beams.setMatrixAt(i, m);
        }
        balls.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true; balls.instanceColor.needsUpdate = true; balls.boundingSphere = null; settled = !moving; return turning || moving;
      },
      tap(h) { if (h?.instanceId !== undefined) s.onPick?.(h.instanceId); },
    }, { yaw: [-1.6, 1.6], pitch: [0.2, 1.35] });
    Object.assign(s, {
      show(weights, most, values) { goal.set(weights); top = most; settled = false; const g = face.getContext("2d"); const d = g.createImageData(28, 28); for (let i = 0; i < 784; i += 1) { const q = clamp(values[i], 0, 1) * 255; d.data.set([q, q, q, 255], i * 4); } g.putImageData(d, 0, 0); map.needsUpdate = true; s.ask(); },
      choose(i) { chosen = i; settled = false; s.ask(); },
    });
    return s;
  }

  return { board, network, sky, renderer, hold(v) { held = v; }, get held() { return held; }, frames: () => stages.forEach((s) => s.ask()) };
}

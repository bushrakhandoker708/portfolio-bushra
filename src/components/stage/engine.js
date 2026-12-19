import { Color, CanvasTexture, MeshBasicMaterial, Raycaster, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { loadAtlas } from "./atlas";
import { ACTS } from "./acts";

/*
 * Shows one Blender exhibit. The light was path-traced in Cycles and baked into
 * the texture, so there are no lights or shadow maps here, only moving parts.
 * The camera comes from the Blender file, which is why the still and the live
 * model line up. Frames are drawn only when something has changed.
 */
export async function createStage({ canvas, name, model, atlas, state, cover = false, onPick, onReady, onLost }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  const scene = new Scene();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let gltf;
  let map;
  try {
    [gltf, map] = await Promise.all([loader.loadAsync(model), loadAtlas(atlas, 8)]);
  } catch (e) {
    renderer.dispose();
    throw e;
  }
  const baked = new MeshBasicMaterial({ map });
  const owned = [baked];
  const nodes = {};
  gltf.scene.traverse((o) => {
    if (o.name) nodes[o.name] = o;
    if (o.isMesh) o.material = baked;
    o.userData.home = o.position.clone();
    // Compressed meshes carry their size on the node, so an act must multiply it, not replace it.
    o.userData.size = o.scale.x;
  });
  // Ground and walls thin out into the page, the same way as in the still (faded() in blender/kit.py).
  let rooted = false;
  gltf.scene.traverse((o) => {
    const f = o.userData.fade;
    if (!f || !o.isMesh) return;
    rooted = true;
    const m = baked.clone();
    m.transparent = true;
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uMiddle: { value: new Vector3(f[0], f[2], -f[1]) }, uReach: { value: new Vector3(f[3], f[5], f[4]) }, uStart: { value: f[6] } });
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <project_vertex>", "#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;\nuniform vec3 uMiddle;\nuniform vec3 uReach;\nuniform float uStart;")
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(uStart, 1.0, length((vAt - uMiddle) / uReach));");
    };
    owned.push(m);
    o.material = m;
    o.renderOrder = -1;
  });
  const camera = gltf.cameras[0];
  scene.add(gltf.scene);
  const rest = { r: camera.getWorldPosition(camera.position.clone()) };
  scene.attach(camera);

  const tools = {
    nodes,
    /** A part's own copy of the material, so it can change colour by itself. */
    own(part, options) {
      const m = options ? new MeshBasicMaterial(options) : baked.clone();
      owned.push(m);
      (nodes[part].isMesh ? [nodes[part]] : nodes[part].children.filter((c) => c.isMesh)).forEach((c) => { c.material = m; });
      return m;
    },
    paint(w, h) {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const t = new CanvasTexture(c);
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
      owned.push(t);
      return { context: c.getContext("2d"), texture: t, w, h };
    },
    Color,
  };
  const act = ACTS[name](tools);
  let given = state;
  act.set?.(given, true);

  /* Turning: the exhibit follows the hand, then settles; it never spins by itself. */
  const turn = { yaw: 0, pitch: 0, vy: 0, vp: 0, down: false, moved: 0, x: 0, y: 0, lean: 0, leanTo: 0 };
  const size = new Vector2();
  let dirty = 2;
  const wake = () => { dirty = Math.max(dirty, 2); };
  const onDown = (e) => { Object.assign(turn, { down: true, moved: 0, x: e.clientX, y: e.clientY }); canvas.setPointerCapture?.(e.pointerId); wake(); };
  const onMove = (e) => {
    if (!turn.down) {
      if (e.pointerType === "mouse") { const b = canvas.getBoundingClientRect(); turn.leanTo = ((e.clientX - b.left) / b.width - 0.5) * 0.1; }
      return wake();
    }
    const dx = e.clientX - turn.x;
    const dy = e.clientY - turn.y;
    turn.moved += Math.abs(dx) + Math.abs(dy);
    turn.vy = dx * 0.4;
    turn.vp = dy * 0.25;
    turn.yaw += dx * 0.0065;
    // Something standing in a room can be looked round, not spun.
    if (rooted) turn.yaw = Math.max(-0.5, Math.min(0.5, turn.yaw));
    turn.pitch = Math.max(-0.2, Math.min(0.4, turn.pitch + dy * 0.004));
    turn.x = e.clientX;
    turn.y = e.clientY;
    return wake();
  };
  const ray = new Raycaster();
  const onUp = (e) => {
    if (turn.down && turn.moved < 6 && e.type === "pointerup") {
      const b = canvas.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), camera);
      const hit = ray.intersectObject(gltf.scene, true).find((h) => h.object.visible);
      let o = hit?.object;
      while (o && !(o.name in nodes && o.parent === gltf.scene) && !act.picks?.(o.name)) o = o.parent;
      onPick?.(o?.name ?? null);
    }
    turn.down = false;
    wake();
  };
  const onLeave = () => { turn.leanTo = 0; wake(); };
  const listeners = { pointerdown: onDown, pointermove: onMove, pointerup: onUp, pointercancel: onUp, pointerleave: onLeave };
  Object.entries(listeners).forEach(([k, f]) => canvas.addEventListener(k, f, { passive: true }));
  const lost = (e) => { e.preventDefault(); stop(); onLost?.(); };
  canvas.addEventListener("webglcontextlost", lost);

  const fov = camera.fov;
  const framed = 1.6;
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Framed for the shape of the still; on anything narrower the view widens so nothing is cut off.
    // In a wider one the sides stay put and the top and bottom are cropped, as object-fit: cover does to the still.
    camera.fov = camera.aspect >= framed && !cover ? fov : (2 * Math.atan((Math.tan((fov * Math.PI) / 360) * framed) / camera.aspect) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    renderer.getSize(size);
    dirty = 2;
  }
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);

  let frame = 0;
  let last = 0;
  let calls = 0;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const moving = act.step?.(dt) ?? false;
    if (!turn.down) {
      const ease = Math.exp(-4 * dt);
      turn.yaw += turn.vy * dt;
      if (rooted) turn.yaw = Math.max(-0.5, Math.min(0.5, turn.yaw)) * Math.exp(-0.5 * dt);
      turn.vy *= ease;
      turn.pitch += (0 - turn.pitch) * (1 - Math.exp(-1.6 * dt));
    }
    turn.lean += (turn.leanTo - turn.lean) * (1 - Math.exp(-5 * dt));
    const settling = turn.down || Math.abs(turn.vy) > 0.02 || Math.abs(turn.pitch) > 0.001 || (rooted && Math.abs(turn.yaw) > 0.002) || Math.abs(turn.leanTo - turn.lean) > 0.0005;
    if (!moving && !settling && dirty <= 0) return;
    dirty -= 1;
    gltf.scene.rotation.y = turn.yaw + turn.lean;
    camera.position.set(rest.r.x, rest.r.y + turn.pitch * 5, rest.r.z);
    gltf.scene.rotation.x = turn.pitch * 0.55;
    renderer.render(scene, camera);
    calls = renderer.info.render.calls;
  }
  function start() { if (!frame) { last = 0; dirty = 2; frame = requestAnimationFrame(tick); } }
  function stop() { cancelAnimationFrame(frame); frame = 0; }

  resize();
  try { await renderer.compileAsync(scene, camera); } catch { /* compiled with the first frame instead */ }
  act.step?.(0);
  renderer.render(scene, camera);
  onReady?.();

  return {
    run: (on) => (on ? start() : stop()),
    set: (next) => { given = next; act.set?.(given); wake(); },
    stats: () => ({ calls, triangles: renderer.info.render.triangles }),
    dispose: () => {
      stop();
      watcher.disconnect();
      Object.entries(listeners).forEach(([k, f]) => canvas.removeEventListener(k, f));
      canvas.removeEventListener("webglcontextlost", lost);
      gltf.scene.traverse((o) => o.geometry?.dispose());
      owned.forEach((x) => x.dispose());
      map.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

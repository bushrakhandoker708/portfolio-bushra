import { NoToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { WORLDS, makeWorld } from "../universe/lib/worlds.js";

/*
 * The park from the universe, alive behind the title. It is fetched after the page has settled
 * and fades in over a picture of itself, taken from this same view. It stops when out of sight.
 */
export async function park(canvas, { small, onReady }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); renderer.toneMapping = NoToneMapping; renderer.debug.checkShaderErrors = false;
  const scene = new Scene(); const camera = new PerspectiveCamera(30, 1, 0.1, 30);
  const world = await makeWorld(WORLDS.find((w) => w.id === "relevia"), small); scene.add(world.group); world.uniforms.uGain.value = 1.45; world.uniforms.uClip.value.set(0, 0, 0, 1.72); world.uniforms.uShade.value = 0.9;
  const aim = new Vector3(); let tall = false;
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas; tall = h > w; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)); renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = tall ? 36 : 29; if (tall) { camera.position.set(-0.06, 0.0, 3.5); aim.set(-0.1, -0.44, 0); } else { camera.position.set(-0.28, 0.02, 2.95); aim.set(-0.54, 0.055, 0); } camera.lookAt(aim); camera.updateProjectionMatrix();
  };
  fit(); await renderer.compileAsync(scene, camera);
  let t = 3; let last = 0; let id = 0; let here = true;
  const draw = (dt) => { t += dt; world.uniforms.uTime.value = t; world.step(t, 0, dt); renderer.render(scene, camera); };
  const frame = (now) => { id = requestAnimationFrame(frame); draw(Math.min(0.05, (now - last) / 1000 || 0)); last = now; };
  const run = () => { const on = here && !document.hidden; if (on && !id) { last = performance.now(); id = requestAnimationFrame(frame); } else if (!on && id) { cancelAnimationFrame(id); id = 0; } };
  new IntersectionObserver(([e]) => { here = e.isIntersecting; run(); }).observe(canvas); document.addEventListener("visibilitychange", run); new ResizeObserver(() => { fit(); draw(0); }).observe(canvas);
  draw(0); run(); onReady();
  const corner = new Vector3();
  world.api.paper.handOver = true; return { open: (on) => world.api.open(on), letter() { world.group.updateMatrixWorld(true); const l = world.nodes.letter; const g = l.geometry ?? l.children[0].geometry; g.computeBoundingBox(); const { min, max } = g.boundingBox; const x = []; const y = []; for (let k = 0; k < 8; k += 1) { corner.set(k & 1 ? min.x : max.x, k & 2 ? min.y : max.y, k & 4 ? min.z : max.z).applyMatrix4(l.matrixWorld).project(camera); x.push(corner.x * 50 + 50); y.push(50 - corner.y * 50); } return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].map((v) => Math.round(v * 10) / 10); } };
}

import { AdditiveBlending, BackSide, Color, CurvePath, DoubleSide, Group, LineCurve3, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, TubeGeometry, Vector2, Vector3 } from "three";
import { loadAtlas } from "../../components/stage/atlas";
import { specks } from "./worlds";
import { speedOf, trace } from "../../phycode/orbit";
import rocketArt from "../../phycode/art/rocket.webp";
import watching from "../../phycode/art/phi-explaining.webp";
import pleased from "../../phycode/art/phi-delighted.webp";
import wondering from "../../phycode/art/phi-thinking.webp";
import earthSmall from "../models/earth-sm.webp";
import earthLarge from "../models/earth.webp";

/*
 * PhyCode's first mission in a bubble: the Earth, launches at real speeds, and Phi. The paths
 * come from PhyCode's own simulation (src/phycode/orbit.js); one Earth radius is R here.
 */
const R = 0.46; const AT = new Vector3(-0.07, -0.3, 0); const GOLD = "#e2b93b"; const TEAL = "#4fc0b4";
const CUT = "uniform vec4 uClip; varying vec3 vAt; float glassy() { float o = length(vAt - uClip.xyz) / uClip.w; if (o > 1.0) discard; return o; }";
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const place = ([x, y]) => new Vector3(AT.x + x * R, AT.y + y * R, 0);

export async function launchpad(uniforms, small) {
  const object = new Group(); const [map, rocketMap, phiMap] = await Promise.all([loadAtlas(earthSmall, 8), loadAtlas(rocketArt, 8), loadAtlas(watching, 8)]);

  /* The Earth: ground and sea in the picture's colour, clouds in its fourth channel, and air at the edge. */
  const ground = new ShaderMaterial({
    uniforms: { ...uniforms, tMap: { value: map } },
    vertexShader: "varying vec2 vQ; varying vec3 vN, vAt; void main() { vQ = vec2(uv.x, 1.0 - uv.y); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${CUT} uniform sampler2D tMap; uniform float uGain; varying vec2 vQ; varying vec3 vN;
      void main() { glassy(); vec3 n = normalize(vN), v = normalize(cameraPosition - vAt), s = normalize(vec3(0.62, 0.6, 0.6)); vec4 t = texture2D(tMap, vQ); float sun = dot(n, s); float day = smoothstep(-0.12, 0.35, sun); float sea = smoothstep(0.02, 0.12, t.b - t.r);
        vec3 c = mix(t.rgb * 1.25, vec3(0.92), smoothstep(0.12, 0.95, t.a)) * (day * (0.25 + 1.05 * max(0.0, sun)) + 0.012); c += vec3(1.0, 0.85, 0.6) * sea * (1.0 - t.a) * pow(max(0.0, dot(reflect(-s, n), v)), 34.0) * 0.55;
        float rim = pow(1.0 - max(0.0, dot(n, v)), 2.6); c += vec3(0.16, 0.42, 1.0) * rim * (0.08 + 1.25 * day); c += vec3(0.5, 0.17, 0.05) * exp(-pow(sun / 0.09, 2.0)) * 0.1; gl_FragColor = vec4(c * uGain, 1.0); }`,
  });
  const tilt = new Group(); tilt.position.copy(AT); tilt.rotation.set(0.62, 0, -0.32); const globe = new Mesh(new SphereGeometry(R, small ? 64 : 112, small ? 40 : 72), ground); globe.rotation.y = 0.35; tilt.add(globe); object.add(tilt);
  const air = new Mesh(new SphereGeometry(R * 1.075, 64, 40), new ShaderMaterial({ uniforms, side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: "varying vec3 vN, vAt; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${CUT} uniform float uGain; varying vec3 vN; void main() { glassy(); vec3 n = normalize(vN); float a = max(0.0, -dot(n, normalize(cameraPosition - vAt))); float day = smoothstep(-0.35, 0.6, dot(n, normalize(vec3(0.62, 0.6, 0.6)))); gl_FragColor = vec4(vec3(0.12, 0.36, 1.0) * pow(a * 2.4, 2.2) * day * 1.1 * uGain, 1.0); }` }));
  air.position.copy(AT); object.add(air);

  /* A path is a thin thread that thins out before it reaches the glass. */
  const thread = (v, { far = 4, half = false } = {}) => {
    const f = trace(v, far); const away = f.points.map(([x, y]) => Math.hypot(x, y)); const ok = f.outcome === "escapes" || v >= 11.19; const end = half ? away.indexOf(Math.max(...away)) : f.points.length - 1; const every = Math.max(1, Math.floor(end / 220));
    const at = []; const times = []; for (let i = 0; i <= end; i += every) { at.push(place(f.points[i])); times.push(f.times[i]); } if (at.length < 3) { at.push(place(f.points[end]).addScalar(1e-4), place(f.points[end]).addScalar(2e-4)); times.push(times.at(-1), times.at(-1)); }
    const line = new CurvePath(); for (let i = 1; i < at.length; i += 1) line.add(new LineCurve3(at[i - 1], at[i]));
    const material = new ShaderMaterial({ uniforms: { ...uniforms, uC: { value: new Color(ok ? GOLD : TEAL) }, uShow: { value: 1 }, uLight: { value: 1 } }, transparent: true, depthWrite: false,
      vertexShader: "varying vec3 vAt; varying float vU; void main() { vU = uv.x; vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `${CUT} uniform vec3 uC; uniform float uShow, uLight, uGain; varying float vU; void main() { float o = glassy(); if (vU > uShow) discard; gl_FragColor = vec4(uC * 1.7 * uGain, uLight * (1.0 - smoothstep(0.62, 0.9, o))); }` });
    const mesh = new Mesh(new TubeGeometry(line, Math.min(420, at.length * 2), small ? 0.0056 : 0.0034, 6), material); mesh.renderOrder = 2; object.add(mesh);
    const total = line.getLength(); const run = line.getCurveLengths().map((l) => l / total);
    return { v, ok, at, times, run, mesh, drop() { object.remove(mesh); mesh.geometry.dispose(); material.dispose(); } };
  };
  const shown = [thread(8), thread(10.24, { half: true }), thread(11.2), thread(15.36)];

  /* Pictures that always face the reader. The rocket also points along its path. */
  const card = (t, w, h, order) => {
    const m = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ side: DoubleSide, transparent: true, depthWrite: false, uniforms: { ...uniforms, tMap: { value: t }, uBox: { value: new Vector2(w, h) }, uWay: { value: new Vector3(0, 1, 0) }, uLight: { value: 1 } },
      vertexShader: "uniform vec2 uBox; uniform vec3 uWay; varying vec2 vQ; varying vec3 vAt; void main() { vQ = vec2(uv.x, 1.0 - uv.y); float s = length(modelMatrix[0].xyz); vec2 up = normalize((modelViewMatrix * vec4(uWay, 0.0)).xy + vec2(0.0, 1e-5)); vec2 q = position.xy * uBox * s; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += up * q.y + vec2(up.y, -up.x) * q.x; vAt = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; gl_Position = projectionMatrix * c; }",
      fragmentShader: `${CUT} uniform sampler2D tMap; uniform float uGain, uLight; varying vec2 vQ; void main() { float o = glassy(); vec4 t = texture2D(tMap, vQ); if (t.a < 0.01) discard; gl_FragColor = vec4(t.rgb * uGain, t.a * uLight * (1.0 - smoothstep(0.82, 0.98, o))); }` }));
    m.renderOrder = order; m.frustumCulled = false; object.add(m); return m;
  };
  const rocket = card(rocketMap, 0.076, 0.342, 4); const phi = card(phiMap, 0.27, 0.398, 5); phi.position.set(-0.46, 0.36, 0.12); rocket.position.z = 0.01;
  const faces = { watching: [phiMap, 531 / 360] }; const face = (k) => { const f = faces[k] ?? faces.watching; phi.material.uniforms.tMap.value = f[0]; phi.material.uniforms.uBox.value.set(0.27, 0.27 * f[1]); };
  const way = new Vector3();
  /** Puts the rocket at a share of a path's length. */
  const ride = (p, u) => { let i = p.run.findIndex((r) => r >= u); if (i < 0) i = p.run.length - 1; const back = i ? p.run[i - 1] : 0; const k = Math.min(1, Math.max(0, (u - back) / Math.max(1e-6, p.run[i] - back))); rocket.position.lerpVectors(p.at[i], p.at[i + 1], k); way.subVectors(p.at[i + 1], p.at[i]).normalize(); if (way.lengthSq() > 0.5) rocket.material.uniforms.uWay.value.copy(way); };
  let flight = null; let own = null; let rest = 0.2; ride(shown[2], rest);

  const land = () => { const f = flight; flight = null; if (!f) return; f.path.mesh.material.uniforms.uShow.value = 1; ride(f.path, f.path.ok ? 0.42 : 1); rocket.visible = f.path.ok; face(f.path.ok ? "pleased" : "wondering"); f.done?.(f.path); };
  const api = {
    /** Launches at one of the 1,024 speeds. `now` shows the end at once, for people who ask for less motion. */
    launch(i, done, now = false) { own?.drop(); own = thread(speedOf(i)); flight = { path: own, t: 0, done }; for (const p of shown) p.mesh.material.uniforms.uLight.value = 0.22; rocket.visible = true; face("watching"); if (now) land(); else { own.mesh.material.uniforms.uShow.value = 0; ride(own, 0); } },
    /** The search is over. */
    cheer() { face("pleased"); },
    rest() { flight = null; own?.drop(); own = null; rocket.visible = true; face("watching"); for (const p of shown) p.mesh.material.uniforms.uLight.value = 1; ride(shown[2], rest); },
  };
  // Stars at their own depths, so that they slide behind the Earth as the bubble turns.
  object.add(specks(uniforms, { n: small ? 60 : 130, size: 0.0042, colour: [0.72, 0.78, 0.9], twinkle: 0.35, box: (r) => { const a = r() * 6.283; const d = 0.25 + 0.6 * Math.sqrt(r()); return [Math.cos(a) * d, Math.sin(a) * d, -0.12 - 0.42 * r()]; } }));
  object.scale.setScalar(1.1);
  return { object, api,
    step(t, h, dt) {
      globe.rotation.y += dt * 0.035;
      if (flight) {
        flight.t += dt / 2.4; if (flight.t >= 1) { land(); return; }
        const { times, run } = flight.path; const goal = times.at(-1) * flight.t ** 1.6; let i = times.findIndex((x) => x >= goal); if (i < 1) i = 1; const a = i > 1 ? run[i - 2] : 0; const u = a + (run[i - 1] - a) * ((goal - times[i - 1]) / Math.max(1e-6, times[i] - times[i - 1])); flight.path.mesh.material.uniforms.uShow.value = u; ride(flight.path, u);
      } else if (!own) { rest += (0.2 + 0.12 * smooth(0, 1, h) - rest) * (1 - Math.exp(-2.4 * dt)); ride(shown[2], rest); }
    },
    async upgrade() {
      if (faces.pleased) return; const [big, a, b] = await Promise.all([loadAtlas(earthLarge, 8), loadAtlas(pleased, 8), loadAtlas(wondering, 8)]); faces.pleased = [a, 553 / 360]; faces.wondering = [b, 450 / 360]; ground.uniforms.tMap.value = big; map.dispose();
    } };
}

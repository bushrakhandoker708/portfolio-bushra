import { GLOSS } from "./gloss";
import {
  AdditiveBlending, BufferAttribute, CatmullRomCurve3, DynamicDrawUsage, SphereGeometry, TubeGeometry, Vector3, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, NoColorSpace, PlaneGeometry, SRGBColorSpace, ShaderMaterial, Vector2, Vector4, Points, BufferGeometry,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { loadAtlas } from "../../components/stage/atlas";
import { bestModel } from "../../data/findings";
import { glyph } from "../../lib/digit";
import { ACTS as WORKING } from "../../components/stage/acts";
import { strands, stops } from "../../data/journey";
import { value as evaluate } from "../../lib/expression";
import { NOISE } from "./glsl";
import { launchpad } from "./launchpad";
import { openable } from "./letter";
import { table } from "./table";

const geometry = import.meta.glob("../models/{hall,*-real}.glb", { query: "?url", import: "default", eager: true });
const atlases = import.meta.glob(["../models/hall.webp", "../models/*-real.webp", "../models/*-real-{sm,n,g}.webp"], { import: "default", eager: true });
const find = (set, file) => Object.entries(set).find(([k]) => k.endsWith(`/${file}`))?.[1];

/*
 * Every bubble holds one thing that was really made. `at` and `fit` say which ball of a
 * Blender scene is inside the glass; the scientific worlds are computed here instead.
 * `truth` says plainly whether what moves is a result or an explanation.
 */
export const WORLDS = [
  { id: "phycode", read: "Read the PhyCode case study", how: "Choose a speed and launch. Phi is watching.", name: "PhyCode", line: "What if your code could change the universe?", truth: "The paths are calculated by PhyCode’s own simulation. The Earth’s pictures are by Solar System Scope (CC BY 4.0, changed), and the rocket is based on a NASA model.", to: "/projects/phycode", make: launchpad, glow: [0.16, 0.26, 0.42] },
  { id: "relevia", read: "Read the Relevia study", how: "Click the letter on the bench to open it. Drag to look around.", name: "Relevia", line: "How far can a small language model be trusted to reply?", truth: "The park is the drawing that opens the app, modelled in Blender.", to: "/research/relevia", model: "relevia", at: [0, 1.22, 0], fit: 2.3, turn: 0, gain: 1.5, glow: [0.3, 0.2, 0.1], deeper: { label: "How does the model write a reply?", how: "Watch one word being chosen, or move the slider yourself.", back: "Back to the park", name: "How it writes", line: "A language model writes one word at a time. This is how it picks each one.", truth: "The steps are how such a model works, and 28 is the number of layers in the one I tested. The sentence and the brightness are drawn for explanation, not recorded.", make: layers } },
  { id: "diffusion", read: "Read the diffusion study", how: "Choose a view, then move the slider and watch the pins.", name: "Diffusion", line: "Attention lowered the average error. Under heavy noise, the pen strokes got worse.", truth: "The digit in the bubble is drawn by this page. It is not an output of my models.", to: "/research/diffusion", make: digit, glow: [0.34, 0.3, 0.24] },
  { id: "boundary", read: "Read the wine study", how: "Choose a group of wines. Then point at any bead to see how it was judged.", name: "The boundary", line: "My best classifier judged 268 of 1,189 wines wrongly.", truth: "The counts are my results. The positions are illustrative.", to: "/projects/wine-quality", make: boundary, glow: [0.16, 0.22, 0.34] },
  { id: "hexalock", read: "Read about HEXALOCK", how: "Store a parcel: use the buttons, or click a door on the locker.", name: "HEXALOCK", line: "A six-door parcel locker, simulated by a team of six.", truth: "A browser recreation. Our own model is in Simulink and Stateflow.", to: "/projects/hexalock", model: "locker", at: [0, 2.05, 0.1], fit: 2.75, turn: -0.3, gain: 1.05, glow: [0.16, 0.24, 0.22] },
  { id: "studybuddy", read: "Read about StudyBuddy", how: "Type an equation or pick one. Drag the surface to walk around it.", name: "StudyBuddy", line: "Type an equation and walk around its surface.", truth: "Computed as you type, by a small calculator written for this site. StudyBuddy itself uses mathjs.", to: "/projects/studybuddy", model: "study", at: [0.05, 0.95, 0.1], fit: 2.15, turn: 0.2, glow: [0.34, 0.26, 0.14] },
  { id: "bushal", read: "Read about Bushal", how: "Press a way of selling and watch what happens to the last item.", name: "Bushal", line: "A shop whose last item can only be sold once.", truth: "The shopfront is a model made for this site.", to: "/projects/bushal", model: "shop", at: [0, 1.35, 0.5], fit: 2.55, turn: 0.18, glow: [0.42, 0.26, 0.1] },
  { id: "wayletter", read: "Read about WayLetter", how: "Click the envelope to take the letter out.", name: "WayLetter", line: "Discover a city. Plan an outing. Write to a friend about it.", truth: "The envelope is modelled in Blender. The painting, the passport cover and the stamp are the app’s own pictures.", to: "/projects/wayletter", model: "wayletter", at: [0, 0.6, 0], fit: 2.35, turn: 0, gain: 1.1, glow: [0.34, 0.24, 0.14] },
  { id: "atelier", read: "See all the art", how: "Finish the chess game, or dip the brush and paint.", name: "Paint and clay", line: "My paintings, and the chess set I shaped from raw clay. The game is yours to finish.", truth: "The paintings and the clay set are mine. These pieces are modelled in 3D after a photo of it. The position is from a famous game: Morphy, Paris, 1858.", to: "/archive", model: "atelier", at: [0, 0.95, 0], fit: 2.35, turn: 0.1, glow: [0.32, 0.32, 0.26] },
  { id: "journey", read: "Read the whole journey", how: "Step through the years with Earlier and Later.", name: "My journey", line: "Mathematics, making things and computing grew up side by side.", truth: "Each light is a dated event. The shape of the threads is a drawing.", to: "/journey", make: threads, glow: [0.34, 0.22, 0.16] },
  { id: "bookverse", name: "BookVerse", line: "A reading community with rules about who may post.", truth: "A model made for this site, not the app’s screens.", to: "/projects#smaller", model: "library", at: [0, 1.75, 0.2], fit: 2.7, turn: 0 },
];
export const spec = (id) => WORLDS.find((w) => w.id === id);

const shared = () => ({ uTime: { value: 0 }, uClip: { value: new Vector4(0, 0, 0, 1) }, uGain: { value: 1 }, uShade: { value: 0.86 }, uSize: { value: 1 } });
/* Wind: long gusts that cross the scene, and a quick tremble in each leaf. What stands higher moves further. */
const WIND = /* glsl */ `
  vec4 wAt = modelMatrix * vec4(transformed, 1.0); vec3 wQ = (wAt.xyz - uClip.xyz) / uSize; float wUp = smoothstep(-0.62, 0.5, wQ.y);
  float gust = 0.55 + 0.45 * sin(uTime * 0.41 + wQ.x * 1.7) * sin(uTime * 0.23 + wQ.z * 2.1); float bow = sin(uTime * 1.15 + wQ.x * 3.1 + wQ.z * 2.3) * 0.6 + sin(uTime * 2.7 + dot(wQ, vec3(19.0, 23.0, 17.0))) * 0.3;
  wAt.xyz += vec3(1.0, 0.18 * sin(uTime * 3.1 + wQ.x * 31.0), 0.45) * bow * gust * (0.0035 + 0.011 * wUp) * uSize; vec4 mvPosition = viewMatrix * wAt; gl_Position = projectionMatrix * mvPosition;`;

/* The park knows how far each blade, twig and leaf can go (the fourth channel of its colour). Gusts roll across it: what they reach bows, then swings back. */
const SWAY = /* glsl */ `
  vec4 wAt = modelMatrix * vec4(transformed, 1.0); vec3 wQ = (wAt.xyz - uClip.xyz) / uSize; float wFar = color.a;
  float wRoll = wQ.x * 2.6 + wQ.z * 1.5 + sin(wQ.z * 3.4 + uTime * 0.17) * 0.5; float wGust = smoothstep(-0.35, 1.0, sin(uTime * 0.62 - wRoll) * 0.6 + sin(uTime * 0.27 - wRoll * 0.53 + 1.7) * 0.6);
  float wSwing = sin(uTime * 1.5 - wRoll * 2.2) * 0.34 + sin(uTime * 2.63 - wRoll * 4.1 + wQ.y * 3.0) * 0.16; float wShiver = sin(uTime * 7.3 + dot(wQ, vec3(41.0, 37.0, 29.0))) * sin(uTime * 3.1 + dot(wQ, vec3(13.0, 9.0, 17.0)));
  float wBow = wFar * (0.12 + 0.95 * wGust + wSwing * (0.35 + 0.9 * wGust));
  wAt.xyz += (vec3(0.94, -0.34 * wBow, 0.34) * wBow + vec3(0.3, 0.7, 0.45) * wShiver * wFar * (0.05 + 0.13 * wGust)) * 0.2 * uSize * uPark; vColor.rgb *= 1.0 + 0.55 * wBow; // a bowed blade shows the sky its face
  vec4 mvPosition = viewMatrix * wAt; gl_Position = projectionMatrix * mvPosition;`;

/** Cuts a material to the ball of the bubble and lets it sink into shade towards the glass. */
function within(material, uniforms, gloss, wind) {
  material.customProgramCacheKey = () => `${Boolean(gloss)} ${wind ? wind.sway ?? "all" : "still"}`;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, gloss);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying mat3 uTurn;").replace("#include <common>", wind ? "#include <common>\nuniform float uTime, uSize, uPark; uniform vec4 uClip;" : "#include <common>").replace("#include <project_vertex>", wind ? (wind.sway ? SWAY : WIND) : "#include <project_vertex>").replace("#include <fog_vertex>", "#include <fog_vertex>\nuTurn = mat3(normalize(modelMatrix[0].xyz), normalize(modelMatrix[1].xyz), normalize(modelMatrix[2].xyz)); vAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; varying mat3 uTurn; uniform vec4 uClip; uniform float uGain, uShade;${gloss ? " uniform sampler2D tNor, tGlo; uniform float uGlossy;" : ""}`)
      .replace("#include <opaque_fragment>", `float out_ = length(vAt - uClip.xyz) / uClip.w; if (out_ > 1.0) discard; ${gloss ? GLOSS : ""} outgoingLight *= uGain * (1.0 - uShade * smoothstep(0.5, 1.0, out_));\n#include <opaque_fragment>`);
  };
  return material;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PARK = 2.3; // metres of the park in one radius of its bubble
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/* What happens in a Blender scene when somebody looks closer (h runs from 0 to 1). */
const ACTS = {
  atelier: (n) => table(n, { within, ROOM }),
  locker(n) {
    // Inside, the doors follow the same state machine as the project page; outside, two of them open for whoever looks.
    let job = null; const calmScreen = () => n.screen.material; let idle;
    const own = (part, o) => { const m = within(new MeshBasicMaterial(o), n[part].userData.uniforms); (n[part].isMesh ? [n[part]] : n[part].children.filter((c) => c.isMesh)).forEach((c) => { c.material = m; }); return m; };
    const paint = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const texture = new CanvasTexture(c); texture.colorSpace = SRGBColorSpace; texture.flipY = false; return { context: c.getContext("2d"), texture, w, h }; };
    for (let k = 1; k <= 6; k += 1) own(`led${k}`, { color: "#58e0c0" });
    const api = { set(state, first) { idle ??= calmScreen(); job ??= WORKING.locker({ nodes: n, own, paint, Color }); job.on = true; job.set(state, first); }, rest() { if (!job) return; job.on = false; n.screen.material = idle; for (let k = 1; k <= 6; k += 1) { n[`parcel${k}`].visible = k === 2 || k === 5; n[`parcel${k}`].position.copy(n[`parcel${k}`].userData.home); n[`door${k}`].rotation.y = 0; } } };
    const c = document.createElement('canvas'); c.width = 1024; c.height = 528; const x = c.getContext('2d'); const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.flipY = false; map.anisotropy = 8; let said = '';
    const say = (a, b) => { if (said === a) return; said = a; x.fillStyle = '#04110f'; x.fillRect(0, 0, 1024, 528); x.fillStyle = '#9fe6d2'; x.font = "500 92px 'Manrope Variable', 'Geist Variable', sans-serif"; x.fillText(a, 70, 240); x.globalAlpha = 0.6; x.font = "400 54px 'Manrope Variable', 'Geist Variable', sans-serif"; x.fillText(b, 70, 340); x.globalAlpha = 1; map.needsUpdate = true; };
    say('Enter your code', 'Six doors ready'); n.screen.material = n.screen.material.clone(); within(n.screen.material, n.screen.userData.uniforms); n.screen.material.map = map;
    for (const k of [1, 3, 4, 6]) if (n[`parcel${k}`]) n[`parcel${k}`].visible = false;
    return { api, step(t, h, dt) {
      if (job?.on) { job.step(dt); return; }
      if (h > 0.6) say('Doors 2 and 5', 'Please take your parcels'); else if (h < 0.3) say('Enter your code', 'Six doors ready');
      for (const [k, from] of [[2, 0.05], [5, 0.35]]) {
        const open = smooth(from, from + 0.6, h);
        if (n[`bolt${k}`]) n[`bolt${k}`].position.x = n[`bolt${k}`].userData.home.x - 0.09 * smooth(from - 0.05, from + 0.1, h);
        if (n[`door${k}`]) n[`door${k}`].rotation.y = -1.9 * open;
        if (n[`parcel${k}`]) n[`parcel${k}`].position.z = n[`parcel${k}`].userData.home.z + 0.45 * smooth(from + 0.35, 1, h);
      }
    } };
  },
  relevia(n) {
    let open = 0; let to = 0; const l = n.letter; const { home } = l.userData; l.userData.size = l.scale.x; l.userData.turn = l.rotation.clone(); const paper = openable(l, l.userData.uniforms, within);
    return { api: { open(v) { to = v ? 1 : 0; }, get isOpen() { return to === 1; }, paper }, step(t, h, dt) {
      // About two seconds each way, at an even pace: the folds do their own easing.
      open = to > open ? Math.min(1, open + dt / 2.1) : Math.max(0, open - dt / 1.3); const k = smooth(0, 0.35, open); const read = smooth(0.6, 1, open);
      l.position.set(home.x - 0.28 * k, home.y + (0.05 + Math.sin(t * 0.9) * 0.03) * Math.max(h, 0.15) * (1 - k) + 0.46 * k + Math.sin(t * 0.7) * 0.02 * k, home.z + 0.85 * k); l.scale.setScalar(l.userData.size * (1 + 0.3 * k + 0.12 * read));
      l.rotation.set(l.userData.turn.x, l.userData.turn.y + Math.sin(t * 0.5) * 0.05 * k, l.userData.turn.z + Math.sin(t * 1.1) * 0.03 * h * (1 - k)); paper.pose(open, t);
    } };
  },
  letter(n) { for (const k of ["letter", "top", "bottom"]) if (n[k]) n[k].visible = false; return (t, h) => { if (n.flap) n.flap.rotation.x = -2.2 * smooth(0.1, 1, h); if (n.pin) n.pin.position.y = n.pin.userData.home.y + Math.abs(Math.sin(t * 2.2)) * 0.16 * h; }; },
  wayletter(n) {
    let open = 0; let to = 0; const turned = n.flap.rotation.x;
    return { api: { open(v) { to = v ? 1 : 0; } }, step(t, h, dt) {
      open = to > open ? Math.min(1, open + dt / 1.5) : Math.max(0, open - dt / 1.1); const k = smooth(0, 0.6, open); const near = smooth(0.35, 1, open); const { home } = n.letter.userData;
      n.flap.rotation.x = turned + 0.22 * Math.max(h, k); n.letter.position.set(home.x, home.y + 0.14 * h * (1 - k) + 0.62 * k - 0.5 * near, home.z + 0.95 * near); n.letter.scale.setScalar(1 + 0.16 * near); n.letter.rotation.z = Math.sin(t * 0.6) * 0.018 * Math.max(h, k);
      n.passport.position.x = n.passport.userData.home.x - 0.06 * h; n.stamp.position.y = n.stamp.userData.home.y + Math.sin(t * 0.9) * 0.025 + 0.05 * h; n.stamp.rotation.z = Math.sin(t * 0.7) * 0.03;
    } };
  },
  library: (n) => (t, h) => { n.pick.position.z = n.pick.userData.home.z + 0.42 * smooth(0.1, 1, h); n.pick.rotation.x = 0.22 * h; },
  shop(n) {
    let gone = 0; let to = 0;
    return { api: { sold(v) { to = v ? 1 : 0; } }, step(t, h, dt) { const i = n.item; i.userData.size ??= i.scale.x; gone += (to - gone) * (1 - Math.exp(-3.6 * dt)); i.position.y = i.userData.home.y + h * 0.2 + Math.sin(t * 1.6) * 0.03 * h + gone * 0.8; i.rotation.y = h * (0.3 + Math.sin(t * 0.5) * 0.25) + gone * 1.4; i.scale.setScalar(i.userData.size * Math.max(0.0001, 1 - smooth(0.35, 0.95, gone))); i.visible = gone < 0.95; } };
  },
};

export async function loadScene(model, uniforms, small) {
  const name = model === "hall" ? model : `${model}-real`;
  const atlas = (small && find(atlases, `${name}-sm.webp`)) || find(atlases, `${name}.webp`);
  const extra = !small && Boolean(find(atlases, `${name}-n.webp`));
  const [gltf, map, nor, glo] = await Promise.all([loader.loadAsync(find(geometry, `${name}.glb`)), loadAtlas(atlas, 8), ...(extra ? ["n", "g"].map((k) => loadAtlas(find(atlases, `${name}-${k}.webp`), 4)) : [])]);
  if (extra) for (const t of [nor, glo]) t.colorSpace = NoColorSpace;
  const gloss = extra ? { tNor: { value: nor }, tGlo: { value: glo }, uGlossy: { value: 1 } } : null;
  const dress = (m, n, g) => within(new MeshBasicMaterial({ map: m, side: DoubleSide }), uniforms, n && { tNor: { value: n }, tGlo: { value: g }, uGlossy: { value: 1 } });
  const material = uniforms ? within(new MeshBasicMaterial({ map, side: DoubleSide }), uniforms, gloss) : new MeshBasicMaterial({ map });
  const nodes = {}; let leaves;
  gltf.scene.traverse((o) => { if (o.isMesh) o.material = o.geometry.attributes.color ? (leaves ??= within(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }), { ...uniforms, uPark: { value: 1 / PARK } }, null, { sway: model === "relevia" })) : material; if (o.name) { nodes[o.name] = o; o.userData.home = o.position.clone(); o.userData.uniforms = uniforms; } });
  /* Far away a world makes do with the small picture. Up close it gets the full one, and its reflections. */
  let full = !small; const upgrade = async () => {
    if (full) return; full = true;
    const set = await Promise.all(["", "-n", "-g"].map((k) => find(atlases, `${name}${k}.webp`)).map((f, i) => f && loadAtlas(f, i ? 4 : 8))); if (set[1]) for (const x of set.slice(1)) x.colorSpace = NoColorSpace;
    const better = dress(...set); gltf.scene.traverse((o) => { if (o.material === material) o.material = better; }); material.dispose(); map.dispose();
  };
  return { scene: gltf.scene, nodes, map, upgrade };
}

/* What stands behind the park: low sun in the mist, and two rows of far trees. It thins out before the glass, and is gone once somebody is inside. */
function beyond(uniforms) {
  const m = new Mesh(new PlaneGeometry(2.1, 2.1), new ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: "varying vec3 vL, vAt; void main() { vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `varying vec3 vL, vAt; uniform vec4 uClip; uniform float uSize, uGain, uTime; ${NOISE}
      float row(float x, float s, float seed) { return 0.55 * fbm(vec3(x * s, seed, 1.7)) + 0.10 * vnoise(vec3(x * s * 7.0, seed, 4.1)); }
      void main() { float o = length(vAt - uClip.xyz) / uClip.w; float open = uClip.w / (uSize * 0.975); if (o > 1.0 || open > 1.9) discard; float x = vL.x, y = vL.y + 0.30;
        vec2 s = vec2(x - 0.30, (y - 0.20) * 1.15); float sun = exp(-dot(s, s) * 5.2); float drift = fbm(vec3(x * 2.0 - uTime * 0.012, y * 4.5, 2.0));
        vec3 c = mix(vec3(0.020, 0.021, 0.013), vec3(0.190, 0.118, 0.046), sun) * (0.62 + 0.62 * drift); float a = (0.30 + 0.62 * sun) * exp(-max(0.0, y) * 1.5);
        float far = smoothstep(0.02, -0.02, y - row(x, 2.6, 3.0) * 0.52 + 0.02); c = mix(c, mix(vec3(0.020, 0.021, 0.012), vec3(0.088, 0.060, 0.026), sun), far * 0.75); a = max(a, far * 0.72);
        float near = smoothstep(0.015, -0.015, y - row(x + 4.0, 3.6, 9.0) * 0.36 + 0.06); c = mix(c, mix(vec3(0.009, 0.011, 0.006), vec3(0.034, 0.028, 0.013), sun), near * 0.8); a = max(a, near * 0.8);
        a *= smoothstep(0.90, 0.52, length(vL.xy * vec2(1.0, 0.94))) * smoothstep(-0.16, 0.02, y) * (1.0 - smoothstep(1.1, 1.8, open)); gl_FragColor = vec4(c * uGain, a); }` }));
  m.position.z = -0.52; m.renderOrder = -1; return m;
}

/* Specks in the air of a world, each at its own depth: pollen in the low sun of the garden, stars behind the Earth. */
export function specks(uniforms, { n, size, colour, box, rise = 0, twinkle = 0.5 }) {
  const r = rand(77 + n); const at = new Float32Array(n * 3); const how = new Float32Array(n * 2);
  for (let i = 0; i < n; i += 1) { at.set(box(r), i * 3); how.set([r(), r()], i * 2); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(at, 3)); g.setAttribute("how", new BufferAttribute(how, 2));
  const m = new Points(g, new ShaderMaterial({ uniforms: { ...uniforms, uSpeck: { value: size }, uC: { value: new Color(...colour) }, uRise: { value: rise }, uTwinkle: { value: twinkle } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: "attribute vec2 how; uniform float uTime, uSize, uSpeck, uRise, uTwinkle; varying vec3 vAt; varying float vL; void main() { vec3 p = position; float t = uTime * (0.35 + how.y); p += uRise * vec3(sin(t * 0.7 + how.x * 40.0), sin(t * 0.43 + how.y * 60.0), cos(t * 0.5 + how.x * 25.0)); vec4 w = modelMatrix * vec4(p, 1.0); vAt = w.xyz; vL = (0.35 + 0.65 * how.x) * (1.0 - uTwinkle * (0.5 + 0.5 * sin(t * 1.9 + how.x * 90.0))); gl_Position = projectionMatrix * viewMatrix * w; gl_PointSize = clamp(uSpeck * (0.5 + how.y) * uSize * projectionMatrix[1][1] * 900.0 / gl_Position.w, 1.0, 14.0); }",
    fragmentShader: "uniform vec4 uClip; uniform vec3 uC; uniform float uGain; varying vec3 vAt; varying float vL; void main() { float o = length(vAt - uClip.xyz) / uClip.w; if (o > 1.0) discard; float d = length(gl_PointCoord - 0.5); float a = exp(-d * d * 22.0) * vL * (1.0 - smoothstep(0.7, 0.96, o)); gl_FragColor = vec4(uC * uGain * a, a); }" }));
  m.renderOrder = 3; m.frustumCulled = false; return m;
}
const pollen = (uniforms) => specks(uniforms, { n: 46, size: 0.0085, colour: [0.62, 0.42, 0.18], rise: 0.05, box: (r) => [-0.55 + 1.15 * r(), -0.34 + 0.72 * r(), -0.3 + 0.75 * r()] });

/** A world scaled so that its glass has radius 1. */
export async function makeWorld(w, small) {
  const uniforms = shared();
  const group = new Group();
  if (w.make) { const made = await w.make(uniforms, small); group.add(made.object); return { group, uniforms, step: made.step, api: made.api, upgrade: made.upgrade }; }
  const { scene, nodes, upgrade } = await loadScene(w.model, uniforms, small);
  const k = 1 / w.fit;
  const turn = new Group();
  scene.scale.setScalar(k); scene.position.set(-w.at[0] * k, -w.at[1] * k, -w.at[2] * k);
  turn.rotation.y = w.turn; turn.add(scene); group.add(turn); if (w.id === "relevia") group.add(beyond(uniforms), pollen(uniforms));
  let extra; let api;
  if (w.model === "study") { nodes.surface.visible = false; const live = surface(uniforms); live.object.position.set(0.02, 1.36, 0); scene.add(live.object); extra = live.step; api = live.api; }
  const act = extra ?? ACTS[w.model]?.(nodes);
  if (typeof act === "object") return { group, uniforms, nodes, upgrade, gain: w.gain, ...act };
  return { group, uniforms, nodes, upgrade, gain: w.gain, step: act, api };
}

const rand = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
/* A photographer's lights, in view space: a window with a cross bar, a cool strip, a dim room. Everything computed here is lit by them. */
const ROOM = /* glsl */ `
  vec3 room(vec3 r, float blur) { vec3 k = normalize(vec3(-0.52, 0.6, 0.6)); float a = dot(r, k); vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), k)), w = cross(k, u); vec2 q = vec2(dot(r, u), dot(r, w)) / max(a, 0.05); vec2 e = smoothstep(vec2(0.42, 0.5) + blur, vec2(0.36, 0.44) - blur, abs(q)); float pane = e.x * e.y * step(0.0, a) * (1.0 - 0.7 * (1.0 - smoothstep(0.015, 0.04 + blur, abs(q.x))) * (1.0 - min(1.0, blur * 4.0)));
    vec2 z = vec2(dot(r, normalize(vec3(0.9, 0.15, 0.2))), r.y); float strip = smoothstep(0.9 - blur * 0.4, 0.97, z.x);
    return vec3(1.0, 0.9, 0.76) * pane * 3.4 / (1.0 + blur * 4.0) + vec3(0.5, 0.68, 1.0) * strip * 1.5 + mix(vec3(0.02, 0.018, 0.02), vec3(0.1, 0.13, 0.2), smoothstep(-0.5, 0.8, r.y)); }
  float key(vec3 n) { return max(0.0, dot(n, normalize(vec3(-0.5, 0.62, 0.6)))); }`;
const still = (mesh, count) => { const I = new Matrix4(); for (let i = 0; i < count; i += 1) mesh.setMatrixAt(i, I); mesh.frustumCulled = false; return mesh; };

/*
 * The 28 × 28 pixels of a handwritten five on a steel pin screen: every pin stands as far
 * out as its pixel is bright. Noise is added the way a diffusion model adds it, to each
 * pixel where it stands: less and less of the digit, more and more of the noise.
 */
function digit(uniforms, small) {
  const value = glyph(); const r = rand(77);
  const pin = new CylinderGeometry(1, 1, 1, small ? 10 : 18, 1); pin.rotateX(Math.PI / 2); pin.translate(0, 0, 0.5);
  const at = new Float32Array(784 * 4);
  for (let i = 0; i < 784; i += 1) at.set([((i % 28) - 13.5) * 0.046, (13.5 - Math.floor(i / 28)) * 0.046, Math.min(1, Math.max(0, value[i])), r()], i * 4);
  pin.setAttribute("aAt", new InstancedBufferAttribute(at, 4));
  const set = new InstancedBufferAttribute(new Float32Array(784 * 2), 2); set.setUsage(DynamicDrawUsage); pin.setAttribute("aSet", set);
  const own = { ...uniforms, uTime: { value: 0 }, uMix: { value: 0 }, uManual: { value: 0 }, uTint: { value: 0 } }; let manual = 0; let tinted = 0; let goal = null;
  const steel = new ShaderMaterial({
    uniforms: own,
    vertexShader: /* glsl */ `attribute vec4 aAt; attribute vec2 aSet; uniform float uTime, uMix, uManual; varying vec3 vN, vV; varying float vL, vOut, vTip, vT; ${NOISE}
      float gauss(float k) { float a = h31(vec3(aAt.w * 91.7, k, 3.0)), b = h31(vec3(aAt.w * 57.3, k, 8.0)); return sqrt(-2.0 * log(max(a, 1e-3))) * cos(6.2832 * b); }
      void main() { float k = uTime * 1.6, f = smoothstep(0.0, 1.0, fract(k)); float n = mix(gauss(floor(k)), gauss(floor(k) + 1.0), f); float keep = sqrt(1.0 - uMix);
        float v = keep * aAt.z + sqrt(uMix) * (n * 0.28 + 0.36); v = mix(v, aSet.x, uManual); vT = aSet.y; vL = clamp(v, 0.0, 1.0); float len = 0.1 + 0.5 * vL; vTip = step(0.99, normal.z); vOut = position.z;
        vec3 p = vec3(aAt.xy + position.xy * 0.0192, -0.3 + position.z * len); vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(p, 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */ `varying vec3 vN, vV; varying float vL, vOut, vTip, vT; uniform float uGain, uTint; ${ROOM}
      void main() { vec3 n = normalize(vN); vec3 r = reflect(-vV, n); float deep = smoothstep(0.0, 0.9, vOut * (0.1 + 0.5 * vL) * 1.9); vec3 steel = vec3(0.62, 0.61, 0.6) * room(r, 0.16) + vec3(0.1, 0.11, 0.12) * key(n);
        vec3 tip = mix(vec3(0.028, 0.032, 0.042), vec3(0.95, 0.84, 0.66), vL * vL) * (0.3 + 0.75 * key(n)) + steel * 0.35; tip = mix(tip, (vT > 0.0 ? vec3(0.62, 0.09, 0.05) : vec3(0.05, 0.15, 0.34)) * abs(vT) * (0.25 + 0.85 * key(n)) + steel * 0.35, uTint); gl_FragColor = vec4(mix(steel * (0.1 + 0.9 * deep), tip, vTip) * uGain, 1.0); }`,
  });
  const pins = still(new InstancedMesh(pin, steel, 784), 784);
  // The plate the pins slide through, and its frame.
  const metal = (colour, blur) => new ShaderMaterial({ uniforms: { ...uniforms, uC: { value: new Color(colour) } }, vertexShader: "varying vec3 vN, vV; void main() { vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }", fragmentShader: `varying vec3 vN, vV; uniform vec3 uC; uniform float uGain; ${ROOM} void main() { vec3 n = normalize(vN); float f = pow(1.0 - max(0.0, dot(n, vV)), 4.0); gl_FragColor = vec4((uC * (0.12 + 0.8 * key(n)) + room(reflect(-vV, n), ${blur.toFixed(2)}) * (uC * 0.7 + 0.04 + f * 0.4)) * uGain, 1.0); }` });
  const object = new Group(); const plate = new Mesh(new BoxGeometry(1.36, 1.36, 0.035), metal("#0e1014", 0.3)); plate.position.z = -0.24; object.add(pins, plate);
  // Walnut, with its grain running along each rail.
  const brass = new ShaderMaterial({ uniforms, vertexShader: "varying vec3 vN, vV, vO; void main() { vO = position; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }", fragmentShader: `varying vec3 vN, vV, vO; uniform float uGain; ${NOISE} ${ROOM} void main() { vec3 n = normalize(vN); float g = fbm(vec3(vO.x * 5.0, vO.y * 5.0, vO.z * 60.0) + fbm(vO * 14.0) * 1.5); float pore = smoothstep(0.55, 0.75, vnoise(vec3(vO.x * 30.0, vO.y * 30.0, vO.z * 260.0))); vec3 c = mix(vec3(0.022, 0.011, 0.006), vec3(0.11, 0.055, 0.026), g) * (1.0 - 0.45 * pore); float f = 0.04 + 0.5 * pow(1.0 - max(0.0, dot(n, vV)), 5.0); gl_FragColor = vec4((c * (0.2 + 1.5 * key(n)) + room(reflect(-vV, n), 0.28) * f * (1.0 - 0.5 * pore)) * uGain, 1.0); }` });
  for (const [x, y, w, h] of [[0, 0.7, 1.46, 0.05], [0, -0.7, 1.46, 0.05], [0.7, 0, 0.05, 1.36], [-0.7, 0, 0.05, 1.36]]) { const b = new Mesh(new BoxGeometry(w, h, 0.1), brass); b.position.set(x, y, -0.22); object.add(b); }
  object.scale.setScalar(0.9);
  const api = {
    /** 784 brightnesses to hold, or nothing to go back to dreaming. `marks` colours pins: above 0 for worse, below for better. */
    show(values, marks) { manual = values ? 1 : 0; tinted = marks ? 1 : 0; if (values) goal = { values, marks }; },
  };
  return { object, api, step(t, h, dt) { const k = 1 - Math.exp(-9 * dt); own.uManual.value += (manual - own.uManual.value) * k * 0.6; own.uTint.value += (tinted - own.uTint.value) * k * 0.6; if (goal && manual) { const s = set.array; for (let i = 0; i < 784; i += 1) { s[i * 2] += (goal.values[i] - s[i * 2]) * k; s[i * 2 + 1] += ((goal.marks?.[i] ?? 0) - s[i * 2 + 1]) * k; } set.needsUpdate = true; } own.uTime.value = t; own.uMix.value = smooth(0.5, 1, 0.5 - 0.5 * Math.cos(t * 0.33)) * (1 - h * 0.97); object.rotation.y = -0.42 + Math.sin(t * 0.25) * 0.22; object.rotation.x = 0.1; } };
}

/*
 * A decision surface between two classes: 921 points the best model of the wine study
 * judged correctly and 268 it did not, which sit on the wrong side. The pointer bends
 * the surface; the mistakes light up when looked at.
 */
function boundary(uniforms, small) {
  const FIELD = /* glsl */ `uniform float uTime; uniform vec2 uBendy; uniform float uTight; float field(vec2 p) { return (0.2 * sin(p.x * 2.6 + uTime * 0.22 + uBendy.x * 1.4) * cos(p.y * 2.3 - uTime * 0.17 + uBendy.y) + 0.13 * sin(p.x * 5.1 * uTight - p.y * 3.4 + uTime * 0.3) * uTight); }`;
  const own = { ...uniforms, uTime: { value: 0 }, uBendy: { value: new Vector2() }, uTight: { value: 0.35 }, uLook: { value: 0 }, uPoor: { value: 0 }, uGood: { value: 0 }, uBase: { value: 0 }, uPick: { value: -1 } };
  const r = rand(4021); const N = bestModel.tested;
  const beads = new IcosahedronGeometry(1, small ? 1 : 2);
  const at = new Float32Array(N * 4); const more = new Float32Array(N);
  for (let i = 0; i < N; i += 1) {
    const wrong = i < bestModel.wrong; // 170 poor then 98 good judged wrongly, 235 poor then 686 good judged rightly
    const q = 0.86 * Math.sqrt(r()); const a = r() * 6.283; const x = q * Math.cos(a); const z = q * Math.sin(a);
    const side = (wrong ? i < 170 : i < 268 + 235) ? -1 : 1; // judged by its true class: poor below, good above
    const room = Math.sqrt(Math.max(0, 0.84 - q * q)) - 0.12;
    const off = wrong ? -side * (0.03 + 0.17 * r()) : side * (0.05 + Math.max(0.05, room * 0.82) * r() ** 1.3);
    at.set([x, off, z, side], i * 4); more[i] = wrong ? 1 : 0;
  }
  beads.setAttribute("aAt", new InstancedBufferAttribute(at, 4)); beads.setAttribute("aWrong", new InstancedBufferAttribute(more, 1));
  const points = new ShaderMaterial({
    uniforms: own,
    vertexShader: /* glsl */ `attribute vec4 aAt; attribute float aWrong; uniform float uLook, uPoor, uGood, uBase, uPick; varying vec3 vN, vV; varying float vW, vS, vDim, vOn; ${FIELD} void main() { float poor = step(aAt.w, 0.0); vDim = max(uPoor * (1.0 - poor), uGood * poor); vOn = float(gl_InstanceID == int(uPick)); vec3 p = vec3(aAt.x, field(aAt.xz) + aAt.y, aAt.z); vN = normalize(normalMatrix * normal); vW = mix(aWrong, poor, uBase); vS = aAt.w; vec4 m = modelViewMatrix * vec4(p + position * (0.0105 - 0.0028 * uLook + 0.0034 * vW * uLook) * (1.0 - 0.45 * vDim) * (1.0 + 1.6 * vOn), 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */ `varying vec3 vN, vV; varying float vW, vS, vDim, vOn; uniform float uGain, uLook; ${ROOM} void main() { vec3 n = normalize(vN); float c = max(0.0, dot(n, vV)), f = 0.05 + 0.95 * pow(1.0 - c, 5.0);
      // Pale glass for good wine, smoke for poor, deep red for the ones the model got wrong. Light entering at the window gathers on the far side.
      vec3 g = mix(vec3(0.16, 0.23, 0.36), vec3(0.66, 0.5, 0.26), step(0.0, vS)); g = mix(g, vec3(0.5, 0.012, 0.02), vW * (0.45 + 0.55 * uLook)); g *= mix(1.0, 0.4, uLook * (1.0 - vW) * 0.5) * (1.0 - 0.88 * vDim); g = mix(g, vec3(1.0, 0.85, 0.6), vOn); float gather = pow(max(0.0, dot(refract(-vV, n, 0.67), normalize(vec3(0.5, -0.62, -0.6)))), 3.0);
      gl_FragColor = vec4((g * (0.05 + 0.14 * key(n) + 2.2 * gather + 0.5 * pow(1.0 - c, 2.0)) + room(reflect(-vV, n), 0.03) * (f + 0.02) * 1.5) * uGain, 1.0); }`,
  });
  const sheet = new PlaneGeometry(2, 2, 90, 90); sheet.rotateX(-Math.PI / 2);
  const skin = new ShaderMaterial({
    uniforms: own, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: /* glsl */ `varying vec3 vN, vV; varying vec2 vP; varying float vH; uniform float uBase; ${FIELD} void main() { vec2 q = position.xz; float h = field(q) * (1.0 - uBase) - 0.66 * uBase; float e = 0.02; vec3 n = normalize(vec3(field(q - vec2(e, 0.0)) - field(q + vec2(e, 0.0)), 2.0 * e, field(q - vec2(0.0, e)) - field(q + vec2(0.0, e)))); vec4 m = modelViewMatrix * vec4(q.x, h, q.y, 1.0); vN = normalize(normalMatrix * n); vV = normalize(-m.xyz); vP = q; vH = h; gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */ `varying vec3 vN, vV; varying vec2 vP; varying float vH; uniform float uGain; void main() { float q = length(vec3(vP, vH)); if (q > 0.95) discard; vec3 n = normalize(vN); float f = pow(1.0 - abs(dot(n, vV)), 2.0); float l = vH * 22.0; float w = fwidth(l); float line = 1.0 - smoothstep(0.0, 1.5 * w, abs(fract(l - 0.5) - 0.5)); vec3 c = vec3(0.16, 0.24, 0.36) * (0.14 + f) + vec3(0.62, 0.72, 0.85) * line * 0.26; gl_FragColor = vec4(c * uGain * (1.0 - smoothstep(0.7, 0.95, q)), 1.0); }`,
  });
  const object = new Group(); const dots = still(new InstancedMesh(beads, points, N), N); object.add(dots, new Mesh(sheet, skin));
  object.rotation.x = 0.34;
  const want = { poor: 0, good: 0, base: 0 }; const q = new Vector3(); let hold = false; let spin = 0;
  const field = (x, z) => { const T = own.uTime.value; const B = own.uBendy.value; const k = own.uTight.value; return 0.2 * Math.sin(x * 2.6 + T * 0.22 + B.x * 1.4) * Math.cos(z * 2.3 - T * 0.17 + B.y) + 0.13 * Math.sin(x * 5.1 * k - z * 3.4 + T * 0.3) * k; };
  const api = {
    mode(m) { want.poor = m === "poor" ? 1 : 0; want.good = m === "good" ? 1 : 0; want.base = m === "base" ? 1 : 0; },
    hold(v) { hold = v; if (!v) own.uPick.value = -1; },
    /** The wine nearest to a place on the screen. `see` turns a point of the scene into pixels. */
    nearest(x, y, see) {
      let best = -1; let d = 22 * 22; object.updateWorldMatrix(true, false);
      for (let i = 0; i < N; i += 1) { if ((want.poor && at[i * 4 + 3] > 0) || (want.good && at[i * 4 + 3] < 0)) continue; q.set(at[i * 4], field(at[i * 4], at[i * 4 + 2]) + at[i * 4 + 1], at[i * 4 + 2]).applyMatrix4(object.matrixWorld); const s = see(q); const e = (s.x - x) ** 2 + (s.y - y) ** 2; if (e < d) { d = e; best = i; } }
      return api.pick(best);
    },
    pick(i) { own.uPick.value = i; return i < 0 ? null : { i, good: at[i * 4 + 3] > 0, wrong: want.base ? at[i * 4 + 3] < 0 : more[i] === 1 }; },
    count: N,
  };
  return { object, api, step(t, h, dt, p) { const k = 1 - Math.exp(-4 * dt); own.uPoor.value += (want.poor - own.uPoor.value) * k; own.uGood.value += (want.good - own.uGood.value) * k; own.uBase.value += (want.base - own.uBase.value) * k; if (hold) { if (own.uPick.value < 0) own.uTime.value += dt * 0.5; own.uLook.value = h; own.uTight.value += (1.2 - own.uTight.value) * k; return; } spin += dt; own.uTime.value = spin; own.uLook.value = h; own.uTight.value = 0.35 + h * 0.85; own.uBendy.value.set(p.sx * 1.4 * h, p.sy * 1.4 * h); object.rotation.y = spin * 0.06; } };
}

/*
 * How a language model with 28 layers, like the Qwen2.5-1.5B-Instruct I tested, writes a
 * reply. Every word of the message is one column of lights. All of them pass through every
 * layer together, and what comes out at the far end is a single next word. That word joins
 * the others and the whole journey starts again. The brightness is drawn, not measured.
 */
export const ASKED = ["I", "can’t", "seem", "to", "switch", "off"]; export const REPLIED = ["That", "sounds", "tiring"];
function layers(uniforms) {
  const own = { ...uniforms, uTime: { value: 0 }, uWave: { value: -3 }, uWords: { value: ASKED.length } };
  const L = 28; const ALL = ASKED.length + REPLIED.length; const WIDE = 1.5; const TALL = 0.5; const DEEP = 1.16;
  const column = (i) => ((i + 0.5) / ALL - 0.5) * WIDE;
  const plate = new PlaneGeometry(WIDE + 0.08, TALL + 0.06, 1, 1); const order = new Float32Array(L); for (let i = 0; i < L; i += 1) order[i] = i; plate.setAttribute("aK", new InstancedBufferAttribute(order, 1));
  const glass = new ShaderMaterial({
    uniforms: own, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: `attribute float aK; uniform float uWave; varying vec2 vQ; varying float vK, vHeat, vDone; void main() { vK = aK; vQ = uv; vHeat = exp(-pow((aK - uWave) * 0.95, 2.0)); vDone = smoothstep(0.5, -0.5, aK - uWave); gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, ${(DEEP / 2).toFixed(3)} - aK / 27.0 * ${DEEP.toFixed(3)}, 1.0); }`,
    fragmentShader: /* glsl */ `varying vec2 vQ; varying float vK, vHeat, vDone; uniform float uGain, uWords, uTime; ${NOISE}
      void main() { vec2 s = vec2(${(WIDE + 0.08).toFixed(3)}, ${(TALL + 0.06).toFixed(3)}), p = (vQ - 0.5) * s; vec2 e = abs(p) - s * 0.5 + 0.03; float sd = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.028; float w = fwidth(sd); float frame = 1.0 - smoothstep(0.0, w * 1.6, abs(sd + 0.004) - 0.0016);
        float c = (p.x / ${WIDE.toFixed(3)} + 0.5) * ${ALL}.0; float n = floor(c); float here = step(0.0, c) * step(n + 0.5, uWords); float row = (p.y / ${TALL.toFixed(3)} + 0.5) * 9.0; vec2 g = vec2((fract(c) - 0.5) * ${(WIDE / ALL).toFixed(4)}, (fract(row) - 0.5) * ${(TALL / 9).toFixed(4)});
        float own_ = h31(vec3(n, floor(row), vK)); float bead = 1.0 - smoothstep(0.0105, 0.0105 + fwidth(p.x) * 1.5, length(g)); float inside = step(0.0, row) * step(row, 9.0);
        vec3 cool = vec3(0.24, 0.34, 0.62), hot = vec3(1.0, 0.8, 0.52); vec3 tone = mix(cool, hot, max(vHeat, step(${ASKED.length}.0, n) * 0.6));
        vec3 col = mix(cool, hot, vHeat) * frame * (0.1 + 0.95 * vHeat) + tone * bead * here * inside * (0.1 + 0.28 * vDone * own_ + vHeat * (0.5 + 2.2 * own_)) + hot * vHeat * 0.018;
        gl_FragColor = vec4(col * uGain * step(sd, w), 1.0); }`,
  });
  const object = new Group(); object.add(still(new InstancedMesh(plate, glass, L), L));
  const sign = (text, { size = 0.085, colour = "#f1ebdf", serif = false, align = "center" } = {}) => {
    const c = document.createElement("canvas"); const x = c.getContext("2d"); const font = `500 72px ${serif ? "Bellefair, Georgia, serif" : "'Manrope Variable', 'Geist Variable', sans-serif"}`; x.font = font; c.width = Math.ceil(x.measureText(text).width) + 24; c.height = 104; x.font = font; x.fillStyle = colour; x.textBaseline = "middle"; x.fillText(text, 12, 54);
    const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 8; const g = new PlaneGeometry((size * c.width) / 104, size); const half = (size * c.width) / 208; if (align === "left") g.translate(half, 0, 0); if (align === "right") g.translate(-half, 0, 0);
    const m = new Mesh(g, new MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, side: DoubleSide })); m.renderOrder = 4; object.add(m); return m;
  };
  const words = [...ASKED, ...REPLIED].map((w, i) => { const m = sign(w, { size: 0.105, serif: true, colour: i < ASKED.length ? "#dfe6f6" : "#ffd29a" }); m.position.set(column(i), -TALL / 2 - 0.12, DEEP / 2 + 0.02); return m; });
  const first = sign("Layer 1", { align: "right", size: 0.085, colour: "#b9c4dc" }); first.position.set(-WIDE / 2 - 0.08, TALL / 2 - 0.04, DEEP / 2);
  const last = sign("Layer 28", { align: "left", size: 0.085, colour: "#b9c4dc" }); last.position.set(WIDE / 2 + 0.08, TALL / 2 + 0.02, -DEEP / 2);
  const outs = REPLIED.map((w) => { const m = sign(w, { size: 0.14, serif: true, colour: "#ffd29a" }); m.position.set(0, 0, -DEEP / 2 - 0.1); return m; });
  object.rotation.set(0.34, -0.36, 0); object.scale.setScalar(0.92);
  let at = -2; let pass = 0; let playing = true; let rest = 0; let tell = null;
  const api = {
    words: ASKED.length, play(on) { playing = on; }, get playing() { return playing; },
    /** Puts the message in front of one layer, 1 to 28, on the pass that writes word 1, 2 or 3. */
    go(layer, n = pass) { at = layer - 1; pass = n; rest = 0; tell?.(Math.max(1, Math.min(28, Math.round(at) + 1)), pass); }, listen(f) { tell = f; }, get pass() { return pass; },
  };
  let said = ""; const fly = new Vector3();
  return { object, api, step(t, h, dt) {
    own.uTime.value = t; const g = uniforms.uGain.value;
    if (playing) { if (at < 29.5) at += dt * 7; else { rest += dt; if (rest > 1.5) { rest = 0; at = -2; pass = (pass + 1) % REPLIED.length; } } }
    own.uWave.value = at; own.uWords.value = ASKED.length + pass; const done = smooth(26.5, 29, at); const home = smooth(0.45, 1.25, rest);
    words.forEach((m, i) => { const shown = i < ASKED.length + pass; m.material.opacity = (shown ? 1 : i === ASKED.length + pass ? smooth(0.85, 1, home) : 0) * g; });
    outs.forEach((m, i) => { const on = i === pass; m.visible = on; if (!on) return; m.position.set(0, 0.02, -DEEP / 2 - 0.1); fly.copy(words[ASKED.length + i].position); const lift = Math.sin(Math.PI * home) * 0.35; m.position.lerp(fly, home); m.position.y += lift; m.scale.setScalar(1 - 0.34 * home); m.material.opacity = done * (1 - smooth(0.9, 1, home)) * g; });
    first.material.opacity = last.material.opacity = 0.9 * g; const layer = Math.max(1, Math.min(L, Math.round(at) + 1)); const key = `${layer}${pass}${rest > 0}`; if (key !== said) { said = key; tell?.(layer, pass, rest > 0); }
    object.rotation.y = -0.36 + Math.sin(t * 0.17) * 0.05;
  } };
}

/*
 * z = f(x, y), computed in the vertex shader and drawn the way a grapher draws it: a
 * lit sheet with contour lines. Three functions take turns, each melting into the next.
 */
function surface(uniforms) {
  const own = { ...uniforms, uTime: { value: 0 }, uA: { value: 0 }, uB: { value: 1 }, uMix: { value: 0 }, uManual: { value: 0 } };
  const sheet = new PlaneGeometry(2, 2, 110, 110); sheet.rotateX(-Math.PI / 2);
  const M = 111; const set = new BufferAttribute(new Float32Array(M * M * 3), 3); set.setUsage(DynamicDrawUsage); sheet.setAttribute("aSet", set); const goal = new Float32Array(M * M * 3); let manual = 0;
  const F = /* glsl */ `uniform float uTime, uA, uB, uMix;
    float f(float k, vec2 p) { if (k < 0.5) return sin(p.x * 3.2) * cos(p.y * 3.2); float r = length(p) * 8.0; if (k < 1.5) return 1.5 * cos(r - uTime * 1.1) / (1.0 + r * 0.45); return 1.15 * (p.x * p.x - p.y * p.y); }
    float z(vec2 p) { return 0.25 * mix(f(uA, p), f(uB, p), uMix); }`;
  const skin = new ShaderMaterial({
    uniforms: own, side: DoubleSide,
    vertexShader: /* glsl */ `varying vec3 vN, vV, vAt; varying vec2 vP; varying float vH; attribute vec3 aSet; uniform float uManual; ${F} void main() { vec2 p = position.xz; float h = z(p), e = 0.01; vec3 n = normalize(vec3(z(p - vec2(e, 0.0)) - z(p + vec2(e, 0.0)), 2.0 * e, z(p - vec2(0.0, e)) - z(p + vec2(0.0, e)))); h = mix(h, aSet.x, uManual); n = normalize(mix(n, vec3(-aSet.y, 1.0, -aSet.z), uManual)); vec4 w = modelMatrix * vec4(p.x, h, p.y, 1.0); vAt = w.xyz; vN = normalize(normalMatrix * n); vec4 m = viewMatrix * w; vV = normalize(-m.xyz); vP = p; vH = h; gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */ `varying vec3 vN, vV, vAt; varying vec2 vP; varying float vH; uniform float uGain; uniform vec4 uClip; ${ROOM} float rule(float x) { float w = fwidth(x); return 1.0 - smoothstep(0.0, 1.4 * w, abs(fract(x - 0.5) - 0.5)); }
      void main() { float o = length(vAt - uClip.xyz) / uClip.w; if (o > 1.0 || abs(vH) > 0.6) discard; vec3 n = normalize(vN); if (dot(n, vV) < 0.0) n = -n; float f = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(n, vV)), 5.0);
        vec3 c = mix(vec3(0.02, 0.05, 0.12), vec3(0.5, 0.25, 0.07), smoothstep(-0.22, 0.24, vH)); c = c * (0.12 + 1.1 * key(n)) + room(reflect(-vV, n), 0.06) * (f + 0.03);
        c += vec3(0.95, 0.85, 0.66) * (rule(vP.x * 9.0) + rule(vP.y * 9.0)) * 0.13; c = mix(c, vec3(1.0, 0.86, 0.6), rule(vH * 20.0) * 0.3);
        gl_FragColor = vec4(c * uGain * (1.0 - 0.8 * smoothstep(0.62, 1.0, o)), 1.0); }`,
  });
  const object = new Mesh(sheet, skin);
  const api = {
    /** Draws z = f(x, y) for x and y from −3 to 3. Returns the range of heights, or null when there is nothing to draw. */
    draw(tree) {
      const z = new Float32Array(M * M); let lo = Infinity; let hi = -Infinity; const p = sheet.attributes.position;
      for (let i = 0; i < M * M; i += 1) { z[i] = evaluate(tree, p.getX(i) * 3, -p.getZ(i) * 3); if (Number.isFinite(z[i])) { lo = Math.min(lo, z[i]); hi = Math.max(hi, z[i]); } }
      if (lo > hi) return null;
      const cap = (v) => (Number.isFinite(v) ? Math.max(-3, Math.min(3, v)) : 9) * 0.17; const at = (i, j) => cap(z[Math.max(0, Math.min(M - 1, j)) * M + Math.max(0, Math.min(M - 1, i))]); const d = (2 * 2) / (M - 1);
      for (let j = 0; j < M; j += 1) for (let i = 0; i < M; i += 1) { const k = (j * M + i) * 3; goal[k] = at(i, j); goal[k + 1] = (at(i + 1, j) - at(i - 1, j)) / d; goal[k + 2] = (at(i, j + 1) - at(i, j - 1)) / d; }
      manual = 1; return [lo, hi];
    },
    rest() { manual = 0; },
  };
  return { object, api, step(t, h, dt) { const q = 1 - Math.exp(-6 * dt); own.uManual.value += (manual - own.uManual.value) * q; if (manual) { const s = set.array; for (let i = 0; i < s.length; i += 1) s[i] += (goal[i] - s[i]) * q; set.needsUpdate = true; } const k = t * 0.11; own.uTime.value = t; own.uA.value = Math.floor(k) % 3; own.uB.value = (Math.floor(k) + 1) % 3; own.uMix.value = smooth(0.68, 1, k % 1); object.rotation.y = t * 0.1 + h * 0.5; } };
}

/*
 * Three threads, for mathematics, computing and making, that start apart and are wound
 * together by the time they reach today. Every dated event on the journey page is a light
 * on its own thread. The winding is a drawing, not a measurement.
 */
function threads(uniforms, small) {
  const own = { ...uniforms, uTime: { value: 0 } };
  const COLOURS = { maths: "#c9ab74", computing: "#8fa3bd", making: "#b98d82" }; const object = new Group(); const r = rand(31); const last = Math.max(...stops.map((s) => s.col));
  const path = (k) => (u) => { const near = smooth(0.1, 0.95, u); const a = (k / 3) * 6.283 + 0.6 + near * 7.5; const R = 0.42 * (1 - near) + 0.052; return new Vector3(-0.82 + 1.5 * u, Math.sin(a) * R + 0.16 * Math.sin(u * 3.1) - 0.06, Math.cos(a) * R); };
  const beads = {}; const fibres = small ? 14 : 34;
  strands.forEach((s, k) => {
    const line = path(k);
    const skin = new ShaderMaterial({
      uniforms: { ...own, uC: { value: new Color(COLOURS[s.id]) } },
      vertexShader: "varying vec3 vN, vV; varying vec2 vQ; void main() { vQ = uv; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }",
      fragmentShader: `varying vec3 vN, vV; varying vec2 vQ; uniform vec3 uC; uniform float uGain, uTime; ${ROOM} void main() { vec3 n = normalize(vN); float ply = 0.86 + 0.14 * sin(vQ.x * 1500.0 + vQ.y * 6.283); float pulse = exp(-pow((vQ.x - fract(uTime * 0.07) * 1.3 + 0.1) * 14.0, 2.0)); float edge = pow(1.0 - abs(dot(n, vV)), 2.0); vec3 c = uC * uC * (0.05 + 0.8 * key(n) * ply + 0.22 * edge) + room(reflect(-vV, n), 0.2) * 0.05 * ply + uC * pulse * 0.5; gl_FragColor = vec4(c * uGain * smoothstep(0.0, 0.12, vQ.x), 1.0); }`,
    });
    for (let f = 0; f < fibres; f += 1) {
      const a = r() * 6.283; const q = Math.sqrt(r()) * 0.03; const b = r() * 6; const loose = 1 + 2.5 * r() ** 4;
      const pts = Array.from({ length: 34 }, (_, i) => { const u = i / 33; const w = a + u * 16; const p = line(u); const fray = 1 + 2.2 * (1 - smooth(0, 0.35, u)) * loose; return p.add(new Vector3(0.2 * Math.sin(u * 20 + b) * q, Math.sin(w) * q * fray, Math.cos(w) * q * fray)); });
      object.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), small ? 110 : 170, 0.0013 + 0.0011 * r() ** 2, 4), skin));
    }
    for (const stop of stops.filter((x) => x.strand === s.id)) {
      const at = line(0.1 + (0.86 * stop.col) / last);
      const m = new ShaderMaterial({
        uniforms: { ...own, uC: { value: new Color(COLOURS[s.id]) }, uOn: { value: 0 } },
        vertexShader: "varying vec3 vN, vV; uniform float uOn; void main() { vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position * (1.0 + 0.5 * uOn), 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }",
        fragmentShader: `varying vec3 vN, vV; uniform vec3 uC; uniform float uGain, uOn; ${ROOM} void main() { vec3 n = normalize(vN); float c = max(0.0, dot(n, vV)); vec3 in_ = refract(-vV, n, 0.67); float gather = pow(max(0.0, dot(in_, normalize(vec3(0.5, -0.62, -0.6)))), 4.0); vec3 col = uC * uC * (0.05 + 0.9 * gather + 0.25 * pow(1.0 - c, 2.0)) + uC * pow(c, 5.0) * 2.8 * uOn + room(reflect(-vV, n), 0.03) * (0.05 + 0.95 * pow(1.0 - c, 5.0)) * 1.3; gl_FragColor = vec4(col * uGain, 1.0); }`,
      });
      const bead = new Mesh(new SphereGeometry(0.025, 32, 24), m); bead.position.copy(at); object.add(bead); beads[stop.id] = { bead, on: 0 };
    }
  });
  object.rotation.x = 0.16; let chosen = null;
  return { object, api: { select(id) { chosen = id; return id ? beads[id].bead.position : null; } }, step(t, h, dt) { own.uTime.value = t; for (const [id, b] of Object.entries(beads)) { b.on += ((id === chosen ? 1 : h * 0.18) - b.on) * (1 - Math.exp(-6 * dt)); b.bead.material.uniforms.uOn.value = b.on; } object.rotation.y = -0.25 + Math.sin(t * 0.16) * 0.1; } };
}

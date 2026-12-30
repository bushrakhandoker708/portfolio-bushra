import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, HalfFloatType, LinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Points, RepeatWrapping, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderTarget } from "three";
import { NOISE } from "./lib/glsl";

/* A star low behind the first world. What the glass reflects is this same sky, so no two bubbles shine alike. */
const SUN = "normalize(vec3(0.50, 0.30, -0.82))";
export const SUN_AT = new Vector3(0.5, 0.3, -0.82).normalize();
export const painted = { value: null };
const LOOK = /* glsl */ `uniform sampler2D tSky; vec3 skyAt(vec3 d) { return texture2D(tSky, vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5)).rgb; }`;
/* Three lights, as a portrait would have: a warm key low on the right, moonlight from the upper left, and a thin cool edge from behind. */
export const ENV = /* glsl */ `
  ${LOOK}
  vec3 env(vec3 d) {
    // The key is far but not infinitely far, and the others are nearer: all of them move over the glass as the bubble moves.
    float s = max(0.0, dot(d, normalize(${SUN} * 60.0 - vec3(vP.xy, 0.0))));
    vec3 c = skyAt(d) * 9.0;
    c += vec3(1.0, 0.83, 0.62) * (pow(s, 1500.0) * 34.0 + pow(s, 70.0) * 1.0 + pow(s, 9.0) * 0.07);
    float a = max(0.0, dot(d, normalize(vec3(-13.0 - vP.x, 11.0 - vP.y, 1.5))));
    c += vec3(0.68, 0.79, 1.0) * (pow(a, 500.0) * 3.0 + pow(a, 30.0) * 0.24 + pow(a, 5.0) * 0.03);
    float b = max(0.0, dot(d, normalize(vec3(-0.55, -0.35, -0.76)))); c += vec3(0.62, 0.66, 0.95) * pow(b, 10.0) * 0.28;
    float e = max(0.0, dot(d, normalize(vec3(0.75, -0.55, 0.35)))); c += vec3(0.86, 0.62, 0.44) * pow(e, 14.0) * 0.16;
    return c;
  }`;

/*
 * The sky is worked out, not photographed: midnight indigo, smoke with a little violet in it, and a low bronze
 * light where the star stands. It is painted once into a wide picture that the glass reflects as well.
 */
const PAINT = /* glsl */ `varying vec2 vUv; ${NOISE}
  void main() {
    float lon = (vUv.x - 0.5) * 6.2831853, lat = (vUv.y - 0.5) * 3.1415927; vec3 d = vec3(sin(lon) * cos(lat), sin(lat), -cos(lon) * cos(lat));
    vec3 q = d * 1.9 + vec3(4.1, 0.7, 2.3); vec3 w = vec3(fbm(q), fbm(q + 7.3), fbm(q + 15.1)) - 0.47; float smoke = fbm(q + w * 2.6); float fine = fbm(d * 5.2 + w * 3.4 + 3.0);
    float cloud = smoothstep(0.36, 0.78, smoke * 0.74 + fine * 0.26); float gap = smoothstep(0.3, 0.62, fbm(q * 0.8 + w * 1.4 + 21.0));
    // Charcoal with olive in its shadows. The smoke is only a breath of tone; the light does the rest.
    vec3 c = mix(vec3(0.0030, 0.0037, 0.0042), vec3(0.0018, 0.0023, 0.0028), smoothstep(0.0, 0.85, abs(d.y + 0.05)));
    c += vec3(0.0017, 0.0020, 0.0015) * cloud * (0.35 + 0.65 * gap);
    // Late sun in the haze around the garden, and further off to the right where the star stands.
    float near = max(0.0, dot(d, normalize(vec3(0.30, 0.05, -0.95)))); c += vec3(0.0068, 0.0060, 0.0040) * pow(near, 22.0) * (0.72 + 0.28 * smoke);
    float s = max(0.0, dot(d, ${SUN})); c += vec3(0.0150, 0.0118, 0.0072) * (pow(s, 9.0) * (0.16 + 0.84 * cloud) * 0.62 + pow(s, 60.0) * 0.5);
    float m = max(0.0, dot(d, normalize(vec3(-0.7, 0.5, -0.5)))); c += vec3(0.0054, 0.0068, 0.0052) * pow(m, 5.0) * (0.4 + 0.6 * fine);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }`;

export async function sky(page) {
  const { u } = page;
  const store = new WebGLRenderTarget(2048, 1024, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }); store.texture.wrapS = RepeatWrapping;
  const brush = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, depthWrite: false, blending: NoBlending, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: PAINT })); brush.frustumCulled = false;
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1); await u.renderer.compileAsync(brush, flat); u.renderer.setRenderTarget(store); u.renderer.render(brush, flat); u.renderer.setRenderTarget(null); brush.geometry.dispose(); brush.material.dispose(); painted.value = store.texture;
  const dome = new Mesh(new SphereGeometry(1, 48, 32), new ShaderMaterial({
    side: BackSide, depthWrite: false, depthTest: false, uniforms: { tSky: painted, uK: { value: 1 }, uHue: { value: new Vector3(1, 1, 1) }, uTime: { value: 0 } },
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 10.0, 1.0); }",
    fragmentShader: `varying vec3 vD; ${LOOK} ${NOISE} uniform float uK, uTime; uniform vec3 uHue;
      // Two sheets of the same smoke pass over each other, so slowly that only the depth is noticed.
      void main() { vec3 d = normalize(vD); float t = uTime * 0.006; vec3 e = normalize(d + 0.10 * vec3(sin(t), cos(t * 0.8) - 1.0, 0.0)); vec3 c = mix(skyAt(d), skyAt(e), 0.42); c *= 0.94 + 0.12 * vnoise(d * 3.1 + vec3(t * 3.0, 0.0, t * 2.0)); gl_FragColor = vec4(c * uK * uHue, 1.0); }`,
  }));
  dome.frustumCulled = false; dome.renderOrder = -10; u.solid.add(dome);

  // Three depths of dust: stars far away, specks that slide past as the eye travels, and a few soft motes right in front of it.
  const N = page.small ? 1100 : 2300; const at = new Float32Array(N * 3); const how = new Float32Array(N * 3);
  let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < N; i += 1) {
    if (i < N * 0.72) { const z = r() * 2 - 1; const a = r() * 6.283; const q = Math.sqrt(1 - z * z); at.set([q * Math.cos(a) * 150, z * 150, q * Math.sin(a) * 150], i * 3); how.set([0.5 + 2.2 * r() ** 10, r(), 1], i * 3); }
    else if (i < N * 0.985) { at.set([(r() - 0.5) * 46, (r() - 0.5) * 24, 10 - r() * 130], i * 3); how.set([0.012 + 0.03 * r() ** 3, r(), 0], i * 3); }
    else { at.set([(r() - 0.5) * 22, (r() - 0.5) * 12, 11 - r() * 90], i * 3); how.set([0.07 + 0.12 * r(), r(), -1], i * 3); }
  }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(at, 3)); g.setAttribute("aHow", new BufferAttribute(how, 3));
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
    vertexShader: /* glsl */ `attribute vec3 aHow; uniform float uTime, uPx; varying float vA; varying vec3 vC;
      void main() { vec3 p = position; bool far = aHow.z > 0.5, mote = aHow.z < -0.5; if (far) p += cameraPosition; else p += vec3(sin(uTime * 0.05 + aHow.y * 40.0), cos(uTime * 0.04 + aHow.y * 70.0), 0.0) * 0.5;
        vec4 v = viewMatrix * vec4(p, 1.0); float px = far ? aHow.x * uPx : aHow.x * uPx * 900.0 / max(0.5, -v.z); gl_PointSize = clamp(px * 1.9, 1.2, (mote ? 70.0 : 14.0) * uPx);
        vA = far ? (0.12 + 0.6 * aHow.y * aHow.y) * (0.82 + 0.18 * sin(uTime * (0.4 + aHow.y) + aHow.y * 90.0)) * min(1.0, px * 1.4) : (mote ? 0.045 : 0.2) * smoothstep(0.5, 5.0, -v.z);
        vC = mix(vec3(0.86, 0.87, 0.82), vec3(1.0, 0.88, 0.74), fract(aHow.y * 7.0)); gl_Position = projectionMatrix * v; }`,
    fragmentShader: "varying float vA; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * vA * pow(max(0.0, 1.0 - d), 1.8), 1.0); }",
  });
  const points = new Points(g, m); points.frustumCulled = false; points.renderOrder = -9; u.solid.add(points);
  u.ticks.push((dt, t) => { dome.material.uniforms.uK.value = 1 - 0.8 * page.dive.k; dome.material.uniforms.uHue.value.copy(page.hue); m.uniforms.uTime.value = t; dome.material.uniforms.uTime.value = t; m.uniforms.uPx.value = u.size.dpr; });
}

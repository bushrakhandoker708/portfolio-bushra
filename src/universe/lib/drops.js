import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3 } from "three";

/**
 * The water a bursting film throws off. Each drop leaves when the torn edge reaches it, is
 * carried along by the edge, is stopped by the air within a moment, and then sinks. Its whole
 * path is worked out on the graphics card from where and when it set off.
 */
export function createDrops({ solid, size, camera }, N = 900) {
  const from = new Float32Array(N * 3); const vel = new Float32Array(N * 3); const how = new Float32Array(N * 3).fill(-99); const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(from, 3)); geo.setAttribute("aVel", new BufferAttribute(vel, 3)); geo.setAttribute("aHow", new BufferAttribute(how, 3));
  const uniforms = { uTime: { value: 0 }, uPx: { value: 1 } };
  const mesh = new Points(geo, new ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `attribute vec3 aVel, aHow; uniform float uTime, uPx; varying float vK; varying float vPx;
      void main() { float t = uTime - aHow.x, k = t / aHow.y; vK = t < 0.0 || k > 1.0 ? 0.0 : 1.0 - k * k; float s = (1.0 - exp(-5.5 * max(t, 0.0))) / 5.5;
        vec4 p = viewMatrix * vec4(position + aVel * s - vec3(0.0, 0.55 * t * t, 0.0), 1.0); gl_Position = projectionMatrix * p; float w = aHow.z * uPx / -p.z; vPx = min(1.0, w / 1.6); gl_PointSize = vK > 0.0 ? max(w, 1.6) : 0.0; if (vK <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    // A drop is a tiny lens: dark in the middle, a bright crescent low down, a pin of light high up.
    fragmentShader: `varying float vK, vPx; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard; float soft = smoothstep(1.0, 0.75, r);
      float l = 0.07 + 0.5 * smoothstep(0.35, 0.95, r) * smoothstep(-0.2, 0.9, q.y + q.x * 0.4) + 1.5 * smoothstep(0.34, 0.0, length(q - vec2(0.28, -0.36))); gl_FragColor = vec4(vec3(1.0, 0.9, 0.78) * l * soft * vK * vPx, 1.0); }` }));
  mesh.frustumCulled = false; mesh.visible = false; solid.add(mesh);
  let next = 0; let until = 0; const n = new Vector3(); const t = new Vector3(); const { random, PI, acos, sqrt, cos, sin } = Math;
  return {
    uniforms,
    /** `hole` is the direction, from the centre, where the film was touched; `takes` the seconds the tear needs. */
    burst(b, hole, now, takes) {
      const R = b.r * b.scale; const many = Math.round(Math.min(240, 34 + R * 140));
      for (let i = 0; i < many; i += 1) {
        const y = 1 - 2 * random(); const a = 2 * PI * random(); const s = sqrt(1 - y * y); n.set(cos(a) * s, y, sin(a) * s);
        const far = acos(Math.max(-1, Math.min(1, n.dot(hole)))) / PI; t.copy(n).multiplyScalar(n.dot(hole)).sub(hole).normalize();
        const speed = (0.7 + 2.4 * random() ** 2) * sqrt(R); const mist = random() < 0.6; const k = next * 3; next = (next + 1) % N;
        from[k] = b.pos.x + n.x * R; from[k + 1] = b.pos.y + n.y * R; from[k + 2] = b.pos.z + n.z * R;
        for (const [j, d] of ["x", "y", "z"].entries()) vel[k + j] = (t[d] * 0.9 + n[d] * (0.25 + 0.5 * random()) + (random() - 0.5) * 0.5) * speed * (mist ? 0.7 : 1) + b.vel[d];
        how[k] = now + far * takes; how[k + 1] = mist ? 0.25 + 0.4 * random() : 0.55 + 0.8 * random(); how[k + 2] = (mist ? 0.008 + 0.008 * random() : 0.016 + 0.034 * random() ** 3) * Math.min(1.3, 0.6 + R * 0.5);
      }
      for (const key of ["position", "aVel", "aHow"]) geo.attributes[key].needsUpdate = true; until = now + 2.2; mesh.visible = true;
    },
    step(now) { uniforms.uTime.value = now; uniforms.uPx.value = (size.h * size.dpr) / (2 * Math.tan((camera.fov * PI) / 360)); if (now > until) mesh.visible = false; },
  };
}

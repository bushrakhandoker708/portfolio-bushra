/* Noise shared by the skies, the glass and the mist. */
export const NOISE = /* glsl */ `
  float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float vnoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec3(11.7, 3.1, 7.9); a *= 0.5; } return s; }
`;

/*
 * A thin film between air and air. Light reflects off its front and its back, and the
 * two reflections interfere; for each colour the result depends on the film's thickness
 * and the angle (the Airy formula). Grazing light is reflected whole, so the rim of a
 * bubble brightens by itself: Fresnel and interference are one calculation here.
 */
export const FILM = /* glsl */ `
  vec3 film(float cosI, float nm) {
    const float n = 1.34;
    float cosT = sqrt(1.0 - (1.0 - cosI * cosI) / (n * n));
    float rs = (cosI - n * cosT) / (cosI + n * cosT), rp = (n * cosI - cosT) / (n * cosI + cosT);
    float r = clamp(0.5 * (rs * rs + rp * rp), 0.0, 0.98);
    vec3 phase = 12.566371 * n * nm * cosT / vec3(630.0, 532.0, 455.0);
    // Real light is a band of wavelengths, so fringes wash out as the film thickens.
    vec3 c = cos(phase) * exp(-nm * nm * vec3(0.9, 1.1, 1.3) * 1e-6);
    return 2.0 * r * (1.0 - c) / (1.0 + r * r - 2.0 * r * c);
  }
`;

export const QUAD = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const GLASS_VERTEX = /* glsl */ `
  uniform vec3 uCentre, uVel; uniform vec4 uDent; uniform float uRadius, uTime, uSeed, uShake;
  varying vec3 vN, vP;
  ${NOISE}
  void main() {
    vec3 n = normalize(position);
    float w = vnoise(n * 1.6 + uSeed + uTime * 0.22) - 0.5 + uShake * sin(n.y * 5.0 - uTime * 9.0) * 0.5;
    vec3 p = n * (1.0 + w * 0.02);
    // Pulled along its path while it moves, thinner across it.
    float s = length(uVel);
    if (s > 0.0001) { vec3 d = uVel / s; float k = min(s * 0.05, 0.07); p += d * dot(p, d) * k - (p - d * dot(p, d)) * k * 0.5; }
    // Pressed by a neighbour: the side that touches goes flat, and the rest fills out a little.
    float q = smoothstep(0.35, 1.0, dot(n, uDent.xyz)) * uDent.w; p -= uDent.xyz * q * 0.9; p *= 1.0 + uDent.w * 0.04;
    vN = normalize(n + uDent.xyz * q * 1.6); vP = uCentre + p * uRadius;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }
`;

export const glassFragment = (env) => /* glsl */ `
  uniform sampler2D tBack, tDepth; uniform vec2 uRes; uniform mat4 uView, uProj;
  uniform vec3 uCentre, uTint; uniform float uRadius, uSoft, uTime, uSeed, uLens, uBend, uDisp, uFilm, uFade, uNear, uFar, uGlow, uEnvGain, uLit; uniform vec3 uInner, uInner2;
  uniform vec4 uLamp[3]; uniform vec3 uLampC[3]; uniform vec4 uPop;
  varying vec3 vN, vP;
  ${NOISE} ${FILM}
  ${env}
  // The worlds nearby are lights too: each one shows in its neighbours as a soft, small glow.
  vec3 lamps(vec3 d) { vec3 c = vec3(0.0); for (int i = 0; i < 3; i++) { vec3 o = uLamp[i].xyz - vP; float t = dot(o, d); float m = length(o - d * t) / max(uLamp[i].w, 0.001); c += uLampC[i] * step(0.0, t) * smoothstep(1.05, 0.15, m); } return c; }
  float eye(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }
  void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    if (eye(texture2D(tDepth, uv).x) < eye(gl_FragCoord.z) - 0.02) discard;
    vec3 V = normalize(cameraPosition - vP), N = normalize(vN);
    // Burst: a hole opens where it was touched and races across the film, whose edge gathers up the water and breaks into fingers.
    float lip = 0.0;
    if (uPop.w > 0.0) { float far = acos(clamp(dot(N, uPop.xyz), -1.0, 1.0)) / 3.1416 + (vnoise(N * 13.0 + uSeed) - 0.5) * 0.06 * min(1.0, uPop.w * 5.0) + (vnoise(N * 34.0) - 0.5) * 0.035 * min(1.0, uPop.w * 3.0); if (far < uPop.w) discard; lip = exp(-(far - uPop.w) * 46.0); }
    // The film is never still; it flows, and the light on it bends with it.
    vec3 q = N * 2.1 + vec3(uSeed, uTime * 0.05, -uTime * 0.035);
    float flow = fbm(q + 1.7 * vec3(vnoise(q * 1.3), vnoise(q * 1.3 + 9.0), vnoise(q * 1.3 + 17.0)));
    vec3 Nr = normalize(N + 0.05 * (vec3(vnoise(q * 1.5), vnoise(q * 1.5 + 4.0), vnoise(q * 1.5 + 8.0)) - 0.5));
    float c = clamp(dot(N, V), 0.001, 1.0);
    float rim = 1.0 - c;
    // Refraction in the picture plane: pulled towards the middle near the rim, magnified if the bubble is a solid lens.
    vec4 cc = uProj * uView * vec4(uCentre, 1.0); vec2 mid = cc.xy / cc.w * 0.5 + 0.5;
    vec2 d = uv - mid;
    float rho = sqrt(max(0.0, 1.0 - c * c));
    float pull = -uBend * pow(rho, 11.0) + uLens * (-0.36 + 0.5 * pow(rho, 3.0) - 1.25 * pow(rho, 12.0));
    vec3 behind = vec3(0.0), sum = vec3(0.0);
    for (int i = 0; i < 12; i++) {
      float w = (float(i) + h31(vec3(gl_FragCoord.xy, uTime))) / 12.0; // red to violet
      float k = 1.0 + pull * (1.0 + (w - 0.5) * uDisp) + (w - 0.5) * uDisp * 0.07 * rho * rho;
      vec3 weight = clamp(vec3(1.4 - 2.8 * w, 1.0 - abs(w - 0.5) * 2.4, 2.8 * w - 1.4), 0.0, 1.0) + 0.02;
      float turn = float(i) * 2.4 + w * 6.283; vec2 blur = vec2(cos(turn) * uRes.y / uRes.x, sin(turn)) * uSoft * sqrt(w); // what floats far off is seen through more air
      behind += textureLod(tBack, clamp(mid + d * k + blur, 0.001, 0.999), 0.0).rgb * weight; /* a fixed level lets the driver keep the loop a loop */ sum += weight;
    }
    behind /= sum;
    // Water drains downwards: the top of the film is thinnest and palest, the foot thick and slow in colour.
    float thick = 150.0 + 250.0 * flow + 120.0 * (1.0 - N.y) + 26.0 * (vnoise(q * 4.2) - 0.5);
    vec3 F = film(c, thick);
    // Interference decides where colour lies and how it turns with the angle. What is seen of it is champagne, lavender, silver-blue
    // and aquamarine: the strong greens and magentas of soap are drawn half-way back to the silver they come from.
    float grey = dot(F, vec3(0.3, 0.5, 0.2)); vec3 hue = F / max(grey, 1e-4) - 1.0;
    vec3 soft = hue.r * vec3(0.46, 0.22, -0.06) + hue.g * vec3(-0.12, 0.34, 0.22) + hue.b * vec3(0.22, 0.12, 0.36);
    F = grey * max(vec3(0.15), 1.0 + soft * uFilm * (0.25 + 0.75 * smoothstep(0.08, 0.7, rim)));
    vec3 Rf = reflect(-V, Nr); vec3 front = env(Rf) * uEnvGain + lamps(Rf);
    // The far wall of the bubble is a hollow mirror: a smaller, upturned echo of the same lights.
    vec3 inner = env(reflect(-V, -reflect(-N, V))) * uEnvGain;
    vec3 col = behind * (1.0 - F) * mix(vec3(1.0), uTint, 0.25 + 0.5 * rim) + front * F * 1.2 + inner * F * (1.0 - F) * 0.36 * smoothstep(0.15, 0.7, rim);
    col += uTint * uGlow * pow(rim, 4.8) * (0.55 + 0.9 * max(0.0, dot(N, vec3(0.55, 0.74, 0.39)))); // thin, and brighter on the side of the light
    // The light of the world inside: it fills the lower bowl of the glass, climbs its rim, and leaves the middle clear.
    float bowl = 0.5 - 0.5 * N.y; col += uInner * uLit * (pow(rim, 4.6) * (0.05 + 0.3 * bowl * bowl) + 0.0035 * bowl * (1.0 - rim)) + uInner2 * uLit * pow(rim, 4.6) * (1.0 - bowl) * 0.2;
    col = mix(col, col * 1.6 + behind * 0.5 + front * 0.3 + 0.09, lip);
    // The outline is softened over two pixels whatever the size, so the film ends like a film and not like a saw.
    float px = uProj[1][1] * uRadius / max(0.05, -(uView * vec4(uCentre, 1.0)).z) * 0.5 * uRes.y; float edge = smoothstep(0.2, 2.4, (1.0 - rho) * px);
    gl_FragColor = vec4(col, edge * uFade);
  }
`;

/** Final grade: bloom, a shoulder that leaves the baked scenes' own tones alone, vignette, and grain against banding. */
export const GRADE = /* glsl */ `
  uniform sampler2D tMain, tBloom, tBloom2; uniform float uTime, uBloom, uVignette, uGrain, uDim; uniform vec3 uSun; varying vec2 vUv;
  float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    vec3 c = texture2D(tMain, vUv).rgb + (texture2D(tBloom, vUv).rgb * 0.6 + texture2D(tBloom2, vUv).rgb) * uBloom;
    // Film: a long shoulder that keeps colour in the highlights, a toe that keeps the dark deep, and shadows a little greener than lights.
    float l = max(c.r, max(c.g, c.b)); float t = l < 0.6 ? l : 0.6 + 0.4 * (1.0 - exp(-(l - 0.6) / 0.46)); c *= t / max(l, 1e-5); c = mix(c, vec3(t), 0.35 * smoothstep(1.0, 4.0, l));
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= mix(vec3(0.99, 1.0, 0.985), vec3(1.015, 1.0, 0.975), smoothstep(0.0, 0.22, lum)); c *= 0.9 + 0.1 * smoothstep(0.0, 0.02, lum);
    // Light carried by the dust between the star and the eye: the bright parts of the picture, smeared away from it.
    if (uSun.z > 0.001) { vec2 s = (uSun.xy - vUv) / 14.0, q = vUv + s * h(gl_FragCoord.xy); vec3 r = vec3(0.0); float k = 1.0; for (int i = 0; i < 14; i++) { r += texture2D(tBloom, clamp(q, 0.002, 0.998)).rgb * k; q += s; k *= 0.92; } c += r * uSun.z * vec3(1.0, 0.8, 0.6) / 14.0; }
    vec2 p = vUv - 0.5; c *= 1.0 - uVignette * smoothstep(0.25, 1.05, length(p * vec2(1.0, 0.9)) * 1.35);
    c *= uDim;
    c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    float g = h(gl_FragCoord.xy + fract(uTime * 7.0) * 311.0) + h(gl_FragCoord.yx + fract(uTime * 3.0) * 173.0) - 1.0;
    gl_FragColor = vec4(c + g * uGrain, 1.0);
  }
`;
export const BRIGHT = /* glsl */ `uniform sampler2D tMain; uniform vec2 uStep; varying vec2 vUv; void main() { vec3 s = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += min(texture2D(tMain, vUv + vec2(x, y) * uStep).rgb, 6.0); s /= 9.0; float l = max(s.r, max(s.g, s.b)); gl_FragColor = vec4(s * smoothstep(0.62, 1.5, l), 1.0); }`;
export const BLUR = /* glsl */ `uniform sampler2D tMain; uniform vec2 uStep; varying vec2 vUv; void main() { vec3 s = texture2D(tMain, vUv).rgb * 0.1964; s += (texture2D(tMain, vUv + uStep * 1.41).rgb + texture2D(tMain, vUv - uStep * 1.41).rgb) * 0.2969; s += (texture2D(tMain, vUv + uStep * 3.29).rgb + texture2D(tMain, vUv - uStep * 3.29).rgb) * 0.0945; s += (texture2D(tMain, vUv + uStep * 5.2).rgb + texture2D(tMain, vUv - uStep * 5.2).rgb) * 0.0104; gl_FragColor = vec4(s, 1.0); }`;
export const COPY = /* glsl */ `uniform sampler2D tMain; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tMain, vUv).rgb, 1.0); }`;

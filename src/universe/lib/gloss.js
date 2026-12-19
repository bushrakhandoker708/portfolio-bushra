/*
 * The bake holds the light that never changes. What it cannot hold is the part that moves
 * with the eye, so that is worked out here from the surface's own direction, roughness and
 * metal: reflections of a window, a warm lamp and the room. Where the bake is dark nothing
 * reaches the surface, and nothing is reflected.
 */
export const GLOSS = /* glsl */ `
  vec3 sN = normalize(mat3(uTurn) * (texture2D(tNor, vMapUv).xyz * 2.0 - 1.0)); vec2 sG = texture2D(tGlo, vMapUv).xy;
  vec3 sV = normalize(cameraPosition - vAt), sR = reflect(-sV, sN); float sA = clamp(sG.x, 0.12, 1.0), sP = 2.0 / (sA * sA * sA * sA) - 1.0; sP = min(sP, 900.0);
  float sF = pow(1.0 - clamp(dot(sN, sV), 0.0, 1.0), 5.0) * (1.0 - sA * 0.8);
  vec3 sL = vec3(1.0, 0.9, 0.76) * pow(max(0.0, dot(sR, normalize(vec3(-0.55, 0.62, 0.56)))), sP) * (sP + 2.0) * 0.016
          + vec3(0.62, 0.76, 1.0) * pow(max(0.0, dot(sR, normalize(vec3(0.72, 0.4, 0.56)))), sP * 0.6) * (sP * 0.6 + 2.0) * 0.008
          + mix(vec3(0.03, 0.028, 0.03), vec3(0.14, 0.17, 0.24), smoothstep(-0.4, 0.9, sR.y));
  float sB = dot(outgoingLight, vec3(0.3, 0.6, 0.1)); vec3 sT = outgoingLight / max(0.04, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)));
  outgoingLight += sL * (mix(vec3(0.045), sT * 0.5, sG.y) + sF * 0.6) * smoothstep(0.004, 0.2, sB) * uGlossy;`;

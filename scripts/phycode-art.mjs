// Pictures for the PhyCode case study, rendered from PhyCode's own files with three.js.
// Needs a copy of PhyCode beside this repository: node scripts/phycode-art.mjs [../phycode-reference]
import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve, extname } from "node:path";
const from = resolve(process.argv[2] ?? "../phycode-reference"); const only = process.argv[3];
const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".webp": "image/webp" };
const server = createServer(async (q, s) => { const u = decodeURIComponent(q.url.split("?")[0]); try { if (u === "/") { s.setHeader("content-type", "text/html"); s.end("<!doctype html><body></body>"); return; } const b = await readFile(u.startsWith("/phy/") ? join(from, u.slice(5)) : join(resolve("."), u)); s.setHeader("content-type", TYPES[extname(u)] ?? "application/octet-stream"); s.end(b); } catch { s.statusCode = 404; s.end(); } });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--force_high_performance_gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage(); page.on("pageerror", (e) => console.error(String(e))); page.on("console", (m) => m.type() === "error" && console.error(m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.addScriptTag({ type: "importmap", content: JSON.stringify({ imports: { three: "/node_modules/three/build/three.module.js", "three/addons/": "/node_modules/three/examples/jsm/" } }) });
const shots = await page.evaluate(async (only) => {
  const T = await import("three"); const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js"); const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
  const out = {}; const load = (u) => new T.TextureLoader().loadAsync(u);
  const studio = (w, h) => { const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(w, h); r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; return r; };
  const keep = (name, r, q = 0.86) => { out[name] = r.domElement.toDataURL("image/webp", q); };
  const want = (n) => !only || only === n;

  if (want("earth")) { // The Earth by day and night, its clouds and its air. The disc has a radius of 1/1.12 of half the picture.
    const N = 1500; const r = studio(N, N); r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace;
    const [day, night, cloud] = await Promise.all(["2k_earth_daymap.jpg", "2k_earth_nightmap.jpg", "clouds-grey.jpg"].map((f) => load(`/phy/public/flight/${f}`)));
    for (const t of [day, night, cloud]) { t.anisotropy = 16; t.wrapS = T.RepeatWrapping; }
    const scene = new T.Scene(); const cam = new T.OrthographicCamera(-1.12, 1.12, 1.12, -1.12, 0.1, 10); cam.position.z = 4;
    const sun = new T.Vector3(0.62, 0.6, 0.55).normalize();
    const ball = new T.Mesh(new T.SphereGeometry(1, 256, 160), new T.ShaderMaterial({ uniforms: { day: { value: day }, night: { value: night }, cloud: { value: cloud }, sun: { value: sun } },
      vertexShader: "varying vec2 u; varying vec3 n; void main(){ u=uv; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `uniform sampler2D day,night,cloud; uniform vec3 sun; varying vec2 u; varying vec3 n;
        void main(){ vec3 N=normalize(n); float s=dot(N,sun); float lit=smoothstep(-.12,.55,s); float c=smoothstep(.12,.85,texture2D(cloud,u).r);
          vec3 d=pow(texture2D(day,u).rgb,vec3(1.12)); float sea=smoothstep(.02,.16,d.b-d.r); vec3 H=normalize(sun+vec3(0,0,1)); float g=pow(max(dot(N,H),0.),46.)*sea*(1.-c)*.42;
          vec3 col=d*(.06+1.18*lit)+g*vec3(1.,.9,.72); col=mix(col,vec3(.97,.98,1.)*(.03+1.02*lit),c*.88);
          col+=texture2D(night,u).rgb*vec3(1.,.82,.55)*smoothstep(.06,-.2,s)*1.15*(1.-c*.7);
          float dusk=smoothstep(-.14,.04,s)*smoothstep(.3,.04,s); col+=dusk*vec3(.1,.035,.012);
          float rim=pow(1.-max(N.z,0.),2.6); col+=rim*vec3(.22,.5,.95)*smoothstep(-.2,.5,s)*.95; gl_FragColor=vec4(col,1.); }` }));
    ball.rotation.set(0.35, 0.55, 0.12); scene.add(ball);
    const air = new T.Mesh(new T.PlaneGeometry(2.24, 2.24), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { sun: { value: sun } }, vertexShader: "varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "uniform vec3 sun; varying vec2 p; void main(){ float r=length(p); float a=exp(-(r-.995)*34.)*smoothstep(1.115,1.03,r); if(r<.995) discard; float s=smoothstep(-.35,.7,dot(normalize(vec3(p,0.)),sun)); gl_FragColor=vec4(vec3(.33,.62,1.),a*s*.95); }" }));
    air.position.z = -1.5; scene.add(air); r.render(scene, cam); keep("earth", r, 0.84);
  }
  if (want("phi")) { // Phi, in poses of the original model.
    const gltf = await new GLTFLoader().loadAsync("/phy/public/quill/v1/Quill.glb");
    const r = studio(560, 700); r.toneMappingExposure = 1.05; const scene = new T.Scene(); scene.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
    const key = new T.DirectionalLight(0xffe2b0, 2.6); key.position.set(3, 4, 4); const back = new T.DirectionalLight(0x62b5ff, 2.2); back.position.set(-4, 2, -3); scene.add(key, back, gltf.scene);
    const mix = new T.AnimationMixer(gltf.scene);
    for (const [pose, turn] of [["explaining", 0.35], ["curious", 0.3], ["delighted", 0.2], ["thinking", 0.25]]) {
      mix.stopAllAction(); const clip = gltf.animations.find((a) => a.name === pose); mix.clipAction(clip).reset().play(); mix.setTime(clip.duration * 0.5); gltf.scene.rotation.y = turn; gltf.scene.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(gltf.scene, true); const c = box.getCenter(new T.Vector3()); const s = box.getSize(new T.Vector3()); const h = Math.max(s.y, s.x * 1.25) * 0.53;
      const cam = new T.OrthographicCamera(-h * 0.8, h * 0.8, h, -h, 0.01, 100); cam.position.set(c.x, c.y, c.z + 20); r.render(scene, cam); keep(`phi-${pose}`, r, 0.9);
    }
  }
  if (want("rocket")) {
    const gltf = await new GLTFLoader().loadAsync("/phy/public/flight/jupiter-c.glb"); const r = studio(160, 720); const scene = new T.Scene(); scene.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    const key = new T.DirectionalLight(0xffe9c4, 3.4); key.position.set(4, 3, 4); scene.add(key, gltf.scene); const box = new T.Box3().setFromObject(gltf.scene, true); const c = box.getCenter(new T.Vector3()); const s = box.getSize(new T.Vector3()); out.size = s.toArray();
    const h = s.y * 0.51; const cam = new T.OrthographicCamera((-h * 160) / 720, (h * 160) / 720, h, -h, 0.01, s.length() * 10); cam.position.set(c.x, c.y, c.z + s.length() * 3); r.render(scene, cam); keep("rocket", r, 0.9);
  }
  if (want("moon")) { // The rover's map as ground: PhyCode's own heights and craters under a low sun.
    const { missionMap } = await import("/src/phycode/rover.js"); const { VIEW, TILT, LIFT, ROWS, COLS } = await import("/src/phycode/ground.js"); const { grid, height } = missionMap();
    const W = 1900, H = Math.round((W * VIEW.h) / VIEW.w); const r = studio(W, H); const scene = new T.Scene();
    const at = (r0, c0) => { const R = Math.max(0, Math.min(ROWS - 1, r0)), C = Math.max(0, Math.min(COLS - 1, c0)); const i = Math.min(ROWS - 2, Math.floor(R)), j = Math.min(COLS - 2, Math.floor(C)); const a = R - i, b = C - j; const s = (t) => t; return (height[i][j] * (1 - s(b)) + height[i][j + 1] * s(b)) * (1 - s(a)) + (height[i + 1][j] * (1 - s(b)) + height[i + 1][j + 1] * s(b)) * s(a); };
    const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }; const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
    const holes = []; grid.forEach((row, i) => row.forEach((v, j) => v || holes.push([j + 0.5, i + 0.5, 0.47, 0.42]))); for (let k = 0; k < 1500; k++) { const x = -6 + hash(k, 1) * 38, y = -8 + hash(k, 2) * 32; holes.push([x, y, 0.035 + 0.1 * hash(k, 3) ** 5, 0.05]); } for (let k = 0; k < 60; k++) { const x = -6 + hash(k, 5) * 38, y = -8 + hash(k, 6) * 32; if (x < -0.6 || x > 26.6 || y < -0.6 || y > 16.6) holes.push([x, y, 0.3 + hash(k, 7) * 0.9, 0.3]); }
    const bins = new Map(); holes.forEach((h) => { const R = h[2] * 1.7; for (let i = Math.floor(h[0] - R); i <= h[0] + R; i++) for (let j = Math.floor(h[1] - R); j <= h[1] + R; j++) { const k = `${i},${j}`; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(h); } });
    const X0 = -5, Y0 = -7, SX = 37, SY = 30, D = 30; const g = new T.PlaneGeometry(SX, SY, SX * D, SY * D); const p = g.attributes.position; const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + SX / 2 + X0, y = SY / 2 - p.getY(i) + Y0; let z = at(y - 0.5, x - 0.5) * LIFT + (noise(x * 1.6, y * 1.6) - 0.5) * 0.07 + (noise(x * 5, y * 5) - 0.5) * 0.02 + (noise(x * 15, y * 15) - 0.5) * 0.008;
      for (const [hx, hy, R, deep] of bins.get(`${Math.floor(x)},${Math.floor(y)}`) ?? []) { const d = Math.hypot(x - hx, y - hy) / R; if (d < 1) z += deep * R * 2 * (d * d - 1) * 0.95 + deep * R * 0.5 * d ** 6; else if (d < 1.7) z += deep * R * 0.5 * (1 - (d - 1) / 0.7) ** 2; }
      p.setXYZ(i, x, -y, z); const inside = x > 0 && x < COLS && y > 0 && y < ROWS; const v = inside ? grid[Math.floor(y)][Math.floor(x)] : 0; const tone = 0.42 + 0.16 * noise(x * 0.7 + 9, y * 0.7) + 0.08 * noise(x * 5, y * 5); const warm = v ? (v - 1) / 8 : 0; const line = inside && v ? Math.min(x % 1, 1 - (x % 1), y % 1, 1 - (y % 1)) < 0.022 : false; const k = line ? 0.78 : 1;
      const c = new T.Color(tone * (1 + warm * 0.5) * k, tone * (0.98 + warm * 0.2) * k, tone * (0.96 - warm * 0.34) * k).convertSRGBToLinear(); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new T.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = m.castShadow = true; scene.add(m);
    const sun = new T.DirectionalLight(0xfff0d8, 3.4); sun.position.set(13 - 18, -8 + 12, 11); sun.target.position.set(13, -8, 0); sun.castShadow = true; sun.shadow.mapSize.set(8192, 8192); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 20, bottom: -20, near: 0.1, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target, new T.AmbientLight(0x8fa3c0, 0.35));
    // Straight-ahead camera: a cell's place in the picture is ground.js/place.
    const cam = new T.OrthographicCamera(VIEW.x, VIEW.x + VIEW.w, -VIEW.y, -VIEW.y - VIEW.h, -100, 200); cam.up.set(0, 0, 1); cam.position.set(0, -Math.cos(TILT) * 50, Math.sin(TILT) * 50); cam.lookAt(0, 0, 0); r.render(scene, cam); keep("moon", r, 0.8);
  }
  return out;
}, only);
for (const [name, url] of Object.entries(shots)) if (typeof url === "string") { const b = Buffer.from(url.split(",")[1], "base64"); await writeFile(`src/phycode/art/${name}.webp`, b); console.log(name, Math.round(b.length / 1024), "KB"); } else console.log(name, url);
await browser.close(); server.close();

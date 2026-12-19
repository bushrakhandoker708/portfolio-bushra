/*
 * Blender export → web model. node scripts/pack-models.mjs [name…]
 *   geometry  welded, quantised and compressed with Meshopt
 *   texture   the baked Cycles atlas as WebP
 *   surface   for the realistic versions (<name>-real): direction, roughness and metal, packed beside the homepage
 *   still     the Cycles render as a transparent WebP, used as poster and fallback
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const from = "blender/renders";
let to = "src/assets/models";
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const QUALITY = { gallery: 84 };
const names = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(from).filter((f) => f.endsWith(".glb")).map((f) => f.slice(0, -4));
const kb = (p) => Math.round(statSync(p).size / 1024);
const report = existsSync("blender/models.json") ? JSON.parse(readFileSync("blender/models.json")) : {};
for (const name of names) {
  const real = name.endsWith("-real"); to = real ? "src/universe/models" : "src/assets/models"; mkdirSync(to, { recursive: true });
  // The atlas travels as its own file, so it can be fetched alongside the geometry.
  execFileSync("python", ["scripts/to_webp.py", `${from}/${name}-atlas.png`, `${to}/${name}.webp`, String(QUALITY[name] ?? 82)]);
  if (existsSync(`${from}/${name}.png`)) execFileSync("python", ["scripts/to_webp.py", `${from}/${name}.png`, `${to}/${name}-still.webp`, "84"]);
  if (real) {
    for (const [map, q] of [["n", 86], ["g", 78]]) execFileSync("python", ["scripts/to_webp.py", `${from}/${name}-${map}.png`, `${to}/${name}-${map}.webp`, String(q)]);
    execFileSync("python", ["scripts/to_webp.py", `${from}/${name}-atlas.png`, `${to}/${name}-sm.webp`, "80", "2048"]);
  }
  const doc = await io.read(`${from}/${name}.glb`);
  // Window frames only cast shadows in the bake; the visitor never sees them.
  for (const x of doc.getRoot().listNodes()) if (/^frame/.test(x.getName())) x.dispose();
  for (const t of doc.getRoot().listTextures()) t.dispose();
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { p.setMaterial(null); if (p.getAttribute("COLOR_0")) p.setAttribute("TEXCOORD_0", null); } // leaves carry their light in their corners
  await doc.transform(weld(), dedup(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: name === "relevia-real" ? 12 : 14, quantizeTexcoord: 13 }));
  writeFileSync(`${to}/${name}.glb`, await io.writeBinary(doc));
  const info = JSON.parse(readFileSync(`${from}/${name}.json`));
  report[name] = { triangles: info.triangles, parts: info.parts, atlas: info.atlas, blenderKB: info.glb_kb, webModelKB: kb(`${to}/${name}.glb`), webTextureKB: kb(`${to}/${name}.webp`), stillKB: kb(`${to}/${name}-still.webp`) };
  console.log(name, report[name]);
}
writeFileSync("blender/models.json", JSON.stringify(report, null, 2) + "\n");

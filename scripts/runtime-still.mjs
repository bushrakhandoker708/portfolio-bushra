// The still of Relevia's runtime, photographed from the live scene. Needs the built site on port 4173.
// node scripts/runtime-still.mjs
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: "reduce" });
await p.goto("http://localhost:4173/research/relevia", { waitUntil: "load" });
await p.addStyleTag({ content: `html, body { background: none !important; } .cosmos, .stage > img { display: none !important; }
  .runtime__stage { position: fixed !important; inset: 0; width: 1600px; height: 1000px !important; z-index: 999; } body *:not(:has(.runtime__stage)):not(.runtime__stage, .runtime__stage *) { visibility: hidden !important; } header, main { background: none !important; }` });
await p.waitForSelector('.runtime__stage[data-live="true"]');
await p.waitForTimeout(3500);
await p.screenshot({ path: "runtime-still.png", omitBackground: true });
await b.close();
execFileSync("python", ["scripts/to_webp.py", "runtime-still.png", "src/assets/models/runtime-still.webp", "82"]);
rmSync("runtime-still.png");

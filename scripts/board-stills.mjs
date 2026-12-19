// The stills that stand in for the board on the Diffusion page while it loads, or without WebGL: node scripts/board-stills.mjs   (needs the preview server)
import { chromium } from "@playwright/test"; import { writeFileSync } from "node:fs";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--force_high_performance_gpu", "--ignore-gpu-blocklist"] });
for (const [name, w, h] of [["wide", 1920, 1080], ["tall", 900, 1600]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto("http://localhost:4173/research/diffusion"); await p.waitForSelector(".scene[data-live]"); await p.waitForTimeout(6000);
  await p.addStyleTag({ content: "body *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }" }); await p.waitForTimeout(400);
  const png = (await p.locator(".scene canvas").first().screenshot()).toString("base64");
  const out = await p.evaluate(async (d) => { const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c.toDataURL("image/webp", 0.8).split(",")[1]; }, png);
  writeFileSync(`src/diffusion/board-${name}.webp`, Buffer.from(out, "base64")); await p.close();
}
await b.close();

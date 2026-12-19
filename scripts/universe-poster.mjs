// The still that stands in for the universe while it loads: node scripts/universe-poster.mjs   (needs the preview server)
import { chromium } from "@playwright/test"; import { writeFileSync } from "node:fs";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--force_high_performance_gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await p.goto("http://localhost:4173/"); await p.waitForSelector('[data-all="yes"]'); await p.waitForTimeout(4000);
await p.addStyleTag({ content: "body *:not(.sky):not(.sky *):not(canvas):not(:has(canvas)) { visibility: hidden !important; } body::before, body::after { display: none; }" }); await p.waitForTimeout(300);
const png = (await p.screenshot()).toString("base64");
const out = await p.evaluate(async (d) => { const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c.toDataURL("image/webp", 0.82).split(",")[1]; }, png);
writeFileSync("src/universe/poster.webp", Buffer.from(out, "base64")); await b.close();

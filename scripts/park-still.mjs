// Pictures of the living park on the Relevia page, from its own view, and where the letter is in them: node scripts/park-still.mjs
import { chromium } from "@playwright/test"; import { execFileSync } from "node:child_process"; import { unlinkSync } from "node:fs";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--force_high_performance_gpu", "--ignore-gpu-blocklist"] });
for (const [name, w, h, px] of [["wide", 1920, 1080, 1], ["tall", 430, 860, 2]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: px }); p.on("pageerror", (e) => console.log(e.message)); p.on("console", (m) => m.type() !== "log" && console.log(m.text()));
  await p.goto("http://localhost:4173/research/relevia"); await p.waitForSelector('[data-park="live"]'); await p.waitForTimeout(2600);
  console.log(name, await p.evaluate(() => window.park.letter()));
  await p.addStyleTag({ content: ".title, .bar, .seal { visibility: hidden !important; } .scene::after { display: none; }" }); await p.waitForTimeout(300);
  const at = `src/relevia/park-${name}`; await p.screenshot({ path: `${at}.png` }); execFileSync("python", ["scripts/to_webp.py", `${at}.png`, `${at}.webp`, "80"]); unlinkSync(`${at}.png`); await p.close();
}
await b.close();

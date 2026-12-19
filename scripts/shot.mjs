// One-off screenshots of the built site while developing.
// node scripts/shot.mjs <out.png> <path> [width] [height] [waitMs] [full|y=1200] [motion]
import { chromium } from "@playwright/test";
const [out, path, w = 1440, h = 900, wait = 1500, mode = "", motion = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const c = await b.newContext({ viewport: { width: +w, height: +h }, reducedMotion: motion === "motion" ? "no-preference" : "reduce" });
const p = await c.newPage();
p.on("pageerror", (e) => console.log("ERROR", e.message));
p.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600)));
await p.goto((process.env.BASE_URL ?? "http://localhost:4173") + path, { waitUntil: "load" });
if (motion === "motion") await p.mouse.move(w * 0.5, 20);
if (mode === "full") {
  await p.evaluate(async () => {
    document.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); }
    window.scrollTo(0, 0);
  });
}
if (mode.startsWith("y=")) await p.evaluate((y) => window.scrollTo(0, y), +mode.slice(2));
await p.waitForTimeout(+wait);
await p.screenshot({ path: out, fullPage: mode === "full" });
console.log(await p.evaluate(() => ({ ...document.querySelector("[data-hero]")?.dataset, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, h: document.body.scrollHeight })));
await b.close();

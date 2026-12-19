// One page at every size that is checked by hand: node scripts/sizes.mjs <folder> <path> [scrollY]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const [out, path = "/", y = "0", only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const SIZES = [[1920, 1080], [1440, 900], [1366, 768], [1024, 768], [768, 1024], [390, 844], [375, 812]].filter(([w]) => !only || only.split(",").includes(String(w)));
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
for (const [width, height] of SIZES) {
  const phone = width < 800;
  const c = await b.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 1.5 : 1 });
  const p = await c.newPage();
  p.on("pageerror", (e) => console.log("ERROR", width, e.message));
  await p.goto((process.env.BASE_URL ?? "http://localhost:4173") + path);
  if (phone) await p.touchscreen.tap(width - 4, height / 2); else await p.mouse.move(8, 300);
  await p.evaluate((v) => window.scrollTo({ top: Number(v), behavior: "instant" }), y);
  if (await p.$("[data-hero]")) await (await p.waitForSelector('[data-live="true"]', { timeout: 20000 })).dispose();
  await p.waitForTimeout(Number(process.env.WAIT ?? 8500));
  await p.screenshot({ path: `${out}/${width}.png` });
  const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over) console.log(`${path} ${width}: wider than the screen by ${over}px`);
  await c.close();
}
await b.close();

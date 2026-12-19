// Captures every public route of the built site at a set of viewports, plus the
// live bubble universe. Output stays in docs/ (git-ignored).
// Usage: npm run build && npm run preview, then: node scripts/capture.mjs <folder> [quick]
import { chromium } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";

const BASE = process.env.BASE_URL ?? "http://localhost:4173";
const OUT = `docs/screenshots/${process.argv[2] ?? "current"}`;
const quick = process.argv[3] === "quick";
const SIZES = quick ? [[1440, 900], [390, 844]] : [[1920, 1080], [1440, 900], [1280, 800], [1024, 768], [768, 1024], [430, 932], [390, 844], [360, 800]];
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const routes = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const problems = [];
for (const [width, height] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => problems.push(`${page.url()} ${e.message}`));
  for (const route of routes) {
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 0) problems.push(`${route} @${width}: overflow ${overflow}px`);
    const name = route === "/" ? "home" : route.slice(1).replace(/\//g, "-");
    const full = width === 1440 || width === 390;
    if (full) {
      await page.locator("img").evaluateAll(async (images) => {
        images.forEach((img) => { img.loading = "eager"; });
        await Promise.all(images.map((img) => img.decode().catch(() => {})));
      });
      // Walk down the page so anything that reveals on scroll is shown.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 200));
      });
    }
    await page.screenshot({ path: `${OUT}/${name}-${width}x${height}.jpg`, type: "jpeg", quality: 72, fullPage: full });
  }
  await ctx.close();
}
// The live scene, with motion allowed.
for (const [label, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?quality=${label === "desktop" ? "high" : "low"}`, { waitUntil: "load" });
  await page.mouse.move(width / 2, height / 2);
  await page.waitForTimeout(9000);
  await page.screenshot({ path: `${OUT}/universe-live-${label}.png` });
  await ctx.close();
}
await browser.close();
console.log(`${routes.length} routes × ${SIZES.length} sizes →`, OUT);
console.log(problems.length ? problems.join("\n") : "no page errors, no horizontal overflow");

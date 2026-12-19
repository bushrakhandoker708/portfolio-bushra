// Walks between pages many times and reports what is left in memory.
// npm run build && npm run preview, then: node scripts/memory.mjs [rounds]
import { chromium } from "@playwright/test";
const rounds = Number(process.argv[2] ?? 8);
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--js-flags=--expose-gc"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let lost = 0;
page.on("console", (m) => { if (/too many active webgl/i.test(m.text())) lost += 1; });
page.on("pageerror", (e) => console.log("ERROR", e.message));
// Let go of the element afterwards: a handle that is kept keeps the whole old page alive.
const live = async () => (await page.waitForSelector('[data-live="true"]')).dispose();
const cdp = await page.context().newCDPSession(page);
await page.goto(process.env.BASE_URL ?? "http://localhost:4173/");
await page.mouse.move(5, 300);
await live();
const read = async (label) => {
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.send("HeapProfiler.collectGarbage");
  const { metrics } = await cdp.send("Performance.getMetrics");
  const g = (n) => metrics.find((m) => m.name === n).value;
  console.log(label, `heap ${(g("JSHeapUsedSize") / 1048576).toFixed(1)} MB, nodes ${g("Nodes")}, listeners ${g("JSEventListeners")}, canvases ${await page.locator("canvas").count()}`);
};
await cdp.send("Performance.enable");
await read("start  ");
const nav = page.getByRole("navigation", { name: /main|primary/i }).first();
for (let i = 1; i <= rounds; i += 1) {
  for (const name of ["Projects", "Research", "Art"]) { await nav.getByRole("link", { name, exact: true }).click(); await page.waitForTimeout(1500); }
  await page.locator(".site-header__name").click();
  await live();
  await page.waitForTimeout(800);
  if (i <= 2 || i % 3 === 0 || i === rounds) await read(`round ${i}`);
}
console.log("contexts dropped by the browser:", lost);
await browser.close();

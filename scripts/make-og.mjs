// Pictures shown when a page is shared: public/og/<name>.jpg, 1200 × 630.
// Needs the built site running: npm run build && npm run preview, then node scripts/make-og.mjs
import { chromium } from "@playwright/test";
import { mkdir, readdir } from "node:fs/promises";
const BASE = process.env.BASE_URL ?? "http://localhost:4173";
const assets = await readdir("dist/assets");
const file = (re) => `/assets/${assets.find((f) => re.test(f))}`;
const still = (n) => file(new RegExp(`^${n}-still-.*webp$`));
// Ground and ink follow each page's world (src/styles/worlds.css).
const NIGHT = ["#14140f", "#eadfcb"]; // one ground for every card, like the site itself
const CARDS = {
  thinking: ["How I think", "Three results that looked better than they were", ""],
  studybuddy: ["StudyBuddy", "Study sessions, habits and a grapher for surfaces", still("study")],
  hexalock: ["HEXALOCK", "Work a six-compartment parcel locker in your browser", still("locker")],
  bushal: ["Bushal", "Two shoppers, one last item, one transaction", still("shop")],
};
await mkdir("public/og", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${BASE}/overview`);
for (const [name, [title, line, picture, mode]] of Object.entries(CARDS)) {
  await page.evaluate(async ([title, line, picture, mode, [ground, ink]]) => {
    document.body.innerHTML = `<div style="position:fixed;inset:0;background:${ground};overflow:hidden;color:${ink}">
      ${picture ? `<img src="${picture}" style="position:absolute;${mode ? "inset:0;width:100%;height:100%;object-fit:cover;object-position:100% 50%" : "right:-70px;top:60px;width:840px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 30%),linear-gradient(transparent,#000 22%,#000 78%,transparent);-webkit-mask-composite:source-in"}">` : ""}
      <div style="position:absolute;left:64px;bottom:60px;width:${picture ? 600 : 980}px"><div style="font:400 ${picture ? (title.length > 10 ? 92 : 104) : 100}px/1 Bellefair,serif;text-transform:uppercase">${title}</div>
      <div style="font:400 29px/1.4 'Manrope Variable',Manrope,sans-serif;margin-top:24px;max-width:${picture ? 400 : 800}px;opacity:.86">${line}</div></div>
      ${mode ? "" : `<div style="position:absolute;left:64px;top:56px;font:400 28px Bellefair,serif">Bushra Khandoker</div>`}</div>`;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    await document.fonts.ready;
  }, [title, line, picture, mode, NIGHT]);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `public/og/${name}.jpg`, type: "jpeg", quality: 84 });
}
await browser.close();
// The homepage and the pages with a scene of their own are shown as they are.
const real = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--force_high_performance_gpu", "--ignore-gpu-blocklist"] });
const own = await real.newPage({ viewport: { width: 1200, height: 630 } });
for (const [name, path, ready, hide] of [["home", "/", '[data-all="yes"]', ".hint"], ["relevia", "/research/relevia", '[data-park="live"]', ".bar, .title .doors, .title .meta, .seal span"], ["phycode", "/projects/phycode", ".orbits", ".bar, .title .doors, .ask, .program"], ["wayletter", "/projects/wayletter", ".tale[data-live]", ".bar, .title .doors, .intro-text"], ["diffusion", "/research/diffusion", ".scene[data-live]", ".bar, .title .doors, .title .meta, .title .try, [data-hold]"]]) {
  await own.goto(`${BASE}${path}`); await own.waitForSelector(ready); await own.addStyleTag({ content: `${hide} { visibility: hidden; }` }); await own.waitForTimeout(5000);
  await own.screenshot({ path: `public/og/${name}.jpg`, type: "jpeg", quality: 84 });
}
await real.close();

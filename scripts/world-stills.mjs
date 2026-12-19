// Photographs each world of the homepage in its glass, for the Projects page.
// Run with the built site served on 4173:  node scripts/world-stills.mjs
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const OUT = "src/assets/worlds/";
const IDS = ["relevia", "diffusion", "hexalock", "studybuddy", "bushal", "wayletter", "atelier", "journey"];
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--force_high_performance_gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.5 });
await page.goto("http://localhost:4173/");
await page.waitForSelector('[data-all="yes"]', { timeout: 60000 });
await page.addStyleTag({ content: "body > *:not(.sky):not(#gates), .top, main, #gates span, .list { } #gates span { display: none !important; }" });
for (const id of IDS) {
  await page.evaluate((k) => document.querySelector(`[data-stop="${k}"]`).click(), id);
  await page.waitForTimeout(5200);
  const box = await page.evaluate((k) => {
    for (const e of document.querySelectorAll("main, .top, aside, nav")) e.style.opacity = e.contains(document.querySelector("#gates")) || e.querySelector(".sky") ? "" : "0";
    const r = document.querySelector(`#gates a[data-id="${k}"]`).getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 };
  }, id);
  const half = Math.min(box.r * 1.12, 498);
  const clip = { x: Math.max(0, box.x - half), y: Math.max(0, box.y - half), width: half * 2, height: half * 2 };
  if (process.env.LOOK) console.log(id, box);
  const shot = await page.screenshot({ clip });
  const { width, height } = await sharp(shot).metadata();
  const size = Math.min(width, height);
  const out = sharp(shot).extract({ left: 0, top: 0, width: size, height: size });
  await out.clone().resize(960, 960).webp({ quality: 82 }).toFile(`${OUT}${id}.webp`);
  await out.clone().resize(520, 520).webp({ quality: 80 }).toFile(`${OUT}${id}-sm.webp`);
}
await browser.close();

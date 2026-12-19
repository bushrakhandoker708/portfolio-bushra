// The still shown before the live glass, and wherever WebGL is missing. Needs the built site running:
// node scripts/credential-still.mjs inria-scikit-learn
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";

const [id, from = "http://localhost:4173"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
await page.goto(`${from}/overview#${id}`);
await page.waitForSelector(`#${id} .stage[data-live="true"]`);
await page.addStyleTag({ content: "*, *::before, *::after { visibility: hidden !important; background: transparent !important; } .stage__live canvas { visibility: visible !important; }" });
await page.mouse.move(2, 2);
await page.waitForTimeout(1500);
await page.locator(`#${id} canvas`).screenshot({ path: "still.tmp.png", omitBackground: true });
await browser.close();
execFileSync("python", ["-c", `import os; from PIL import Image; i = Image.open('still.tmp.png'); print(i.size, i.mode); i.save('src/assets/credentials/${id}.still.webp', quality=90); i.close(); os.remove('still.tmp.png')`], { stdio: "inherit" });

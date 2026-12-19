// node scripts/phone.mjs <out.png> [path] [scrollY]: a phone-sized picture after the first touch.
import { chromium } from "@playwright/test";
const [out, path = "/", y = "0"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await c.newPage();
p.on("pageerror", (e) => console.log("ERROR", e.message));
await p.goto(`http://localhost:4173${path}`);
await p.waitForTimeout(1000);
await p.screenshot({ path: out.replace(".png", "-still.png") });
await p.touchscreen.tap(380, 70);
await p.evaluate((v) => window.scrollTo(0, v), Number(y));
await p.waitForTimeout(6000);
await p.screenshot({ path: out });
await b.close();

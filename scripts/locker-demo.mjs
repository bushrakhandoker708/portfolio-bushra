// node scripts/locker-demo.mjs <folder>: works the HEXALOCK model and saves a picture of each stage.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
p.on("pageerror", (e) => console.log("ERROR", e.message));
await p.goto("http://localhost:4173/projects/hexalock");
await p.waitForSelector('.stage[data-live="true"]');
await p.locator("#try").scrollIntoViewIfNeeded();
await p.evaluate(() => window.scrollTo(0, 420));
const press = (n) => p.locator("#try").getByRole("button", { name: n }).first().click();
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
await press("Store a parcel");
await press(/Compartment 5/);
await p.waitForTimeout(350); await shot("1-opening");
await p.waitForTimeout(1200); await shot("2-open");
await press("Place parcel and close");
await p.waitForTimeout(450); await shot("3-placing");
await p.waitForTimeout(2200); await shot("4-stored");
await press("Collect a parcel");
for (const d of "204816") { await p.locator(".locker__keys").getByRole("button", { name: d, exact: true }).click(); }
await shot("5-pin");
await press("OK");
await p.waitForTimeout(1600); await shot("6-collect");
await press("Jam the door"); await p.waitForTimeout(1200); await shot("7-jam");
await b.close();

// The printable CV: node scripts/make-cv.mjs
import { chromium } from "@playwright/test"; import { pathToFileURL } from "node:url";
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage(); await p.goto(pathToFileURL("academic-cv.html").href); await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: "public/cv/Bushra-Khandoker-CV.pdf", format: "A4", printBackground: true, preferCSSPageSize: true }); await b.close();

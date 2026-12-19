// Visits every page of the built site, follows every internal link, checks every anchor and
// file, and asks every outside address. (scripts/check-universe.mjs tries the bubbles.) node scripts/check-links.mjs
import { chromium } from "@playwright/test";
const base = process.env.BASE_URL ?? "http://localhost:4173";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const queue = ["/"];
const seen = new Map();
const files = new Set();
const outside = new Set();
const bad = [];
const anchors = [];
while (queue.length) {
  const path = queue.shift();
  if (seen.has(path)) continue;
  const res = await p.goto(base + path, { waitUntil: "load" });
  await p.waitForTimeout(350);
  const info = await p.evaluate(() => ({ h1: document.querySelector("h1")?.textContent ?? "", ids: [...document.querySelectorAll("[id]")].map((e) => e.id).concat([...document.querySelectorAll("#gates a")].map((a) => a.dataset.id)), links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")) }));
  seen.set(path, new Set(info.ids));
  if (res.status() !== 200 || !info.h1) bad.push(`${path}: status ${res.status()}, heading "${info.h1}"`);
  for (const href of info.links) {
    const u = new URL(href, base + path);
    if (u.origin !== base) { if (u.protocol.startsWith("http")) outside.add(u.href); continue; }
    if (u.hash) anchors.push([path, u.pathname, u.hash.slice(1)]);
    if (/\.[a-z0-9]{2,5}$/i.test(u.pathname)) files.add(u.pathname); else if (!seen.has(u.pathname)) queue.push(u.pathname);
  }
}
for (const [from, to, id] of anchors) if (!seen.get(to)?.has(id)) bad.push(`${from} links to ${to}#${id}, which is not there`);
for (const f of files) { const r = await p.request.get(base + f); if (!r.ok()) bad.push(`${f}: status ${r.status()}`); }
console.log(`${seen.size} pages, ${files.size} files, ${anchors.length} anchor links, ${outside.size} outside addresses`);

/* Addresses on other sites. Some refuse automated visits, so a refusal is listed and not counted as broken. */
for (const u of outside) { const r = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(15000) }).catch((e) => ({ status: e.name })); if (r.status === 404 || r.status === 410) bad.push(`${u}: status ${r.status}`); else if (r.status !== 200) console.log(`${u}: ${r.status}`); }
if (process.argv.includes("--list")) console.log([...outside].sort().join("\n"));
console.log(bad.length ? `PROBLEMS\n${[...new Set(bad)].join("\n")}` : "No broken links", errors.length ? `page errors: ${errors}` : "");
await b.close();
process.exitCode = bad.length ? 1 : 0;

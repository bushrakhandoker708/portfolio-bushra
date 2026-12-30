import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ROUTES = [
  "/",
  "/research",
  "/research/relevia",
  "/research/diffusion",
  "/research/brfss",
  "/overview",
  "/thinking",
  "/journey",
  "/contact",
  "/projects/wine-quality",
  "/projects",
  "/projects/wayletter",
  "/projects/phycode",
  "/projects/studybuddy",
  "/projects/hexalock",
  "/projects/bushal",
  "/projects/relevia-app",
  "/about",
  "/cv",
  "/archive",
];

/** Collect console errors and page errors (including React hydration errors). */
function watchErrors(page) {
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

for (const route of ROUTES) {
  test.describe(route, () => {
    test("loads directly, hydrates without errors and has route-specific metadata", async ({ page }) => {
      const errors = watchErrors(page);
      const res = await page.goto(route);
      expect(res.status()).toBe(200);
      // Content is present in the static HTML, before any JavaScript runs.
      const html = await res.text();
      expect(html).toContain("<h1");
      expect(html).toMatch(/<link rel="canonical" href="https:\/\/[^"]+"/);
      expect(html).toContain('<script type="application/ld+json" id="ld-json">');
      await page.waitForLoadState("networkidle");
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.title()).not.toBe("");
      expect(errors).toEqual([]);
    });

    test("has no detectable WCAG A/AA violations", async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const summary = results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target}`);
      expect(summary).toEqual([]);
    });

    test("does not scroll horizontally", async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}

test("unknown URLs return 404 with the not-found page", async ({ page }) => {
  const errors = watchErrors(page);
  const res = await page.goto("/no-such-page");
  expect(res.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/does not exist/);
  await page.waitForLoadState("networkidle");
  // The browser logs the document's own (intended) 404 status; anything else is a real error.
  expect(errors.filter((e) => !/status of 404/.test(e))).toEqual([]);
});

test("old routes redirect permanently", async ({ request }) => {
  for (const [from, to] of [
    ["/my-works", "/projects"],
    ["/my-story", "/about"],
    ["/ml-lab", "/projects"],
    ["/ml-lab/wine-quality", "/projects/wine-quality"],
  ]) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(res.headers().location).toBe(to);
  }
});

test("sitemap lists every route and robots points to it", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const r of ROUTES) expect(sitemap).toContain(`${r === "/" ? "/" : r}</loc>`);
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
});

test("every internal link resolves", async ({ page, request }) => {
  test.setTimeout(90_000);
  const seen = new Set();
  for (const route of ROUTES) {
    await page.goto(route);
    const hrefs = await page.$$eval("a[href^='/']", (as) => as.map((a) => a.getAttribute("href")));
    for (const h of hrefs) seen.add(h.split("#")[0] || "/");
  }
  const broken = [];
  for (const href of seen) {
    const res = await request.get(href);
    if (res.status() !== 200) broken.push(`${href} → ${res.status()}`);
  }
  expect(broken).toEqual([]);
});

for (const [route, name, target] of [["/research/brfss", "Skip to content", "main"], ["/research/diffusion", "Skip to the study", "summary"], ["/projects/wayletter", "Skip to the project", "summary"], ["/projects/phycode", "Skip to the project", "summary"]]) test(`skip link moves focus to the main content on ${route}`, async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard test runs on desktop");
  await page.goto(route);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`#${target}$`));
  await expect.poll(() => page.evaluate((id) => Math.abs(document.getElementById(id).getBoundingClientRect().top) < 140, target)).toBe(true);
});

test("client-side navigation updates title and canonical", async ({ page, isMobile }) => {
  await page.goto("/overview");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Research" }).click();
  await expect(page).toHaveURL(/\/research$/);
  await expect(page).toHaveTitle("Research · Bushra Khandoker");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/research$/);
});

test("mobile menu opens, closes with Escape and returns focus", async ({ page, isMobile }) => {
  test.skip(!isMobile, "menu button only exists on small screens");
  await page.goto("/overview");
  const button = page.locator(".menu-button"); // reads "Menu", then "Close"
  await button.click();
  await expect(button).toHaveText("Close");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
  await expect(button).toBeFocused();
});

test("the homepage menu on a phone keeps the overview and CV in reach", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the compact menu is for phones");
  await page.goto("/");
  const main = page.getByRole("navigation", { name: "Main" });
  // The bar holds the monogram and the menu; the CV is also under the introduction.
  await expect(page.locator(".hero").getByRole("link", { name: "View CV" })).toHaveAttribute("href", "/cv");
  await main.getByText("Menu", { exact: true }).tap();
  await expect(main.getByRole("link", { name: "Academic overview" })).toBeVisible();
  await expect(main.getByRole("link", { name: "CV", exact: true })).toBeVisible();
  await expect(main.getByRole("link", { name: "Contact" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(main.getByRole("link", { name: "Contact" })).toBeHidden();
  await main.getByText("Menu", { exact: true }).tap();
  await main.getByRole("link", { name: "Projects" }).tap();
  await expect(page).toHaveURL(/\/projects$/);
});

test("each main project shows its world, its description and passes the accessibility check", async ({ page }) => {
  await page.goto("/projects");
  const rows = page.locator("#featured-projects li");
  await expect(rows).toHaveCount(6);
  for (const row of await rows.all()) {
    await row.scrollIntoViewIfNeeded();
    await expect(row.locator(".drift__more")).toBeVisible();
    await expect(row.locator("h2")).toBeVisible();
    await expect.poll(() => row.locator("img").evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  }
  const accessibility = await new AxeBuilder({ page })
    .include("#featured-projects")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(accessibility.violations.map((violation) => violation.id)).toEqual([]);
});

test("main projects open from the keyboard", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard interaction runs on desktop");
  await page.goto("/projects");
  const link = page.locator("#featured-projects a").first();
  const target = new URL(await link.getAttribute("href"), page.url()).href;
  await page.keyboard.press("Tab");
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(target);
});

test("one tap opens a main project on a phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "touch interaction runs on mobile");
  await page.goto("/projects");
  for (const index of [0, 3]) {
    const link = page.locator("#featured-projects a").nth(index);
    const target = new URL(await link.getAttribute("href"), page.url()).href;
    await link.tap();
    await expect(page).toHaveURL(target);
    await page.goto("/projects");
  }
});

test("pages outside the homepage do not request the bubble universe", async ({ page }) => {
  const scripts = [];
  page.on("request", (r) => r.resourceType() === "script" && scripts.push(r.url()));
  for (const r of ROUTES.filter((route) => route !== "/")) {
    await page.goto(r);
    await page.waitForLoadState("networkidle");
  }
  expect(scripts.filter((u) => /\/universe-/.test(u))).toEqual([]);
});

test("reduced motion gives the homepage and the park as still pictures", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "still");
  await page.goto("/research/relevia");
  await page.waitForTimeout(2500);
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("links between the app and the two separate pages work, and Back, Forward and refresh with them", async ({ page, isMobile }) => {
  await page.goto("/research");
  await page.waitForLoadState("networkidle");
  await page.locator('main a[href="/research/relevia"]').first().click();
  await expect(page).toHaveURL(/\/research\/relevia$/);
  await expect(page.locator("h1")).toHaveText("Relevia");
  await page.reload();
  await expect(page.locator("#summary")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveTitle("Research · Bushra Khandoker");
  await page.goForward();
  await expect(page.locator("h1")).toHaveText("Relevia");
  await page.locator(".bar .trail").getByRole("link", { name: "Universe" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("h1")).toHaveText("Bushra Khandoker");
  const main = page.getByRole("navigation", { name: "Main" });
  if (isMobile) await main.getByText("Menu", { exact: true }).tap();
  await main.getByRole("link", { name: "Research" }).click();
  await expect(page).toHaveTitle("Research · Bushra Khandoker");
});

test("a deep link opens its chapter, also after a refresh", async ({ page }) => {
  for (const again of [false, true]) {
    if (again) await page.reload(); else await page.goto("/research/relevia#safety");
    await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById("safety").getBoundingClientRect().top))).toBeLessThan(120);
  }
});

test("nothing on the two new pages points at a prototype", async ({ request }) => {
  for (const r of ["/", "/research/relevia"]) {
    const html = await (await request.get(r)).text();
    expect(html).not.toMatch(/prototypes\/|localhost|noindex/);
    for (const [, js] of html.matchAll(/src="(\/assets\/[^"]+\.js)"/g)) expect(await (await request.get(js)).text()).not.toMatch(/prototypes\/|localhost:/);
  }
});

test("overview and portfolio switch both ways", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("navigation", { name: "Main" }).getByText("Menu", { exact: true }).tap(); // on a phone it is in the menu
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /overview/i }).click();
  await expect(page).toHaveURL(/\/overview$/);
  await page.locator("header").getByRole("link", { name: /portfolio/i }).first().click();
  await expect(page).toHaveURL(/\/$/);
});

test("the locker stores a parcel and returns it", async ({ page }) => {
  await page.goto("/projects/hexalock#try");
  await page.waitForLoadState("networkidle"); // a click before the script arrives has nothing to act on
  const sim = page.locator("#try");
  await sim.getByRole("button", { name: "Store a parcel" }).click();
  await expect(sim).toContainText("Pick an empty compartment");
  await sim.getByRole("button", { name: /^(Compartment )?1/ }).first().click();
  await expect(sim).toContainText("Put the parcel inside");
});

test("gallery pictures open in a viewer and close with Escape", async ({ page }) => {
  await page.goto("/projects/studybuddy");
  await page.waitForLoadState("networkidle"); // a click before the script arrives has nothing to act on
  const picture = page.locator(".project-gallery__image").first();
  await picture.scrollIntoViewIfNeeded();
  await picture.click();
  const viewer = page.getByRole("dialog", { name: "Image viewer" });
  await expect(viewer).toBeVisible();
  const first = await viewer.locator("img").getAttribute("src");
  await page.keyboard.press("ArrowRight");
  await expect(viewer.locator("img")).not.toHaveAttribute("src", first);
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(page.locator(".project-gallery__image").nth(1)).toBeFocused(); // the picture last viewed
});

test("nothing stays hidden after jumping to the end of a page", async ({ page }) => {
  for (const route of ["/", "/research/brfss", "/projects"]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    await expect(page.locator("[data-waiting]")).toHaveCount(0);
  }
});

test("the contact form explains what is missing and reports a failed send", async ({ page }) => {
  await page.route("**/api/contact", (route) => route.fulfill({ status: 500, json: { error: "down" } }));
  await page.goto("/contact");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator("form :invalid, form [aria-invalid=true]").first()).toBeAttached();
  await page.getByLabel("Your email address").fill("visitor@example.com");
  await page.getByLabel("Message").fill("A test message that never leaves this browser.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  const draft = new URL(await page.getByRole("link", { name: "Open it in your email app" }).getAttribute("href"));
  expect(draft.protocol).toBe("mailto:");
  expect(draft.searchParams.get("body")).toContain("A test message that never leaves this browser.");
});

test("the WayLetter buttons stay clear of the phone on upright screens", async ({ page }) => {
  for (const [width, height] of [[320, 568], [360, 640], [375, 667], [393, 754], [390, 844], [412, 915], [768, 1024]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/projects/wayletter");
    await page.waitForSelector(".tale[data-live]");
    await page.evaluate(() => document.fonts.ready);
    const gap = () => page.evaluate(() => document.querySelector(".stage-flat .phone").getBoundingClientRect().top - Math.max(...[...document.querySelectorAll(".tale .title a")].map((a) => a.getBoundingClientRect().bottom)));
    await expect.poll(gap, { message: `${width}x${height}` }).toBeGreaterThan(12);
  }
});

test("the credential can be inspected, verified and downloaded", async ({ page, request }) => {
  await page.goto("/overview#inria-scikit-learn");
  const badge = page.locator("#inria-scikit-learn");
  await expect(badge.getByRole("link", { name: "Verify authenticity" })).toHaveAttribute("href", /^https:\/\/openbadgefactory\.com\/validator\?id=/);
  await expect(badge.getByRole("link", { name: "View credential" })).toHaveAttribute("href", /^https:\/\/openbadgefactory\.com\/obv3\/credentials\//);
  const pdf = await request.get(await badge.getByRole("link", { name: "Download PDF" }).getAttribute("href"));
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  const opener = badge.getByRole("button", { name: "Look closer" });
  await opener.focus();
  await page.keyboard.press("Enter");
  const view = page.getByRole("dialog", { name: /scikit-learn/ });
  await expect(view).toBeVisible();
  await view.getByRole("button", { name: "Turn right" }).click();
  expect((await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa"]).analyze()).violations).toEqual([]);
  expect(await page.locator("canvas").count()).toBeLessThan(2); // one WebGL context at a time
  await page.keyboard.press("Escape");
  await expect(view).toHaveCount(0);
  await expect(opener).toBeFocused();
  await badge.getByText("What the course covers").click();
  await badge.getByRole("button", { name: "Cross-validation" }).click();
  await expect(badge).toContainText("Nested cross-validation");
});

test("the journey shows the badge with a way to verify it", async ({ page }) => {
  await page.goto("/journey");
  await page.getByRole("button", { name: /Inria badge/ }).press("Enter");
  await expect(page.locator(".journey__detail")).toContainText("19 December 2026");
  await expect(page.locator(".journey__detail").getByRole("link", { name: "Verify authenticity" })).toBeVisible();
});

test("the CV is a PDF at a stable address", async ({ request }) => {
  const res = await request.get("/cv/Bushra-Khandoker-CV.pdf");
  expect(res.status()).toBe(200);
  expect((await res.body()).subarray(0, 4).toString()).toBe("%PDF");
});

test("the two ways of reducing stock end differently", async ({ page }) => {
  await page.goto("/projects/bushal#try");
  await page.waitForLoadState("networkidle"); // a click before the script arrives has nothing to act on
  const sim = page.locator("#try");
  await sim.getByRole("button", { name: "Check now, reduce later" }).click();
  await expect(sim).toContainText("Two people have bought one item", { timeout: 9000 });
  await expect(sim.locator(".race__stock")).toContainText("−1");
  await sim.getByRole("button", { name: "Lock, check and reduce together" }).click();
  await expect(sim).toContainText("One order, one refusal", { timeout: 9000 });
  await expect(sim.locator(".race__stock")).toContainText("0");
});

test("an unchecked sentence never reaches the reader", async ({ page }) => {
  await page.goto("/projects/relevia-app#try");
  await page.waitForLoadState("networkidle"); // a click before the script arrives has nothing to act on
  const sim = page.locator("#try");
  await sim.getByRole("button", { name: "Checked sentences" }).click();
  const shown = sim.locator("dd[aria-live]");
  const seen = [];
  for (let i = 0; i < 30; i += 1) { seen.push(await shown.textContent()); await page.waitForTimeout(220); }
  await expect(sim).toContainText("never reached the screen", { timeout: 9000 });
  expect(seen.join(" ")).not.toContain("0000");
});

test("the grapher explains a mistake and recovers", async ({ page }) => {
  await page.goto("/projects/studybuddy#try");
  await page.waitForLoadState("networkidle"); // a click before the script arrives has nothing to act on
  const field = page.locator("#try").getByLabel("z =");
  await field.fill("sin(x");
  await expect(page.locator("#try")).toContainText("bracket is not closed");
  await field.fill("x*y");
  await expect(field).toHaveAttribute("aria-invalid", "false");
});

test("project models are released when far away, and each has a described still", async ({ page }) => {
  await page.goto("/projects");
  await page.mouse.move(300, 300);
  for (const y of [0, 2000, 4000, 0]) {
    await page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y);
    await page.waitForTimeout(900);
    expect(await page.locator(".stage canvas").count()).toBeLessThanOrEqual(2);
  }
  for (const img of await page.locator(".stage > img").all()) await expect(img).toHaveAttribute("alt", /.{20,}/);
});

test("PhyCode: the search, the rover and the repaired code respond", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/phycode");
  for (let i = 0; i < 10; i++) await page.locator("[data-middle]").click();
  await expect(page.locator('[data-lab="escape"] [data-says]')).toContainText("Found in 10 launches. 11.20 km/s");
  await page.locator("#move").fill("0");
  await expect(page.locator('[data-energy="bfs"]')).toHaveText("0");
  await page.locator("[data-drive]").click();
  await expect(page.locator('[data-energy="bfs"]')).toHaveText("126");
  await expect(page.locator('[data-energy="dijkstra"]')).toHaveText("93");
  await expect(page.locator('[data-times="p"]')).toContainText("2 times");
  await page.locator("[data-fix]").click();
  await expect(page.locator('[data-times="p"]')).toContainText("4 times");
});

test("PhyCode: the classifier is fetched only when asked, and reads three languages", async ({ page }) => {
  const asked = []; page.on("request", (r) => asked.push(r.url()));
  await page.goto("/projects/phycode");
  await page.waitForLoadState("networkidle");
  expect(asked.filter((u) => /phi-diagnose|youtube/.test(u))).toEqual([]);
  await page.locator("[data-read]").click();
  await expect(page.locator("p[data-from]")).toContainText("Worked out here");
  for (const id of ["bn", "banglish", "en"]) { await page.locator(`[data-say="${id}"]`).click(); await expect(page.locator("[data-step]")).toHaveText("Look at the energy"); }
  await page.locator('[data-say="other"]').click();
  await expect(page.locator("[data-step]")).toHaveText("Which end moves");
  await page.locator("#own").fill("idk");
  await expect(page.locator("[data-step]")).toHaveText("Ask one question");
});

test("PhyCode leads the projects with three ways in", async ({ page }) => {
  await page.goto("/projects");
  const box = page.locator("#phycode");
  await expect(box.getByRole("link", { name: "Launch PhyCode" })).toHaveAttribute("href", "https://phy-code.vercel.app/");
  await expect(box.getByRole("link", { name: "View source code" })).toHaveAttribute("href", /github\.com\/bushrakhandoker708\/PhyCode/);
  await box.getByRole("link", { name: "Explore case study" }).click();
  await expect(page).toHaveURL(/\/projects\/phycode$/);
  await expect(page.locator("h1")).toHaveText("PhyCode");
});

test("the opening keeps its order, fits the width and scrolls with its worlds", async ({ page }) => {
  await page.goto("/");
  const y = (s) => page.locator(s).first().evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
  const [place, name, claim, ways] = [await y(".place"), await y("h1"), await y(".claim"), await y(".first")];
  expect(place).toBeLessThan(name); expect(name).toBeLessThan(claim); expect(claim).toBeLessThan(ways);
  const surname = await page.locator("h1 span").last().boundingBox(); const wide = page.viewportSize().width;
  expect(surname.x).toBeGreaterThanOrEqual(12); expect(surname.x + surname.width).toBeLessThanOrEqual(wide - 12);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(wide);
});

test("the phone menu fills the screen, holds the page still and closes", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phones only");
  await page.goto("/"); const main = page.getByRole("navigation", { name: "Main" }); const { width, height } = page.viewportSize();
  await main.getByText("Menu", { exact: true }).tap();
  const sheet = await page.locator(".more > div").boundingBox(); expect(sheet.width).toBeGreaterThanOrEqual(width - 1); expect(sheet.height).toBeGreaterThanOrEqual(height - 1);
  for (const name of ["Research", "Projects", "Academic overview", "About", "CV", "Contact", "GitHub"]) { const link = main.getByRole("link", { name, exact: true }); await expect(link).toBeVisible(); const r = await link.boundingBox(); expect(r.x + r.width).toBeLessThanOrEqual(width); }
  await expect(page.locator("main")).toHaveAttribute("inert", "");
  await main.getByText("Close", { exact: true }).tap(); await expect(page.locator("main")).not.toHaveAttribute("inert", "");
});

test("the questions lead to the work, and a result never stands without its conditions", async ({ page }) => {
  await page.goto("/"); const asking = page.locator(".asking");
  await expect(asking.getByRole("heading", { level: 3 })).toHaveCount(3); await expect(asking.locator("svg")).toHaveCount(3);
  await expect(asking.locator("circle.right").first()).toBeAttached(); expect(await asking.locator('[data-figure="cases"] circle').count()).toBe(150); expect(await asking.locator('[data-figure="cases"] .right').count()).toBe(89);
  const leg = page.locator('.leg[data-leg="phycode"] .found'); await expect(leg).toContainText("90.8%"); await expect(leg).toContainText("65.3%");
  const pilot = page.locator('.leg[data-leg="relevia"] .found'); await expect(pilot).toContainText("eight synthetic scenarios"); await expect(pilot).toContainText("includes zero");
});

test("PhyCode is one of the homepage's worlds and leads to its case study", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('#gates a[data-id="phycode"]')).toHaveAttribute("href", "/projects/phycode");
  await expect(page.locator('.leg[data-leg="phycode"] a[href="/projects/phycode"]')).toHaveCount(1);
  await expect(page.locator(".rail [data-stop]")).toHaveCount(await page.locator("#gates a").count() + 1); // each world, and the way on
});

test("the crystals behind the art page can be played with, and never get in the way of the page", async ({ page, isMobile }) => {
  await page.goto("/archive"); await page.evaluate(() => window.scrollTo(0, 60)); // on a phone they arrive with the first scroll
  await page.waitForSelector('.cosmos .crystals[data-on="yes"]', { state: "attached", timeout: 20000 });
  if (!isMobile) { // a visitor finds one by moving about: the pointer changes over it
    const state = () => page.evaluate(() => document.documentElement.dataset.crystal ?? "");
    await page.locator("#crystals").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(1200);
    let found = null;
    for (let y = 120; y < 860 && !found; y += 50) for (let x = 40; x < 1400 && !found; x += 50) { await page.mouse.move(x, y); await page.waitForTimeout(20); if (await state() === "over") found = [x, y]; }
    expect(found).not.toBeNull();
    await page.mouse.down(); await expect.poll(state).toBe("held"); await page.mouse.up(); await expect.poll(state).not.toBe("held");
  }
  await page.getByRole("button", { name: "Tap them all" }).click();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.locator(".lead-work .hung").click(); await expect(page.locator("dialog[open]")).toBeVisible(); await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Pause the crystals" }).click(); await expect(page.getByRole("button", { name: "Let the crystals move" })).toBeVisible();
});

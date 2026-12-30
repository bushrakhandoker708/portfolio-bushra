import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { page as relevia } from "./src/relevia/page.js";
import { page as diffusion } from "./src/diffusion/page.js";
import { page as wayletter } from "./src/wayletter/page.js";
import { page as phycode } from "./src/phycode/page.js";
import react from "@vitejs/plugin-react";
import contact from "./server/contact.js";
import { loadMailEnv } from "./scripts/load-mail-env.mjs";

loadMailEnv();

export default defineConfig({
  plugins: [react(), {
    name: "local-contact-api",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split("?")[0] === "/api/contact") return void contact(req, res);
        next();
      });
    },
  }, {
    // Five pages are documents of their own: the homepage, two studies, WayLetter and PhyCode. Their words and
    // figures are written into its HTML here, so they need no script. scripts/prerender.mjs puts them in place.
    name: "own-pages",
    transformIndexHtml: { order: "pre", handler: (html) => html.replace("<!--relevia-->", relevia).replace("<!--diffusion-->", diffusion).replace("<!--wayletter-->", wayletter).replace("<!--phycode-->", phycode) },
    generateBundle(options) { if (options.dir?.endsWith("dist")) for (const id of ["relevia", "diffusion"]) this.emitFile({ type: "asset", fileName: `research/${id}/manifest.json`, source: readFileSync(`src/data/${id}/manifest.json`) }); },
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [path, query] = req.url.split("?"); const to = { "/": "/src/universe/index.html", "/research/relevia": "/src/relevia/index.html", "/research/relevia/manifest.json": "/src/data/relevia/manifest.json", "/research/diffusion": "/src/diffusion/index.html", "/research/diffusion/manifest.json": "/src/data/diffusion/manifest.json", "/projects/wayletter": "/src/wayletter/index.html", "/projects/phycode": "/src/phycode/index.html" }[path];
        if (to) req.url = query ? `${to}?${query}` : to;
        next();
      });
    },
  }],
  build: {
    rollupOptions: { input: { app: "index.html", universe: "src/universe/index.html", relevia: "src/relevia/index.html", diffusion: "src/diffusion/index.html", wayletter: "src/wayletter/index.html", phycode: "src/phycode/index.html" } },
    sourcemap: false,
    // The WebGL stack is only reached through a dynamic import in the archive
    // page, so Rollup keeps it in its own chunk. (A manualChunks rule here
    // pulled shared helpers into that chunk and made every page preload it.)
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/tests/setup.js"],
    include: ["src/**/*.test.{js,jsx}"],
    css: false,
  },
});

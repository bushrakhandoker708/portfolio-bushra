import { lazy } from "react";

/*
 * Every page is its own chunk. The homepage (src/universe) and two studies
 * (src/relevia, src/diffusion) are documents of their own and are not listed here. `preload` lets a link fetch
 * its page on hover or focus, so a transition never waits on the network after
 * the click.
 */
const page = (path, load) => {
  let started;
  const once = () => (started ??= load().catch((e) => { started = undefined; throw e; }));
  return { path, Component: lazy(once), preload: once };
};

export const routes = [
  page("overview", () => import("./pages/Overview")),
  page("research", () => import("./pages/Research")),
  page("research/brfss", () => import("./pages/BrfssCase")),
  page("projects/wine-quality", () => import("./pages/LabExperiment")),
  page("projects", () => import("./pages/Projects")),
  page("projects/:slug", () => import("./pages/ProjectCase")),
  page("thinking", () => import("./pages/Thinking")),
  page("journey", () => import("./pages/Journey")),
  page("about", () => import("./pages/About")),
  page("cv", () => import("./pages/Cv")),
  page("archive", () => import("./pages/Archive")),
  page("contact", () => import("./pages/ContactPage")),
];

export function preloadRoute(to) {
  const path = String(to).split(/[?#]/)[0].replace(/^\/|\/$/g, "");
  const exact = routes.find((r) => r.path === path) ?? routes.find((r) => r.path.endsWith("/:slug") && path.startsWith(r.path.slice(0, -5)) && path.length > r.path.length - 5);
  return exact ? exact.preload() : Promise.resolve();
}

/*
 * Which light each page is seen in. The page design is the same everywhere; only the
 * glow behind the opening and the accent change (src/styles/worlds.css). The name is
 * written on <html>. `bar` colours the browser's own frame on phones.
 */
export const worlds = {
  night: { bar: "#12120e" },
  indigo: { bar: "#12120e" },
  graphite: { bar: "#12120e" },
  ivory: { bar: "#12120e" },
  steel: { bar: "#12120e" },
  forest: { bar: "#12120e" },
  parchment: { bar: "#12120e" },
  gallery: { bar: "#12120e" },
};

const AT = {
  "/research": "graphite",
  "/research/relevia": "indigo",
  "/research/diffusion": "graphite",
  "/projects/wayletter": "parchment",
  "/projects/phycode": "night",
  "/research/brfss": "graphite",
  "/thinking": "graphite",
  "/projects/wine-quality": "graphite",
  "/projects/relevia-app": "indigo",
  "/projects/studybuddy": "ivory",
  "/projects/hexalock": "steel",
  "/projects/bushal": "forest",
  "/archive": "gallery",
};

export const worldOf = (path) => AT[path.replace(/\/$/, "")] ?? "night";

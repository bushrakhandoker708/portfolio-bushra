/* The worlds of the homepage, photographed in their bubbles by scripts/world-stills.mjs. */
const files = import.meta.glob("../assets/worlds/*.webp", { eager: true, query: "?url", import: "default" });
const of = (id) => ({ sm: files[`../assets/worlds/${id}-sm.webp`], lg: files[`../assets/worlds/${id}.webp`] });

/** Which bubble belongs to which page. */
export const glass = {
  "/research/relevia": of("relevia"), "/projects/relevia-app": of("relevia"), "/research/diffusion": of("diffusion"), "/projects/hexalock": of("hexalock"), "/projects/studybuddy": of("studybuddy"),
  "/projects/bushal": of("bushal"), "/projects/wayletter": of("wayletter"), "/archive": of("atelier"), "/journey": of("journey"), "/projects/phycode": of("phycode"),
};

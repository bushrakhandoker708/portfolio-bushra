import { phoneCopy } from "../../lib/small";

/* Web versions of the Blender exhibits, made by blender/run.sh and scripts/pack-models.mjs. */
const geometry = import.meta.glob("../../assets/models/*.glb", { query: "?url", import: "default", eager: true });
const images = import.meta.glob("../../assets/models/*.webp", { import: "default", eager: true });

export const modelOf = (name) => ({
  model: geometry[`../../assets/models/${name}.glb`],
  atlas: images[`../../assets/models/${name}.webp`],
  atlasSm: images[`../../assets/models/${name}-sm.webp`] ?? images[`../../assets/models/${name}.webp`],
  still: images[`../../assets/models/${name}-still.webp`],
  phone: phoneCopy(`${name}-still`, images[`../../assets/models/${name}-still.webp`], 1600, "100vw"),
});

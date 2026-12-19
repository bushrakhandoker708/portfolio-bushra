import { ImageBitmapLoader, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Texture } from "three";

/** Loads a baked atlas. An ImageBitmap is decoded away from the main thread, so the page does not pause for it. */
export async function loadAtlas(url, anisotropy = 4) {
  const loader = new ImageBitmapLoader();
  loader.setOptions({ imageOrientation: "from-image", premultiplyAlpha: "none" });
  const image = await loader.loadAsync(url);
  const map = new Texture(image);
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = anisotropy;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  map.addEventListener("dispose", () => image.close());
  return map;
}

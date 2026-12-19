/* Phone-sized copies made by scripts/phone_images.py, found by file name. */
const files = import.meta.glob("../assets/small/*.webp", { eager: true, import: "default" });

/**
 * srcSet and sizes for a picture with a phone copy. Phones are told the picture is
 * narrower than it is: on a 3× screen the small copy is still sharp, and far lighter.
 */
export function phoneCopy(name, src, width, wide = "50vw") {
  const small = files[`../assets/small/${name}.webp`];
  if (!small) return {};
  const smallWidth = name.endsWith("-still") ? 900 : Math.min(600, width);
  return { srcSet: `${small} ${smallWidth}w, ${src} ${width}w`, sizes: `(max-width: 639px) ${name.endsWith("-still") ? "60vw" : "45vw"}, ${wide}` };
}

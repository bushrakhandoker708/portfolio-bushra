import { useEffect, useRef } from "react";
import { SIZE } from "../../lib/digit";

/** Draws a 28 × 28 image on a canvas, tinted like ink on the page. */
export default function PixelImage({ image, label, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current?.getContext?.("2d");
    if (!c || !image) return;
    const out = c.createImageData(SIZE, SIZE);
    for (let i = 0; i < image.length; i += 1) {
      const v = Math.max(0, Math.min(1, image[i]));
      out.data.set([10 + v * 233, 16 + v * 224, 32 + v * 201, 255], i * 4);
    }
    c.putImageData(out, 0, 0);
  }, [image]);
  return <canvas ref={ref} width={SIZE} height={SIZE} role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} className={`pixel-image ${className}`} />;
}

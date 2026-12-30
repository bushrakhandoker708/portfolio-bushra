import { lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import SceneBoundary from "./SceneBoundary";

const CrystalField = lazy(() => import("./CrystalField"));
const FIRST_TOUCH = ["pointerdown", "touchstart", "scroll", "wheel", "keydown"];

/**
 * Hangs the crystals in the layout's backdrop, behind everything on the page. They load once the
 * browser is idle, on a phone at the first touch or scroll, so the page itself stays fast.
 * `onState` says "on" when they are there and "off" when this browser cannot draw them.
 */
export default function CrystalBackdrop({ moving, api, onState }) {
  const [layer, setLayer] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const host = document.querySelector(".cosmos");
    if (!host || !("WebGLRenderingContext" in window) || !("ResizeObserver" in window)) { onState("off"); return undefined; }
    const phone = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
    let idle = 0;
    const stop = () => FIRST_TOUCH.forEach((e) => window.removeEventListener(e, start));
    function start() {
      stop();
      idle = "requestIdleCallback" in window ? window.requestIdleCallback(() => setLayer(host), { timeout: 1000 }) : window.setTimeout(() => setLayer(host), 100);
    }
    // Someone who scrolled before this ran has already touched the page.
    if (phone && window.scrollY < 1) FIRST_TOUCH.forEach((e) => window.addEventListener(e, start, { passive: true }));
    else start();
    return () => { stop(); ("cancelIdleCallback" in window ? window.cancelIdleCallback : window.clearTimeout)(idle); };
  }, [onState]);
  useEffect(() => { if (ready) onState("on"); }, [ready, onState]);

  if (!layer) return null;
  return createPortal(
    <div className="crystals" data-on={ready ? "yes" : "no"}>
      <SceneBoundary onError={() => onState("off")}>
        <Suspense fallback={null}><CrystalField moving={moving} api={api} onReady={() => setReady(true)} /></Suspense>
      </SceneBoundary>
    </div>,
    layer,
  );
}

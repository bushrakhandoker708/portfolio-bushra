import { useEffect, useRef, useState } from "react";
import { modelOf } from "./models";

const movingBetweenPages = () => { try { return document.documentElement.matches(":active-view-transition"); } catch { return false; } };
const calmQuery = "(prefers-reduced-motion: reduce)";

/**
 * One Blender exhibit. The Cycles still is in the page from the start; the live
 * model replaces it near the viewport (on a phone, after the first touch or
 * scroll) and is thrown away again once the reader is far from it, so a page
 * never holds several WebGL contexts. `state` drives the moving parts.
 */
export default function ModelStage({ name, label, state, onPick, className = "", priority = false, shared = false, still = false, cover = false, eager = false, files: given }) {
  const box = useRef(null);
  const canvas = useRef(null);
  const stage = useRef(null);
  const latest = useRef({ state, onPick });
  latest.current = { state, onPick };
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [awake, setAwake] = useState(false);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);
  const files = given ?? modelOf(name);

  useEffect(() => {
    if (still || !("WebGL2RenderingContext" in window)) { setNear(false); return undefined; }
    const close = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "60% 0px" });
    const view = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    close.observe(box.current);
    view.observe(box.current);
    const EVENTS = ["pointerdown", "touchstart", "scroll", "wheel", "keydown"];
    const wake = () => { setAwake(true); EVENTS.forEach((e) => window.removeEventListener(e, wake)); };
    const phone = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
    if (phone && !eager) EVENTS.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    else setAwake(true);
    return () => { close.disconnect(); view.disconnect(); EVENTS.forEach((e) => window.removeEventListener(e, wake)); };
  }, [still, eager]);

  useEffect(() => {
    if (!near || !awake || failed) return undefined;
    let gone = false;
    let made;
    const begin = async () => {
      try {
        // Nothing heavy while one page is still turning into the next.
        while (!gone && movingBetweenPages()) await new Promise((r) => window.setTimeout(r, 80));
        const { createStage } = name === "runtime" ? await import("./runtime") : name === "credential" ? await import("./credential") : await import("./engine");
        if (gone) return;
        const el = document.createElement("canvas");
        canvas.current.append(el);
        made = await createStage({
          canvas: el, name, model: files.model, atlas: window.innerWidth < 768 ? files.atlasSm : files.atlas,
          state: latest.current.state, cover, onPick: (p) => latest.current.onPick?.(p),
          onReady: () => !gone && setLive(true), onLost: () => setFailed(true),
        });
        if (gone) { made.dispose(); el.remove(); return; }
        stage.current = made;
        made.set(latest.current.state);
        made.run(true);
      } catch {
        if (!gone) setFailed(true);
      }
    };
    const idle = "requestIdleCallback" in window ? window.requestIdleCallback(begin, { timeout: 1200 }) : window.setTimeout(begin, 120);
    const holder = canvas.current;
    return () => {
      gone = true;
      ("cancelIdleCallback" in window ? window.cancelIdleCallback : window.clearTimeout)(idle);
      setLive(false);
      stage.current?.dispose();
      stage.current = null;
      holder.replaceChildren();
    };
  }, [near, awake, failed, name, cover, files.model, files.atlas, files.atlasSm]);

  useEffect(() => { stage.current?.set(state); }, [state]);
  useEffect(() => {
    const apply = () => stage.current?.run(seen && !document.hidden);
    apply();
    document.addEventListener("visibilitychange", apply);
    return () => document.removeEventListener("visibilitychange", apply);
  }, [seen, live]);

  return (
    <div ref={box} className={`stage ${shared ? "shared-media" : ""} ${className}`} data-live={live} data-model={name} data-cover={cover}>
      <img {...files.phone} src={files.still} alt={label} width="1600" height="1000" loading={priority ? "eager" : "lazy"} fetchpriority={priority ? "high" : undefined} decoding="async" />
      <div ref={canvas} className="stage__live" aria-hidden="true" />
    </div>
  );
}

export const isCalm = () => typeof window !== "undefined" && window.matchMedia(calmQuery).matches;

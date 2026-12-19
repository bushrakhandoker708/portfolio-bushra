import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import { m } from "framer-motion";

const Gem = lazy(() => import("./Gem"));

/*
 * Sliders for the scenes that are models rather than pictures. Each slider
 * steps through fixed values, so every position is a model that was really
 * trained in the browser.
 */
const CONTROLS = {
  margin: [
    {
      key: "c",
      label: "Regularisation C",
      values: [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100],
      initial: 4,
      note: "Small C tolerates mistakes and keeps a wide margin; large C fits the training points and narrows it.",
    },
  ],
  forest: [
    {
      key: "trees",
      label: "Number of trees",
      values: [1, 2, 3, 5, 10, 20, 50, 100],
      initial: 0,
      note: "One tree memorises its sample. Averaging many trees, each grown on a different bootstrap sample, smooths the vote.",
    },
    {
      key: "depth",
      label: "Maximum depth",
      values: [1, 2, 3, 4, 6, 8, 12],
      initial: 5,
      note: "Shallow trees underfit; very deep ones fit the noise in the training points.",
    },
  ],
};

function Slider({ id, control, index, onChange }) {
  const value = control.values[index];
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-label text-xs font-semibold tracking-normal text-accent">
          {control.label}
        </label>
        <span className="num text-sm text-ink">{value}</span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={control.values.length - 1}
        step={1}
        value={index}
        aria-valuetext={`${control.label} ${value}`}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-6 w-full cursor-pointer accent-[rgb(var(--accent))]"
      />
      <p className="mt-1 text-xs text-faint">{control.note}</p>
    </div>
  );
}

/**
 * Mounts an interactive 3D piece (Gem.jsx) once it is near the viewport and the
 * browser is idle (on a phone: at the first touch or scroll, so the page loads
 * fast), and stops its render loop while it is off-screen. Nothing
 * is rendered without WebGL or when the visitor prefers reduced motion; the
 * piece is decorative, and the hint text is only shown when it is there.
 */
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function Scene3D({ shape, label, hint, className = "", poster, params: externalParams, onSelect }) {
  const box = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [info, setInfo] = useState("");
  const [near, setNear] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [supported, setSupported] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [optedIn, setOptedIn] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const controls = CONTROLS[shape] ?? [];
  const [steps, setSteps] = useState(() => Object.fromEntries(controls.map((c) => [c.key, c.initial])));
  const params = { ...Object.fromEntries(controls.map((c) => [c.key, c.values[steps[c.key]]])), ...externalParams };
  const allowed = !reduced || optedIn;
  const running = visible && pageVisible && allowed && !paused;

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    setSupported("WebGLRenderingContext" in window);
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => { setReduced(preference.matches); setOptedIn(false); };
    updatePreference();
    preference.addEventListener("change", updatePreference);
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    const EVENTS = ["pointerdown", "touchstart", "scroll", "wheel", "keydown"];
    const phone = window.innerWidth < 768 || window.matchMedia?.("(pointer: coarse)").matches;
    setInteracted(!phone);
    const onInteract = () => {
      setInteracted(true);
      EVENTS.forEach((e) => window.removeEventListener(e, onInteract));
    };
    if (phone) EVENTS.forEach((e) => window.addEventListener(e, onInteract, { passive: true }));
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
      },
      { rootMargin: "150px" },
    );
    io.observe(el);
    const visibleObserver = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    visibleObserver.observe(el);
    return () => {
      io.disconnect();
      visibleObserver.disconnect();
      preference.removeEventListener("change", updatePreference);
      document.removeEventListener("visibilitychange", onVisibility);
      EVENTS.forEach((e) => window.removeEventListener(e, onInteract));
    };
  }, []);

  useEffect(() => {
    if (!near || !interacted || !allowed || !supported || mounted) return undefined;
    const start = () => setMounted(true);
    const idle = "requestIdleCallback" in window ? window.requestIdleCallback(start, { timeout: 1000 }) : window.setTimeout(start, 100);
    return () => ("cancelIdleCallback" in window ? window.cancelIdleCallback : window.clearTimeout)(idle);
  }, [near, interacted, allowed, supported, mounted]);

  return (
    <figure ref={box} className="relative" data-scene={shape}>
      {/* Edges fade into the page, so the piece sits in the sky rather than in a frame. */}
      <div className={`scene-stage relative ${className}`}>
        {(!ready || failed) && <div className="scene-poster" aria-hidden="true">
          {poster ? <img src={poster} alt="" /> : <svg viewBox="0 0 500 340" fill="none"><path d="m110 170 90-100 90 100-90 100Z M200 70v200M110 170h180m30-80 90 50-30 110-100-30Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="330" cy="170" r="100" stroke="currentColor" opacity=".2" /></svg>}
        </div>}
        <m.div
          className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_80%)]"
          role="img"
          aria-label={label}
          initial={{ opacity: 0 }}
          animate={{ opacity: ready && !failed ? 1 : 0 }}
          transition={{ duration: 1.1 }}
        >
          {mounted && !failed && (
            <SceneBoundary onError={() => setFailed(true)}><Suspense fallback={null}>
              <Gem shape={shape} running={running} onInfo={setInfo} params={params} onSelect={onSelect} onReady={() => setReady(true)} />
            </Suspense></SceneBoundary>
          )}
        </m.div>
      </div>
      {supported && !failed && <div className="flex justify-center">
        <button type="button" className="scene-toggle" onClick={() => {
          if (mounted && running) setPaused(true);
          else { setOptedIn(true); setInteracted(true); setPaused(false); }
        }}>{mounted && running ? "Pause 3D animation" : "Play 3D animation"}</button>
      </div>}
      {(hint || info || controls.length > 0) && (
        <figcaption className="mx-auto mt-2 max-w-xl px-1">
          {info && (
            <p className="text-center text-sm text-ink/90" aria-live="polite">
              {info}
            </p>
          )}
          {controls.length > 0 && (
            <div className={`mt-4 grid gap-4 ${controls.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {controls.map((c) => (
                <Slider
                  key={c.key}
                  id={`${shape}-${c.key}`}
                  control={c}
                  index={steps[c.key]}
                  onChange={(i) => setSteps((s) => ({ ...s, [c.key]: i }))}
                />
              ))}
            </div>
          )}
          {hint && <p className="mt-3 text-center font-sub text-sm italic text-champagne/75">{hint}</p>}
        </figcaption>
      )}
    </figure>
  );
}

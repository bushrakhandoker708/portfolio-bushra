import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STEPS, journey } from "../../lib/sampler";
import { isCalm } from "../stage/ModelStage";
import PixelImage from "./PixelImage";

/** Pure noise turned into a drawing by the exact denoiser for a world of ten drawings. */
export default function ReverseDiffusion() {
  const box = useRef(null);
  const [seed, setSeed] = useState(3);
  const [ready, setReady] = useState(false);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  // 200 steps take a few dozen milliseconds, so they wait until the figure is near.
  const frames = useMemo(() => (ready ? journey(seed) : null), [ready, seed]);
  const frame = frames?.[at];
  const sure = useMemo(() => frames?.findIndex((f) => Math.max(...f.belief) > 0.99) ?? -1, [frames]);
  const best = frame ? frame.belief.indexOf(Math.max(...frame.belief)) : null;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setReady(true);
      if (isCalm()) setAt(STEPS);
      else setPlaying(true);
    }, { threshold: 0.35 });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !frames) return undefined;
    let id;
    let from;
    const start = at >= STEPS ? 0 : at;
    const tick = (now) => {
      from ??= now;
      // Slow at first, where the decision is made, then quicker.
      const t = Math.min(1, (now - from) / 8000 + start / STEPS);
      setAt(Math.round(STEPS * t));
      if (t < 1) id = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // Restarting on every frame would reset the clock, so `at` is read once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, frames]);

  const again = useCallback(() => {
    setSeed((s) => (s * 7 + 5) % 9973);
    setAt(isCalm() ? STEPS : 0);
    setPlaying(!isCalm());
  }, []);

  return (
    <div ref={box} className="reverse">
      <div className="reverse__images">
        <figure><PixelImage image={frame?.x} label={`The image after ${at} of 200 reverse steps`} /><figcaption>What the sampler holds</figcaption></figure>
        <figure><PixelImage image={frame?.guess} label="The denoiser’s best guess of the clean image" /><figcaption>What it expects to find</figcaption></figure>
      </div>
      <div>
        <label htmlFor="reverse-step" className="forward__step">Step <span className="num">{at}</span> of 200</label>
        <input id="reverse-step" type="range" min="0" max={STEPS} value={at} className="range" onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)); }} />
        <ol className="belief" aria-label="Belief in each of the ten drawings">
          {Array.from({ length: 10 }, (_, d) => (
            <li key={d} data-best={d === best && frame.belief[d] > 0.5}>
              <span><i style={{ transform: `scaleY(${frame?.belief[d] ?? 0})` }} /></span>
              <b className="num">{d}</b>
              <em className="sr-only">{Math.round((frame?.belief[d] ?? 0) * 100)}%</em>
            </li>
          ))}
        </ol>
        <p className="reverse__line" aria-live="polite">
          {sure >= 0 ? (at >= sure ? `It has been sure of the ${best} since step ${sure}.` : "It has not decided yet.") : "Ready."}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={again}>New noise</button>
          <button type="button" className="btn btn-quiet" onClick={() => { if (!playing && at >= STEPS) setAt(0); setPlaying((p) => !p); }}>{playing ? "Pause" : at >= STEPS ? "Play again" : "Play"}</button>
        </div>
      </div>
    </div>
  );
}

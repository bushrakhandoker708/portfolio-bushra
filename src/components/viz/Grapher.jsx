import { useEffect, useId, useMemo, useRef, useState } from "react";
import { estimatedCurvature, exactCurvature, parse, value } from "../../lib/expression";

const PRESETS = ["sin(x)cos(y)", "(x^2 - y^2)/4", "2exp(-(x^2+y^2)/2)", "sin(sqrt(x^2+y^2+0.1)*2)", "cos(x y)"];
const R = 3;
const N = 44;
const SMALLEST = -9;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const LOW = [53, 98, 190];
const MID = [196, 190, 224];
const HIGH = [240, 178, 132];
const number = (v) => (Number.isFinite(v) ? (Math.abs(v) >= 1000 || (v !== 0 && Math.abs(v) < 0.0005) ? v.toExponential(2) : v.toFixed(4)) : "undefined").replace("-", "−");

/**
 * z = f(x, y) on a plain 2D canvas: the mesh is turned, sorted back to front and
 * painted, so it needs no WebGL. The point can be moved to compare curvature from
 * finite differences with the exact value.
 */
export default function Grapher({ stage }) {
  const id = useId();
  const canvas = useRef(null);
  const [text, setText] = useState(PRESETS[0]);
  const [tree, setTree] = useState(() => parse(PRESETS[0]));
  const [error, setError] = useState("");
  const [colour, setColour] = useState("height");
  const [at, setAt] = useState({ x: 0.8, y: 0.4 });
  const [step, setStep] = useState(-4);
  const view = useRef({ yaw: -0.65, pitch: 0.62 });
  const paint = useRef(() => {});

  const type = (next) => {
    setText(next);
    try { setTree(parse(next)); setError(""); } catch (e) { setError(e.message); }
  };

  const grid = useMemo(() => {
    const z = [];
    const k = [];
    for (let j = 0; j <= N; j += 1) for (let i = 0; i <= N; i += 1) {
      const x = -R + (2 * R * i) / N;
      const y = -R + (2 * R * j) / N;
      const v = value(tree, x, y);
      z.push(Number.isFinite(v) ? Math.max(-2.4, Math.min(2.4, v)) : NaN);
      k.push(exactCurvature(tree, x, y));
    }
    const real = z.filter(Number.isFinite);
    return { z, k, lo: Math.min(...real), hi: Math.max(...real) };
  }, [tree]);
  const h = 10 ** step;
  const exact = exactCurvature(tree, at.x, at.y);
  const guess = estimatedCurvature(tree, at.x, at.y, h);
  const errors = useMemo(() => Array.from({ length: 46 }, (_, i) => {
    const s = SMALLEST + i * 0.2;
    return [s, Math.abs(estimatedCurvature(tree, at.x, at.y, 10 ** s) - exact)];
  }), [tree, at, exact]);

  useEffect(() => {
    const el = canvas.current;
    const c = el.getContext("2d");
    if (!c) return undefined;
    const draw = () => {
      const w = el.clientWidth;
      const hgt = el.clientHeight;
      if (!w || !hgt) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (el.width !== Math.round(w * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(hgt * dpr); }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, hgt);
      const { yaw, pitch } = view.current;
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      const scale = Math.min(w / 10.4, hgt / 8.2);
      const place = (x, y, z) => {
        const a = x * cy - y * sy;
        const b = x * sy + y * cy;
        const depth = b * cp - z * sp;
        const p = 13 / (13 + depth);
        return [w / 2 + a * scale * p * 1.15, hgt * 0.52 - (b * sp + z * cp) * scale * p * 1.15, depth];
      };
      const pts = grid.z.map((z, n) => place(-R + (2 * R * (n % (N + 1))) / N, -R + (2 * R * Math.floor(n / (N + 1))) / N, z));
      // Floor grid and axes first.
      const base = Math.min(grid.lo, -1.2) - 0.35;
      c.lineWidth = 1;
      c.strokeStyle = "rgba(160,180,230,0.16)";
      c.beginPath();
      for (let i = -R; i <= R; i += 1) for (const [a, b] of [[place(i, -R, base), place(i, R, base)], [place(-R, i, base), place(R, i, base)]]) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
      c.stroke();
      c.fillStyle = "rgba(220,228,250,0.8)";
      c.font = "18px Bellefair, Georgia, serif";
      for (const [s, p] of [["x", place(R + 0.45, -R, base)], ["y", place(-R, R + 0.45, base)]]) c.fillText(s, p[0], p[1]);
      const quads = [];
      for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
        const a = j * (N + 1) + i;
        const q = [a, a + 1, a + N + 2, a + N + 1];
        if (q.some((n) => Number.isNaN(grid.z[n]))) continue;
        quads.push([q, pts[q[0]][2] + pts[q[2]][2], i, j]);
      }
      quads.sort((a, b) => b[1] - a[1]);
      const tall = grid.hi - grid.lo || 1;
      for (const [q, , i, j] of quads) {
        const z = (grid.z[q[0]] + grid.z[q[2]]) / 2;
        const dx = grid.z[q[1]] - grid.z[q[0]];
        const dy = grid.z[q[3]] - grid.z[q[0]];
        const cell = (2 * R) / N;
        const light = (0.45 * -dx + 0.35 * -dy + cell) / Math.hypot(dx, dy, cell) / 1.15;
        const t = colour === "height" ? (z - grid.lo) / tall : 0.5 + 0.5 * Math.tanh((grid.k[q[0]] || 0) * 2.2);
        const rgb = t < 0.5 ? mix(LOW, MID, t * 2) : mix(MID, HIGH, t * 2 - 1);
        const lit = 0.42 + 0.62 * Math.max(0, light);
        c.fillStyle = `rgb(${rgb.map((v) => Math.min(255, v * lit)).join(",")})`;
        c.strokeStyle = c.fillStyle;
        c.beginPath();
        q.forEach((n, k) => (k ? c.lineTo(pts[n][0], pts[n][1]) : c.moveTo(pts[n][0], pts[n][1])));
        c.closePath();
        c.fill();
        c.lineWidth = 0.6;
        c.stroke();
        c.strokeStyle = "rgba(6,10,26,0.34)";
        c.lineWidth = 0.8;
        c.beginPath();
        if (j % 4 === 0) { c.moveTo(pts[q[0]][0], pts[q[0]][1]); c.lineTo(pts[q[1]][0], pts[q[1]][1]); }
        if (i % 4 === 0) { c.moveTo(pts[q[0]][0], pts[q[0]][1]); c.lineTo(pts[q[3]][0], pts[q[3]][1]); }
        c.stroke();
      }
      const z0 = value(tree, at.x, at.y);
      if (Number.isFinite(z0)) {
        const top = place(at.x, at.y, Math.max(-2.4, Math.min(2.4, z0)));
        const foot = place(at.x, at.y, base);
        c.strokeStyle = "rgba(255,255,255,0.55)";
        c.setLineDash([3, 4]);
        c.beginPath();
        c.moveTo(foot[0], foot[1]);
        c.lineTo(top[0], top[1]);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#fff";
        c.strokeStyle = "#12120e";
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(top[0], top[1], 7, 0, 7);
        c.fill();
        c.stroke();
      }
    };
    let queued = 0;
    paint.current = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(draw); };
    draw();
    const size = new ResizeObserver(() => paint.current());
    size.observe(el);
    return () => { cancelAnimationFrame(queued); size.disconnect(); };
  }, [grid, colour, tree, at]);

  const drag = useRef(null);
  const nudge = (dx, dy) => {
    const v = view.current;
    v.yaw += dx;
    v.pitch = Math.max(0.1, Math.min(1.45, v.pitch + dy));
    paint.current();
  };
  const xOf = (s) => ((s - SMALLEST) / 9) * 300;
  const yOf = (e) => 92 - ((Math.max(-12, Math.min(2, Math.log10(Math.max(e, 1e-12)))) + 12) / 14) * 84;

  return (
    <div className="try">
      <div className={`grapher__plot ${stage?.shared ? "shared-media" : ""}`}>
        <canvas ref={canvas} tabIndex={0} role="img" aria-label={`Surface z = ${text}. Drag it, or use the arrow keys, to turn it.`}
          onPointerDown={(e) => { drag.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (!drag.current) return; nudge((e.clientX - drag.current[0]) * 0.009, (e.clientY - drag.current[1]) * 0.006); drag.current = [e.clientX, e.clientY]; }}
          onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
          onKeyDown={(e) => { const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key]; if (d) { e.preventDefault(); nudge(...d); } }} />
        <div role="group" aria-label="Colour by" className="segmented">
          <button type="button" aria-pressed={colour === "height"} onClick={() => setColour("height")}>Colour by height</button>
          <button type="button" aria-pressed={colour === "curvature"} onClick={() => setColour("curvature")}>Colour by curvature</button>
        </div>
      </div>
      <section id="try" aria-label="Try it" className="try__panel grapher__panel">
        <h2>Turn an expression into a surface</h2>
        <label htmlFor={`${id}f`} className="grapher__label">z =</label>
        <input id={`${id}f`} value={text} onChange={(e) => type(e.target.value)} spellCheck="false" autoComplete="off" autoCapitalize="none" aria-invalid={Boolean(error)} aria-describedby={`${id}e`} maxLength={80} />
        <p id={`${id}e`} role="status" className="grapher__error">{error}</p>
        <ul className="grapher__presets" aria-label="Examples">{PRESETS.map((p) => <li key={p}><button type="button" aria-pressed={p === text} onClick={() => type(p)}>{p}</button></li>)}</ul>
        {["x", "y"].map((k) => (
          <p key={k} className="grapher__axis"><label htmlFor={id + k}>{k} <span className="num">{at[k].toFixed(2).replace("-", "−")}</span></label><input id={id + k} type="range" min={-R} max={R} step="0.05" value={at[k]} onChange={(e) => setAt((a) => ({ ...a, [k]: Number(e.target.value) }))} className="range" /></p>
        ))}
        <h3>How curved is it at the white point?</h3>
        <p className="grapher__axis"><label htmlFor={`${id}h`}>step h <span className="num">10<sup>{step.toFixed(1).replace("-", "−")}</sup></span></label><input id={`${id}h`} type="range" min={SMALLEST} max="0" step="0.2" value={step} onChange={(e) => setStep(Number(e.target.value))} className="range" aria-valuetext={`ten to the power ${step.toFixed(1)}`} /></p>
        <dl className="grapher__k">
          <div><dt>Finite differences</dt><dd className="num">{number(guess)}</dd></div>
          <div><dt>Exact</dt><dd className="num">{number(exact)}</dd></div>
        </dl>
        <svg viewBox="-34 0 340 112" className="grapher__error-plot" role="img" aria-label="Error against step size on logarithmic axes. It falls as the step shrinks, then rises again as rounding takes over.">
          <path d="M0 4V92H300" className="axis" />
          <polyline points={errors.filter(([, e]) => Number.isFinite(e)).map(([s, e]) => `${xOf(s).toFixed(1)},${yOf(e).toFixed(1)}`).join(" ")} />
          {Number.isFinite(guess - exact) && <circle cx={xOf(step)} cy={yOf(Math.abs(guess - exact))} r="5" />}
          <text x="0" y="108">h = 10⁻⁹</text><text x="300" y="108" textAnchor="end">h = 1</text><text x="-30" y="12">error</text>
        </svg>
        <p className="note">Too large a step misses the bend. Too small a step leaves only rounding error. StudyBuddy estimates curvature with the same central differences. This page also works out the exact value, to show how far off an estimate can be.</p>
      </section>
    </div>
  );
}

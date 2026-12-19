import { useMemo, useState } from "react";
import { seeded } from "../../lib/digit";
import { SIZES, accuracyAt, breakEven, changeAtWeight, heavy, lazyAccuracyAt, repeatStudy, strokeShare, testPoorShare, turningWeight } from "../../data/thinking";

const round = (v) => Math.round(v * 10) / 10;
const pc = (v, d = 1) => `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(v * 100).toFixed(d)}%`;

/** How much should a stroke pixel matter? Slide the answer and watch the verdict change sides. */
export function WeightOfAStroke() {
  const [w, setW] = useState(1);
  const change = changeAtWeight(w);
  const X = (v) => round(40 + ((v - 1) / 5) * 540);
  const Y = (v) => round(110 - (v / 0.03) * 80);
  const line = Array.from({ length: 51 }, (_, i) => 1 + i / 10).map((v) => `${X(v)},${Y(changeAtWeight(v))}`).join(" ");
  return (
    <figure className="think-fig">
      <p className="think-fig__big num" data-side={change < 0 ? "attention" : "cnn"} aria-live="polite">{pc(change)}<small>{Math.abs(change) < 0.0005 ? "no difference" : change < 0 ? "attention has less error" : "the CNN has less error"}</small></p>
      <svg viewBox="0 0 600 220" role="img" aria-label={`Change in error when attention is added, as stroke errors count for more. The sign changes at a weight of ${turningWeight.toFixed(1)}.`}>
        <path d={`M40 ${Y(0)}H590`} className="think-zero" />
        <text x="590" y={Y(0) - 8} textAnchor="end">no difference</text>
        <path d={`M${X(turningWeight)} 28V206`} className="think-mark" /><text x={X(turningWeight) + 8} y="38">the answer flips at {turningWeight.toFixed(1)}×</text>
        <polyline points={line} className="think-line" />
        <circle cx={X(w)} cy={Y(change)} r="9" className="think-dot" data-side={change < 0 ? "attention" : "cnn"} />
      </svg>
      <label htmlFor="stroke-weight">An error on a stroke counts <span className="num">{w.toFixed(1)}</span> times as much as one in the background</label>
      <input id="stroke-weight" type="range" min="1" max="6" step="0.1" value={w} onChange={(e) => setW(Number(e.target.value))} className="range" />
      <figcaption className="note">Worked out from the recorded scores at step 175. Strokes are about {Math.round(heavy.strokePixels * 100)}% of the pixels and already carry {Math.round(strokeShare * 100)}% of the CNN’s squared error. Moving the slider changes how errors are counted. It does not retrain a model.</figcaption>
    </figure>
  );
}

/** The same classifier in worlds with fewer and fewer poor wines. */
export function RareClass() {
  const [poor, setPoor] = useState(Math.round(testPoorShare * 100));
  // At the starting position, use the test set's own share and not its rounded percentage.
  const p = poor === Math.round(testPoorShare * 100) ? testPoorShare : poor / 100;
  const [model, lazy] = [accuracyAt(p), lazyAccuracyAt(p)];
  const rows = [{ name: "My best model", v: model, find: "finds 58% of the poor wines" }, { name: "Always say “good”", v: lazy, find: "finds none of them" }];
  return (
    <figure className="think-fig">
      <div className="think-bars">
        {rows.map((r, i) => (
          <div key={r.name} data-win={r.v >= rows[1 - i].v}>
            <p>{r.name} <span>{r.find}</span></p>
            <i><b style={{ transform: `scaleX(${r.v})` }} /></i>
            <strong className="num">{(r.v * 100).toFixed(1)}%</strong>
          </div>
        ))}
      </div>
      <p className="think-fig__line" aria-live="polite">{lazy > model ? "The rule that finds nothing now has the higher accuracy." : "The model has the higher accuracy."}</p>
      <label htmlFor="poor-share"><span className="num">{poor}%</span> of the wines are poor{poor === 34 ? ", as in my test set" : ""}</label>
      <input id="poor-share" type="range" min="2" max="50" value={poor} onChange={(e) => setPoor(Number(e.target.value))} className="range" />
      <figcaption className="note">Assumes the model would still recognise each class at the rate it did in my test. Below {(breakEven * 100).toFixed(1)}% poor wines, accuracy prefers the rule that has learned nothing. Balanced accuracy keeps them at 72.8% and 50% throughout.</figcaption>
    </figure>
  );
}

/** Run the same small study forty times, knowing the truth, and see how often it finds it. */
export function ManyPilots() {
  const [size, setSize] = useState(0);
  const [effect, setEffect] = useState(0.5);
  const [seed, setSeed] = useState(11);
  const s = SIZES[size];
  const studies = useMemo(() => {
    const r = seeded(seed * 101 + s.n);
    return repeatStudy(s, effect, 40, () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()));
  }, [s, effect, seed]);
  const found = studies.filter((x) => x.lo > 0).length;
  const wrong = studies.filter((x) => x.mean < 0).length;
  const Y = (v) => round(110 - Math.max(-3, Math.min(3, v)) * 34);
  return (
    <figure className="think-fig">
      <p className="think-fig__big num" aria-live="polite">{found}<small>of 40 studies could tell that the prompt was better</small></p>
      <svg viewBox="0 0 680 220" role="img" aria-label={`Forty simulated studies with ${s.n} pairs each. ${found} intervals lie entirely above zero and ${wrong} averages point the wrong way.`}>
        <path d={`M0 ${Y(0)}H600`} className="think-zero" /><path d={`M0 ${Y(effect)}H600`} className="think-mark" />
        {studies.map((x, i) => <g key={i} className="think-study" data-found={x.lo > 0} data-wrong={x.mean < 0} style={{ transform: `translateX(${8 + i * 15}px)` }}><path d={`M0 ${Y(x.lo)}V${Y(x.hi)}`} /><circle cy={Y(x.mean)} r="3.6" /></g>)}
        <text x="608" y={Y(0) + (effect < 0.5 ? 14 : 5)}>no effect</text><text x="608" y={Y(effect) + (effect < 0.5 ? -4 : 5)}>the truth</text>
      </svg>
      <div className="think-fig__controls">
        <div role="group" aria-label="Scenarios in each study" className="segmented">{SIZES.map((x, i) => <button key={x.n} type="button" aria-pressed={i === size} onClick={() => setSize(i)}>{x.n} pairs</button>)}</div>
        <button type="button" className="btn btn-quiet" onClick={() => setSeed((v) => v + 1)}>Run forty more</button>
      </div>
      <label htmlFor="true-effect">The revised prompt is truly better by <span className="num">{effect.toFixed(1)}</span> points</label>
      <input id="true-effect" type="range" min="0" max="1.5" step="0.1" value={effect} onChange={(e) => setEffect(Number(e.target.value))} className="range" />
      <figcaption className="note">A simulation, not my data. Scores vary here about as much as my pilot’s interval implies. Each line is one study’s 95% interval.{wrong > 0 ? ` In ${wrong} of them, the average points the wrong way.` : ""}</figcaption>
    </figure>
  );
}

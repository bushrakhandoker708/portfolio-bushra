import { useMemo, useState } from "react";
import wine from "../../data/lab/experiments/wine-quality";

const COLS = 41;
const PITCH = 10;
const BASE = { label: "Always “good”", goodGood: 784, goodPoor: 0, poorGood: 405, poorPoor: 0 };
const MODELS = [BASE, ...wine.confusion];

const dots = (from, n, cols) => {
  let d = "";
  for (let i = from; i < from + n; i += 1) {
    const cx = (i % cols) * PITCH + 5;
    const cy = Math.floor(i / cols) * PITCH + 5;
    d += `M${cx - 3.4} ${cy}a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0`;
  }
  return d;
};
const rings = (from, n, cols) => {
  let d = "";
  for (let i = from; i < from + n; i += 1) {
    const cx = (i % cols) * PITCH + 5;
    const cy = Math.floor(i / cols) * PITCH + 5;
    d += `M${cx - 2.6} ${cy - 2.6}l5.2 5.2M${cx + 2.6} ${cy - 2.6}l-5.2 5.2`;
  }
  return d;
};

function Field({ title, right, wrong, total, cols = COLS }) {
  const h = Math.ceil(total / cols) * PITCH;
  return (
    <figure className="waffle__field">
      <figcaption><b>{title}</b><span className="num">{right} of {total}</span></figcaption>
      <svg viewBox={`0 0 ${cols * PITCH} ${h}`} role="img" aria-label={`${title}: ${right} of ${total} found, ${wrong} missed`}>
        <path d={dots(0, right, cols)} className="waffle__right" />
        <path d={rings(right, wrong, cols)} className="waffle__wrong" />
      </svg>
    </figure>
  );
}

/** Every test wine as one mark: found or missed, split by what the wine really was. */
export default function WineWaffle({ initial = 2 }) {
  const [at, setAt] = useState(initial);
  const m = MODELS[at];
  const all = useMemo(() => ((m.goodGood + m.poorPoor) / 1189) * 100, [m]);
  return (
    <div className="waffle">
      <div role="group" aria-label="Classifier" className="segmented segmented--wrap">
        {MODELS.map((x, i) => <button key={x.label} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{x.label}</button>)}
      </div>
      <p className="waffle__score" aria-live="polite">
        <span className="num">{all.toFixed(2)}%</span> accurate, yet it missed <span className="num">{m.poorGood}</span> of 405 poor wines.
      </p>
      <div className="waffle__fields">
        <Field title="Good wines found" right={m.goodGood} wrong={m.goodPoor} total={784} />
        <Field title="Poor wines found" right={m.poorPoor} wrong={m.poorGood} total={405} cols={27} />
      </div>
      <p className="waffle__key"><span><i className="waffle__dot" />found</span><span><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" className="waffle__wrong" /></svg>missed</span></p>
    </div>
  );
}

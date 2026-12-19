import { FIELDS, records } from "../../data/records";
import { relevia } from "../../data/research";
import { diffusion, lead } from "../../data/diffusion";
import wine from "../../data/lab/experiments/wine-quality";
import { ExternalLink } from "../ui";

const signed = (v, d = 2) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(d)}`;

/** The result that decides a study, set large, with the sentence that makes sense of it. */
export function Finding({ id }) {
  const r = records[id];
  return (
    <div className="finding" data-worse={r.worse}>
      {r.number && <p className="finding__number"><b>{r.number}</b> <span>{r.unit}</span></p>}
      <p className="finding__text">{r.result}</p>
      {r.also && <p className="finding__also">{r.also}</p>}
    </div>
  );
}

/** All ten answers for one study. The result stands first and largest. */
export function StudyRecord({ id }) {
  const r = records[id];
  return (
    <section className="wrap record" aria-labelledby={`record-${id}`}>
      <div className="record__top">
        <h2 id={`record-${id}`}>The study in one view</h2>
        <Finding id={id} />
      </div>
      <dl className="record__fields">
        {FIELDS.map(([key, label]) => (
          <div key={key} data-field={key}>
            <dt>{label}</dt>
            <dd>
              {r[key]}
              {key === "repeat" && r.links && <span className="record__links">{r.links.map(([t, href]) => <ExternalLink key={href} href={href}>{t}</ExternalLink>)}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const at = (v, lo, hi) => `${((v - lo) / (hi - lo)) * 100}%`;

/** Pilot differences for all five rated qualities, with their intervals. */
export function ForestPlot() {
  const [lo, hi] = [-1.25, 2.25];
  return (
    <figure className="plot">
      <p className="plot__ends"><span>minimal better</span><span>developed better</span></p>
      {relevia.pilot.dimensions.map((d) => (
        <div key={d.name} className="plot__row" data-strong={d.name.includes("primary") || undefined}>
          <span className="plot__label">{d.name.replace(" (primary)", "")}</span>
          <span className="plot__track" style={{ "--zero": at(0, lo, hi) }}>
            <i style={{ left: at(d.lo, lo, hi), right: `calc(100% - ${at(d.hi, lo, hi)})` }} />
            <b style={{ left: at(d.mean, lo, hi) }} />
          </span>
          <span className="plot__value num">{signed(d.mean, 3)}</span>
        </div>
      ))}
      <figcaption>Dots are mean differences over eight scenarios; bars are 95% bootstrap intervals. Four of the five include zero. Acknowledgement only just reaches it.</figcaption>
    </figure>
  );
}

/** How far the Transformer model is ahead of the CNN, by step and measure, then on the strokes alone. */
export function MeasurePlot() {
  const range = 13;
  const rows = [
    ...diffusion.steps.map((s) => [`Squared error, step ${s.t}`, lead(s, "mse") * 100]),
    ...diffusion.steps.map((s) => [`Similarity, step ${s.t}`, lead(s, "ssim") * 100]),
    ...diffusion.steps.map((s) => [`Strokes only, step ${s.t}`, lead(s, "strokes") * 100, true]),
  ];
  return (
    <figure className="plot plot--bars">
      <p className="plot__ends"><span>CNN better</span><span>CNN + Transformer better</span></p>
      {rows.map(([label, v, strong]) => (
        <div key={label} className="plot__row" data-strong={strong}>
          <span className="plot__label">{label}</span>
          <span className="plot__track" style={{ "--zero": "50%" }}>
            <u data-side={v > 0 ? "right" : "left"} style={{ width: `${(Math.abs(v) / range) * 50}%` }} />
          </span>
          <span className="plot__value num">{signed(v)}%</span>
        </div>
      ))}
      <figcaption>Change relative to the CNN’s own score. Overall error and similarity favour the Transformer at every step. On the strokes alone it is ahead once and behind twice.</figcaption>
    </figure>
  );
}

/** Accuracy beside the share of poor wines found, for every model. */
export function GapPlot() {
  return (
    <figure className="plot plot--gap">
      <p className="plot__key"><span data-dot="a">accuracy</span><span data-dot="b">poor wines found</span></p>
      {wine.models.map((m) => (
        <div key={m.label} className="plot__row" data-strong={m.label === "SVM, RBF" || undefined}>
          <span className="plot__label">{m.label}</span>
          <span className="plot__track">
            <i style={{ left: `${m.poorRecall * 100}%`, right: `${100 - m.accuracy * 100}%` }} />
            <b data-dot="b" style={{ left: `${m.poorRecall * 100}%` }} /><b data-dot="a" style={{ left: `${m.accuracy * 100}%` }} />
          </span>
          <span className="plot__value num">{Math.round(m.poorRecall * 100)} / {Math.round(m.accuracy * 100)}%</span>
        </div>
      ))}
      <p className="plot__axis" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></p>
      <figcaption>1,189 test wines. k-NN and LDA are equally accurate, yet k-NN finds more of the poor wines: 53.8% against 49.9%.</figcaption>
    </figure>
  );
}

const PLAN = [["Same survey", ["mix", "mix", "mix", "none"]], ["Later year", ["train", "train", "test", "none"]], ["Another dataset", ["train", "train", "train", "test"]]];
/** The three planned tests. A design, not a result. */
export function PlanPlot() {
  return (
    <figure className="plot plot--plan">
      <p className="plot__key"><span data-dot="a">train</span><span data-dot="b">test</span></p>
      <div className="plot__row" aria-hidden="true"><span className="plot__label" /><span className="plot__cells"><em>Year 1</em><em>Year 2</em><em>Year 3</em><em>Other</em></span></div>
      {PLAN.map(([label, cells]) => (
        <div key={label} className="plot__row"><span className="plot__label">{label}</span><span className="plot__cells">{cells.map((c, i) => <i key={i} data-role={c} />)}</span></div>
      ))}
      <figcaption>The planned tests, each harder than the one before. Nothing has been run.</figcaption>
    </figure>
  );
}

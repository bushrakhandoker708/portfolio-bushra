import { useEffect, useRef, useState } from "react";
import { Link } from "../transition";
import ModelStage from "../stage/ModelStage";
import { issuedOn } from "../../data/credentials";

const FRONT = { yaw: 0 };
const ANGLED = { yaw: -0.34 };

function Display({ of, ...stage }) {
  return <ModelStage name="credential" files={{ still: of.still, atlas: of.art, atlasSm: of.art }} label={of.alt} {...stage} />;
}

function Facts({ of }) {
  const rows = [["Provider", of.provider], ["Issued by", of.issuer], ["Issued", issuedOn(of)], ["Duration", of.duration], ["Assessment", of.assessment], ["Pass mark", of.passMark], ["Type", of.type]];
  return <dl className="credential__facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

function Actions({ of }) {
  return (
    <p className="credential__acts no-print">
      <a className="btn btn-primary" href={of.verify}>Verify authenticity</a>
      <a className="btn" href={of.view}>View credential</a>
      <a className="btn" href={of.pdf} download>Download PDF</a>
    </p>
  );
}

/** The larger view, in a native dialog: focus stays inside and Escape closes it. */
function Inspect({ of, onClose }) {
  const box = useRef(null);
  const [pose, setPose] = useState(FRONT);
  useEffect(() => {
    const el = box.current;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  const by = (step) => setPose((p) => ({ yaw: Math.max(-0.8, Math.min(0.8, p.yaw + step)) }));
  return (
    <dialog ref={box} className="inspect" aria-labelledby="inspect-title" onClose={onClose} onClick={(e) => { if (e.target === box.current) onClose(); }}>
      <div className="inspect__in">
        <div className="inspect__show">
          <Display of={of} state={pose} eager />
          <div className="inspect__turn" role="group" aria-label="Turn the badge">
            <button type="button" className="btn" onClick={() => by(-0.4)}>Turn left</button>
            <button type="button" className="btn" onClick={() => setPose({ ...FRONT })}>Front</button>
            <button type="button" className="btn" onClick={() => by(0.4)}>Turn right</button>
          </div>
        </div>
        <div className="inspect__words">
          <h2 id="inspect-title">{of.title}</h2>
          <p>Awarded to {of.recipient}. The glass display is mine. The badge inside it is the official artwork, unchanged.</p>
          <Facts of={of} />
          <Actions of={of} />
        </div>
        <button type="button" className="btn inspect__shut" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}

/** What the course covers, as the path a model takes. One stage is open at a time. */
function Course({ id, course }) {
  const [at, setAt] = useState(0);
  return (
    <details className="course no-print">
      <summary><span className="btn">What the course covers</span></summary>
      <p className="paper__meta">Choose a stage to see what it involves.</p>
      <ol className="course__path">
        {course.stages.map((s, i) => (
          <li key={s.label}>
            <button type="button" aria-expanded={i === at} aria-controls={`${id}-stage-${i}`} onClick={() => setAt(i)}>{s.label}</button>
            <div id={`${id}-stage-${i}`} className="course__stage" hidden={i !== at}>
              <p>{s.text}</p>
              <p className="course__terms">{s.terms.join(", ")}</p>
            </div>
          </li>
        ))}
      </ol>
      <h4>Modules</h4>
      <ol className="course__modules">
        {course.modules.map((m, i) => {
          const on = course.stages[at].modules.includes(i + 1);
          return <li key={m} data-on={on}>{m}{on && <span className="sr-only">, teaches this stage</span>}</li>;
        })}
      </ol>
    </details>
  );
}

/** One verifiable credential on the academic overview. Everything it says comes from data/credentials.js. */
export default function Credential({ of }) {
  const [open, setOpen] = useState(false);
  const from = useRef(null);
  // A drag turns the badge; only a still press opens it. The button below does the same from the keyboard.
  const release = (e) => {
    const [x, y] = from.current ?? [e.clientX, e.clientY];
    if (Math.hypot(e.clientX - x, e.clientY - y) < 6) setOpen(true);
  };
  return (
    <article id={of.id} className="credential">
      <div className="credential__show no-print">
        <div onPointerDown={(e) => { from.current = [e.clientX, e.clientY]; }} onClick={release}><Display of={of} state={ANGLED} still={open} /></div>
        <button type="button" className="btn" aria-haspopup="dialog" onClick={() => setOpen(true)}>Look closer</button>
      </div>
      <div className="credential__words">
        <h3>{of.title}</h3>
        <p className="paper__meta">{of.provider}. Assessed, verifiable achievement badge.</p>
        <p>{of.summary}</p>
        <Facts of={of} />
        <Actions of={of} />
        <p className="credential__printed">Verify: {of.verify}</p>
      </div>
      {of.course && <Course id={of.id} course={of.course} />}
      {of.research && (
        <div className="credential__research">
          <h3>From coursework to research</h3>
          <p>{of.research.text}</p>
          <ul>
            {of.research.links.map((l) => (
              <li key={l.to}>
                <p className="credential__state" data-state={l.state}>{l.state}</p>
                <h4><Link to={l.to}>{l.title}</Link></h4>
                <p>{l.text}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {open && <Inspect of={of} onClose={() => setOpen(false)} />}
    </article>
  );
}

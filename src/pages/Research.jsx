import { Link } from "../components/transition";
import { interests } from "../data/profile";
import { records } from "../data/records";
import { PageHeader, Section } from "../components/ui";
import { Finding, ForestPlot, GapPlot, MeasurePlot, PlanPlot } from "../components/research/Evidence";

const STUDIES = [["relevia", ForestPlot, "lavender"], ["diffusion", MeasurePlot, "sky"], ["wine", GapPlot, "teal"], ["brfss", PlanPlot, "gold"]];

/** The four studies at a glance: each row leads to its place further down the page. */
function StudyIndex() {
  return (
    <nav aria-label="The four studies" className="study-index">
      <ul>
        {STUDIES.map(([id]) => {
          const r = records[id];
          return <li key={id}><a href={`#${id}`}><strong>{r.title}</strong><b>{r.number ?? "No result yet"}</b><span>{r.brief}</span></a></li>;
        })}
      </ul>
    </nav>
  );
}

export default function Research() {
  return (
    <>
      <PageHeader title={<>I look for what the <em className="red">average</em> leaves out</>} accent="lavender" visual={<StudyIndex />}>
        <p className="lede">My work is about judging machine learning models: which errors a score hides, how sure a small study can be, and what it costs to run a model on an ordinary computer.</p>
      </PageHeader>
      <div className="wrap">
        {STUDIES.map(([id, Figure, accent]) => {
          const r = records[id];
          return (
            <article key={id} id={id} className="evidence" data-accent={accent} aria-labelledby={`study-${id}`}>
              <div>
                <p className="evidence__kind">{r.title}. {r.kind}</p>
                <h2 id={`study-${id}`}><Link to={r.to}>{r.question}</Link></h2>
                <Finding id={id} />
                <dl>
                  <div><dt>Compared with</dt><dd>{r.baseline}</dd></div>
                  <div><dt>Limits</dt><dd>{r.limits}</dd></div>
                  <div><dt>Next</dt><dd>{r.next}</dd></div>
                </dl>
                <Link to={r.to} className="arrow-link">{id === "brfss" ? "Read the design" : "Read the full study"}<span className="sr-only">: {r.title}</span></Link>
              </div>
              <Figure />
            </article>
          );
        })}
        <p className="evidence__close"><Link to="/thinking" className="arrow-link">How I think: three conclusions, and the assumption each one rests on</Link></p>
        <p className="note mt-6 max-w-prose">This is undergraduate work. None of it has been published or peer reviewed.</p>
      </div>
      <Section id="interests" title="What I want to study next" accent="sky">
        <ul className="big-list">{interests.map((i) => <li key={i}>{i}</li>)}</ul>
        <p className="prose-body mt-8">I hope to do this in a master’s in machine learning, with more time for experimental design, uncertainty and repeated runs.</p>
        <p className="mt-8"><Link to="/contact" className="arrow-link">Talk to me about it</Link></p>
      </Section>
    </>
  );
}

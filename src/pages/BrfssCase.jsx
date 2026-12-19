import { useState } from "react";
import { Link } from "../components/transition";
import { brfss as b } from "../data/brfss";
import { StudyRecord } from "../components/research/Evidence";
import { ExternalLink, PageHeader, PageIndex, Section } from "../components/ui";

const INDEX = [["why", "Why"], ["review", "Literature review"], ["data", "Choosing data"], ["protocol", "Evaluation"], ["plan", "Plan"]];
const ROWS = ["Survey, year 1", "Survey, year 2", "Survey, year 3", "Another dataset"];
const State = ({ s }) => <span className="state" data-state={s}>{s === "current" ? "In progress" : "Planned"}</span>;

const role = (id, row, i) => {
  if (id === "random") return row === 2 ? (i % 5 === 3 ? "test" : "train") : "none";
  if (id === "time") return row < 2 ? "train" : row === 2 ? "test" : "none";
  return row < 3 ? "train" : "test";
};

/** Which rows each protocol trains and tests on. Purely schematic. */
function Protocols() {
  const [at, setAt] = useState(0);
  const p = b.protocols[at];
  return (
    <div className="protocols">
      <div role="group" aria-label="Evaluation protocol" className="segmented segmented--wrap">
        {b.protocols.map((x, i) => <button key={x.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{x.label}</button>)}
      </div>
      <div className="protocols__body">
        <div role="img" aria-label={`${p.label}. ${p.note}`} className="protocols__rows">
          {ROWS.map((label, row) => (
            <div key={label}><span>{label}</span><p>{Array.from({ length: 16 }, (_, i) => <i key={i} data-role={role(p.id, row, i)} />)}</p></div>
          ))}
          <p className="protocols__key"><span><i data-role="train" />train</span><span><i data-role="test" />test</span><span><i data-role="none" />not used</span></p>
        </div>
        <div aria-live="polite">
          <h3>{p.asks}</h3>
          <p className="text-muted">{p.note}</p>
          <p className="note mt-4">A diagram of the plan. No model has been trained, and the blocks are not counts.</p>
        </div>
      </div>
    </div>
  );
}

export default function BrfssCase() {
  return (
    <article data-accent="teal">
      <PageHeader eyebrow="Research in progress" title={b.title} accent="teal">
        <p className="lede max-w-3xl">{b.summary}</p>
      </PageHeader>
      <PageIndex items={INDEX} accent="teal" />
      <StudyRecord id="brfss" />
      <Section id="why" title="Two scores, two different questions" accent="teal">
        <div className="prose-body text-lg">{b.motivation.map((m) => <p key={m}>{m}</p>)}</div>
        <p className="mt-6"><ExternalLink href={b.about}>About the survey, CDC</ExternalLink></p>
      </Section>
      <Section id="review" title="What I record for each paper" accent="sky">
        <dl className="ledger">{b.track.map(([t, d, s]) => <div key={t}><dt>{t}</dt><dd>{d} <State s={s} /></dd></div>)}</dl>
      </Section>
      <Section id="data" title="What a dataset must offer" accent="lavender">
        <dl className="criteria">{b.criteria.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        <p className="prose-body mt-10">A predictor that exists in one survey year but not the next cannot be used in a fair comparison. I am listing which questions are available, where, and under what wording before choosing any.</p>
      </Section>
      <Section id="protocol" title="Three tests, each harder than the last" accent="gold" stack><Protocols /></Section>
      <Section id="plan" title="What happens next" accent="rose">
        <ol className="plan">{b.steps.map(([t, d, s]) => <li key={t}><div><h3>{t}</h3><p>{d}</p></div><State s={s} /></li>)}</ol>
        <p className="prose-body mt-10">There are no results on this page because there are none yet. When there are, they will sit beside the protocol that produced them.</p>
        <p className="mt-8"><Link to="/research" className="arrow-link">All research</Link></p>
      </Section>
    </article>
  );
}

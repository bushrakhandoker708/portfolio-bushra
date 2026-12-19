import { Link } from "../components/transition";
import { experiments } from "../data/lab";
import { architectures } from "../data/architecture";
import { ExternalLink, Figure, PageHeader, PageIndex, Section } from "../components/ui";
import { ErrorsByScore, LabelExplorer, MetricExplorer } from "../components/lab/LabCharts";
import { IntervalPlot } from "../components/research/charts";
import { Fork } from "../components/story";
import Scene3D from "../components/cosmos/Scene3D";
import { StudyRecord } from "../components/research/Evidence";
import WineWaffle from "../components/viz/WineWaffle";
import ArchitectureMap from "../components/ArchitectureMap";

const INDEX = [["data", "Data"], ["models", "Models"], ["results", "Results"], ["validation", "Validation"], ["decisions", "Decisions"], ["limitations", "Limits"]];

export default function LabExperiment() {
  const e = experiments.find((item) => item.slug === "wine-quality");
  const lead = e.cv.find((m) => m.label === "SVM, RBF");
  return (
    <article data-accent="teal">
      <PageHeader eyebrow="Machine learning coursework, autumn 2026" title="White wine quality classification" accent="teal" visual={<Scene3D className="h-[18rem] sm:h-[25rem]" shape={e.scene.shape} label="Three-dimensional linear decision boundary with its margin" hint={e.scene.hint} />}>
        <p className="lede max-w-3xl">I trained three classifiers to tell good white wines from poor ones using their chemistry. The best was right 77.46% of the time. It also missed four in every ten poor wines.</p>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">{e.links.map((link) => <ExternalLink key={link.href} href={link.href}>{link.label}</ExternalLink>)}</div>
        <p className="note mt-5">{e.context.text}</p>
      </PageHeader>
      <PageIndex items={INDEX} accent="teal" />
      <StudyRecord id="wine" />

      <Section id="data" title="Where is the line between good and poor?" accent="teal" stack>
        <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
          <div className="prose-body">
            <p>The UCI dataset holds 4,898 white wines, 11 chemical measurements for each, and a quality score. I removed 937 duplicate rows before splitting, which left 3,961.</p>
            <p>I called a wine good if it scored 6 or more. That choice shapes everything after it. Move the line and see how the two classes change.</p>
            <p>I kept 2,772 wines for training and 1,189 for testing, with the same mix of classes in both. Scaling was fitted inside each training fold, so test wines never influenced it.</p>
          </div>
          <LabelExplorer scores={e.dataset.scores} cut={e.dataset.cut} />
        </div>
      </Section>

      <Section id="models" title="Three ways to draw a boundary" accent="lavender" stack>
        <dl className="three-ways">
          {e.theory.map((t) => <div key={t.name}><dt>{t.name}</dt><dd><p className="formula">{t.formula}</p><p>{t.idea}</p></dd></div>)}
        </dl>
      </Section>

      <Section id="results" title="Accuracy says one thing, the wines say another" accent="gold" stack>
        <WineWaffle />
        <div className="mt-16 grid items-start gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
          <MetricExplorer metrics={e.metrics} models={e.models} />
          <div className="prose-body">
            <p>A rule that calls every wine good scores 65.94% accuracy, and 0.79 on F1. It finds no poor wines at all. That is why I report balanced accuracy and poor-wine recall beside the usual numbers.</p>
            <p>The RBF support vector machine led on this split. It still found only 58.02% of the poor wines.</p>
          </div>
        </div>
        <div className="mt-16 grid items-start gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
          <div className="prose-body">
            <p>Grouping the errors by original score showed where they come from. Wines scored 5 were wrong 43.3% of the time, against 18.2% for wines scored 6. The line I drew runs between them.</p>
          </div>
          <ErrorsByScore rows={e.errorsByScore} cut={e.dataset.cut} model={e.bestName} />
        </div>
        <div className="mt-16 max-w-5xl">
          {e.figures.map((f) => <Figure key={f.src} src={f.src} alt={f.alt} width={f.w} height={f.h} caption="ROC and precision–recall curves from my notebook, on the same held-out wines." />)}
        </div>
      </Section>

      <Section id="validation" title="How sure is the winner?" accent="sky">
        <IntervalPlot
          rows={e.cv.map((m) => ({ label: m.label, value: m.mean, lo: m.mean - m.sd, hi: m.mean + m.sd }))}
          domain={[0.8, 0.85]} ticks={[0.8, 0.81, 0.82, 0.83, 0.84, 0.85]} reference={lead.mean} format={(v) => v.toFixed(3)}
          ariaLabel={`Mean cross-validation F1 with one standard deviation either side. ${e.cv.map((m) => `${m.label} ${m.mean.toFixed(4)}`).join(", ")}.`}
        />
        <p className="note mt-4">Mean F1 over five folds, with one standard deviation either side. The scale starts at 0.80. This is spread between folds, not a confidence interval.</p>
        <p className="prose-body mt-8">The support vector machine beat k-NN by {e.cvGap}. Scores moved by about 0.01 from fold to fold, so another split could reverse the order. I would not call one better than the other from this.</p>
      </Section>

      <Section id="decisions" title="Choices that changed the answer" accent="rose" stack>
        <ol>{e.thinking.slice(1, 5).map((f, i) => <Fork key={f.question} n={i + 1} {...f} />)}</ol>
        <h3 className="mb-8 mt-12 text-3xl">The notebook, step by step</h3>
        <ArchitectureMap arch={architectures["wine-quality"]} />
      </Section>

      <Section id="limitations" title="What I would do differently" accent="lavender">
        <ul className="list-dash space-y-4 text-muted">{e.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
        <p className="prose-body mt-8">First I would tune for balanced accuracy and try class weights, then repeat the whole comparison over many splits. I would also try a model that keeps the order of the scores instead of cutting them in two.</p>
        <p className="mt-10 flex flex-wrap gap-x-8 gap-y-3"><Link to="/research/diffusion" className="arrow-link">The same problem in images</Link><Link to="/projects">All projects</Link></p>
      </Section>
    </article>
  );
}

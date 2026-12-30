import { Link } from "../components/transition";
import { PageHeader } from "../components/ui";
import { ManyPilots, RareClass, WeightOfAStroke } from "../components/viz/ThinkingFigures";
import { breakEven, turningWeight } from "../data/thinking";

const CASES = [
  {
    id: "strokes", accent: "sky", question: "Why did attention clean the background but harm the handwriting?",
    saw: "Under heavy noise, at step 175, the model with attention had 1.64% less error than the CNN. It looked like a small, clear win.",
    doubt: "A handwritten digit is mostly empty space. An average over every pixel can improve without the writing improving.",
    check: "I scored strokes and background separately. The background error fell by 11.82%. The stroke error rose by 2.99%.",
    now: `So the result depends on what a pixel is worth. If an error on a stroke counts about ${turningWeight.toFixed(1)} times as much as one in the background, the two models swap places. That is a choice about the purpose, and the average makes it silently.`,
    open: "It is not a rule: at step 100 the strokes improved too, by 0.84%. The model with attention was also larger, and I trained each one once, so I cannot say what caused the difference.",
    figure: <WeightOfAStroke />, to: "/research/diffusion", link: "The diffusion study",
  },
  {
    id: "minority", accent: "teal", question: "How can a classifier be accurate and still miss the wines that matter?",
    saw: "My best classifier labelled 77.46% of the wines correctly.",
    doubt: "About two thirds of the wines were good. A rule that always answers “good” would score 65.9% without learning anything.",
    check: "I looked at each class by itself. The model found 87.5% of the good wines and 58.0% of the poor ones.",
    now: `Accuracy rewards whichever class is larger. If poor wines were rarer than about ${(breakEven * 100).toFixed(0)}%, it would rank my model below the rule that never looks at the wine. The measure has to follow from which mistake costs more, and that has to be settled before training.`,
    open: "This comes from one split of the data. The ranking of my three classifiers could change with another.",
    figure: <RareClass />, to: "/projects/wine-quality", link: "The wine study",
  },
  {
    id: "pilot", accent: "lavender", question: "Why is a positive average not enough to say that a prompt is better?",
    saw: "In the Relevia pilot, the revised prompt scored 0.125 points higher for relevance.",
    doubt: "There were eight scenarios. A few different replies could have turned the sign around.",
    check: "The 95% interval ran from −0.875 to +1.125. It includes a clear improvement, a clear harm and no change at all.",
    now: "The pilot did not show that the prompt works, or that it fails. It showed that eight scenarios cannot answer the question. A useful next round needs more scenarios, and people who rate the replies without knowing which prompt wrote them.",
    open: "The ratings came from a coding agent that could see the conditions. Better statistics would not fix that.",
    figure: <ManyPilots />, to: "/research/relevia", link: "The Relevia study",
  },
];

export default function Thinking() {
  return (
    <article data-accent="champagne">
      <PageHeader title="How I think" accent="gold">
        <p className="lede max-w-3xl">Three results that looked better than they were, and how I found out. Each figure lets you change one assumption and see whether the conclusion survives.</p>
      </PageHeader>
      {CASES.map((c) => (
        <section key={c.id} id={c.id} className="think" data-accent={c.accent} aria-labelledby={`${c.id}-q`}>
          <div className="wrap">
            <div className="think__grid">
              <div>
                <h2 id={`${c.id}-q`}>{c.question}</h2>
                <dl>
                  <div><dt>What I saw</dt><dd>{c.saw}</dd></div>
                  <div><dt>What it left out</dt><dd>{c.doubt}</dd></div>
                  <div><dt>What I checked</dt><dd>{c.check}</dd></div>
                  <div data-now><dt>What I say now</dt><dd>{c.now}</dd></div>
                  <div><dt>Still open</dt><dd>{c.open}</dd></div>
                </dl>
              </div>
              <div className="think__figure">{c.figure}</div>
            </div>
            <p><Link to={c.to} className="arrow-link">{c.link}</Link></p>
          </div>
        </section>
      ))}
    </article>
  );
}

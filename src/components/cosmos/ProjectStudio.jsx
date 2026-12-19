import { useState } from "react";
import { Link } from "../transition";
import ModelStage from "../stage/ModelStage";

const ITEMS = [
  { slug: "studybuddy", model: "study", label: "StudyBuddy", note: "A desk for studying, with a surface you can type.", alt: "Model of a desk with an open notebook. A wavy mathematical surface stands above its pages, beside a small tree and an hourglass." },
  { slug: "relevia-app", model: "runtime", label: "Relevia", note: "A language model that runs on the reader’s own laptop.", alt: "A row of twenty-eight translucent plates, one for each layer of a language model, with a gate at the end." },
  { slug: "bushal", model: "shop", label: "Bushal", note: "A shop, and what happens when two people want the last item.", alt: "Model of a small green shop with a striped awning and one gift box in front." },
  { slug: "hexalock", model: "locker", label: "HEXALOCK", note: "Six doors, one keypad and every way a delivery can go wrong.", alt: "Model of a steel parcel locker with six numbered doors and a keypad." },
];
// The locker shows its state on a display, so it needs one even when it is only being looked at.
const STATE = { locker: { state: "Idle", message: "Open the project to try me.", boxes: Array.from({ length: 6 }, (_, i) => ({ pin: i === 1 ? "000000" : null })), at: null, buffer: "", left: 0 }, shop: { stock: 1 } };

/** One project at a time. Choosing another replaces the model, so only one is ever loaded. */
export default function ProjectStudio() {
  const [at, setAt] = useState(0);
  const item = ITEMS[at];
  return (
    <div className="project-studio">
      <ModelStage key={item.model} name={item.model} state={STATE[item.model]} label={item.alt} shared priority />
      <div role="group" aria-label="Choose a project" className="segmented segmented--wrap">
        {ITEMS.map((x, i) => <button key={x.slug} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{x.label}</button>)}
      </div>
      <p className="project-studio__caption" aria-live="polite">{item.note} <Link to={`/projects/${item.slug}`}>Open {item.label}</Link></p>
    </div>
  );
}

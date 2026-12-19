import { repoFile } from "../data/site";
import { MediaReveal } from "./MediaMotion";
import { Section, SmartLink } from "./ui";

const DECISIONS = {
  "relevia-app": [
    { question: "Should chats be saved?", alternative: "Save every conversation automatically", choice: "Keep chats in memory; save only when the user opts in", why: "A conversation should not become a lasting record by default. Saved turns expire after 24 hours, and sensitive-content rules disable saving for that session. Deletion also invalidates pending writes so a late response cannot restore a cleared conversation.", source: repoFile("relevia", "src/services/chatStorage.js") },
    { question: "What happens before the model sees a message?", alternative: "Send every message straight to the model", choice: "Check the input first and route recognised urgent messages", why: "The application can return a fixed response without waiting for model inference. Its rules also use recent context and can ask a check-in question for ambiguous input. This reduces reliance on the model for those cases, but the rules still miss language outside their coverage.", source: "/research/relevia#safety" },
    { question: "When may a reply appear on screen?", alternative: "Display every token as soon as it arrives", choice: "Release completed sentences after the reply guard checks them", why: "A partial sentence can change meaning as more words arrive. Buffering it gives the guard a complete sentence to inspect before display. That adds waiting time; it also cannot catch meanings that the guard’s rules do not recognise.", source: repoFile("relevia", "src/services/releasePolicy.js") },
    { question: "Which model, on which device?", alternative: "Load the same large model for every visitor", choice: "Choose a model tier that fits the device", why: "Browser memory and GPU support constrain what can run locally. The configuration provides smaller model options and fixed fallbacks when inference is unavailable. Device selection is a compatibility measure, not a guarantee of speed or reply quality.", source: repoFile("relevia", "src/services/modelConfig.js") },
  ],
  studybuddy: [
    { question: "Where should mathematical expressions be evaluated?", alternative: "Send every expression to a hosted maths service", choice: "Evaluate and plot in the browser", why: "mathjs provides numerical evaluation without a request for each plot. A separate symbolic worker was intended to add exact results, but the current worker is a placeholder. The working numerical plots and unfinished symbolic analysis are separate parts of the project." },
    { question: "Build the plotting interface from scratch?", alternative: "Write the entire plot renderer in Three.js", choice: "Use Plotly for mathematical plots", why: "Plotly supplies axes, camera controls, traces and hover inspection. That lets the graphing code concentrate on evaluating expressions and constructing coordinates. The 3D models on this portfolio use Three.js; StudyBuddy’s plots use Plotly." },
    { question: "How should study time survive a slow or hidden tab?", alternative: "Treat each timer callback as one elapsed second", choice: "Calculate elapsed time from timestamps", why: "Browsers can delay callbacks. Calculating the difference between timestamps keeps the displayed duration tied to elapsed time. Session records are grouped by subject and date, and failed offline writes are queued for a later sync.", source: repoFile("study-buddy", "src/pages/Session.jsx") },
  ],
  bushal: [
    { question: "Where should stock rules live?", alternative: "Rely on checks in the shopping interface", choice: "Enforce inventory changes in database functions", why: "Interface checks help a shopper, but they cannot coordinate concurrent orders. PostgreSQL transactions keep related inventory updates together, while database policies control which account can perform each operation." },
    { question: "When should stock go down?", alternative: "Check stock at checkout and reduce it later, at confirmation", choice: "Lock, check and reduce stock in one checkout transaction", why: "Earlier migrations waited for confirmation, which left time for two orders to claim the same item. Migration 043 locks each product row, checks it and reduces it together. An inventory_reduced flag stops a later confirmation from reducing the same order again.", source: repoFile("bushal", "supabase/migrations/043_atomic_checkout_rpc.sql") },
    { question: "Where should analytics run?", alternative: "Perform forecasting during a shopper’s request", choice: "Run analytics in a separate Python service", why: "Segmentation and forecasting can run separately from the storefront. The Python service writes its results back to the database, where the application can read them without recalculating them during checkout." },
  ],
  hexalock: [
    { question: "How should the locker’s control logic be expressed?", alternative: "Use one long chain of conditional statements", choice: "Represent states and guarded transitions in Stateflow", why: "Authentication, keypad confirmation, sensors and timeouts change the controller’s state. Drawing the transitions makes normal operation and failure paths explicit in the same model." },
    { question: "Is a random PIN necessarily unique?", alternative: "Generate a PIN and assume it is unused", choice: "Check a candidate against the active PINs", why: "Random generation can produce a collision. The storage workflow includes a separate CheckPIN state that rejects a candidate already associated with an occupied compartment." },
    { question: "Should the dashboard control the doors?", alternative: "Let display state decide whether a locker is open", choice: "Let the controller decide and the dashboard reflect it", why: "The interface must show the controller’s state consistently. Keeping that boundary clear helps distinguish an animation on the dashboard from a valid transition in the locker model." },
  ],
};

export default function ProjectDecisions({ slug, accent }) {
  const decisions = DECISIONS[slug];
  if (!decisions) return null;
  return <Section id="decisions" title={slug === "hexalock" ? "Choices behind the model" : "Choices I made"} accent={accent}>
    <div className="decision-list">
      {decisions.map((decision) => <MediaReveal key={decision.question} className="decision-row">
        <div><h3 className="text-2xl">{decision.question}</h3>
          <p className="mt-4 text-sm text-faint"><span className="sr-only">Alternative: </span><s>{decision.alternative}</s></p>
          <p className="mt-2 text-base font-medium text-ink"><span className="mr-2 text-sm text-teal">Chosen</span>{decision.choice}</p>
        </div>
        <div><p className="text-muted">{decision.why}</p>{decision.source && <p className="mt-3 text-sm"><SmartLink href={decision.source}>Implementation and evidence</SmartLink></p>}</div>
      </MediaReveal>)}
    </div>
  </Section>;
}

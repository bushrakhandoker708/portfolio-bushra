import { useEffect, useMemo, useState } from "react";
import { SENTENCES, WORDS } from "../../data/streamed";
import ModelStage, { isCalm } from "../stage/ModelStage";

/** Two release policies on one stream: show every word at once, or only finished sentences that pass the check. */
export default function ReleaseGate({ stage }) {
  const [policy, setPolicy] = useState("sentence");
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(false);
  const done = at >= WORDS.length;
  useEffect(() => {
    if (!running || done) return undefined;
    const t = window.setTimeout(() => setAt((n) => n + 1), 190);
    return () => window.clearTimeout(t);
  }, [running, at, done]);
  const start = (p = policy) => { setPolicy(p); setAt(isCalm() ? WORDS.length : 0); setRunning(!isCalm()); };
  const made = WORDS.slice(0, at);
  const shown = useMemo(() => {
    if (done) return SENTENCES.filter((s) => !s.held).map((s) => s.text).join(" ");
    if (policy === "word") return made.map((x) => x.w).join(" ");
    const out = [];
    for (const [n, s] of SENTENCES.entries()) {
      if (!made.some((x) => x.n === n && x.last)) break;
      // Once a sentence fails, nothing more streams until the whole reply has been checked.
      if (s.held) break;
      out.push(s.text);
    }
    return out.join(" ");
  }, [made, policy, done]);
  const exposed = policy === "word" && made.some((x) => x.held && /\d/.test(x.w));
  const state = useMemo(() => ({ words: at, policy, sentences: SENTENCES }), [at, policy]);
  return (
    <div className="try">
      <ModelStage name="runtime" state={state} label="Twenty-eight translucent plates in a row, one for each layer of a language model. Words pass through them and gather at a gate in front of the reader." {...stage} />
      <section id="try" aria-label="Try it" className="try__panel">
        <h2>When may a reply appear?</h2>
        <p>The model writes one word at a time, on the reader’s own laptop. Relevia waits for a finished sentence and checks it before showing it.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={`btn ${policy === "sentence" ? "btn-primary" : "btn-quiet"}`} onClick={() => start("sentence")}>Checked sentences</button>
          <button type="button" className={`btn ${policy === "word" ? "btn-primary" : "btn-quiet"}`} onClick={() => start("word")}>Every word at once</button>
        </div>
        <dl className="gate">
          <div><dt>The model writes</dt><dd className="gate__raw">{made.map((x, i) => <span key={i} data-held={x.held}>{x.w} </span>)}{running && !done && <i aria-hidden="true" />}</dd></div>
          <div><dt>The reader sees</dt><dd aria-live="polite">{shown || (at ? "…" : "Choose a policy to begin.")}</dd></div>
        </dl>
        <p className="race__end" role="status">{done ? (policy === "word" ? "The final reply is clean, but the invented number was on screen while it streamed." : "The invented number never reached the screen. The price is a short wait for each sentence.") : exposed ? "An unverified number is on screen." : ""}</p>
        <p className="note">An illustration with one rule and a made-up reply, not a recording. Relevia uses the sentence policy. “Every word at once” is a research baseline and is never used in the app. Rules like this catch patterns, not meaning.</p>
      </section>
    </div>
  );
}

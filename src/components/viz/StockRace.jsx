import { useEffect, useState } from "react";
import ModelStage, { isCalm } from "../stage/ModelStage";

/* Two orders for one item. The steps are fixed so that the same race always has the same result. */
const RUNS = {
  late: {
    label: "Check now, reduce later",
    steps: [
      { who: "a", text: "Reads stock: 1", stock: 1 }, { who: "b", text: "Reads stock: 1", stock: 1 },
      { who: "a", text: "Order placed", stock: 1 }, { who: "b", text: "Order placed", stock: 1 },
      { who: "a", text: "Confirmed, stock − 1", stock: 0 }, { who: "b", text: "Confirmed, stock − 1", stock: -1, bad: true },
    ],
    end: "Two people have bought one item. Each check was right when it was made, and wrong by the time it was used.",
  },
  lock: {
    label: "Lock, check and reduce together",
    steps: [
      { who: "a", text: "Locks the row", stock: 1 }, { who: "b", text: "Waits for the lock", stock: 1, wait: true },
      { who: "a", text: "Reads 1, reduces, creates the order", stock: 0 }, { who: "a", text: "Commits, lock released", stock: 0 },
      { who: "b", text: "Takes the lock, reads 0", stock: 0 }, { who: "b", text: "Refused: out of stock", stock: 0, good: true },
    ],
    end: "One order, one refusal. The second shopper waits a moment and then gets a true answer.",
  },
};

export default function StockRace({ stage }) {
  const [mode, setMode] = useState("late");
  const [at, setAt] = useState(0);
  const run = RUNS[mode];
  const over = at >= run.steps.length;
  useEffect(() => {
    if (at === 0 || over) return undefined;
    const t = window.setTimeout(() => setAt((n) => n + 1), 850);
    return () => window.clearTimeout(t);
  }, [at, over]);
  const start = (m) => { setMode(m); setAt(isCalm() ? RUNS[m].steps.length : 1); };
  const stock = at === 0 ? 1 : run.steps[Math.min(at, run.steps.length) - 1].stock;
  return (
    <div className="try">
      <ModelStage name="shop" state={{ stock }} label="Model of a small green shop with a striped awning. One gift box stands on a pedestal in front." {...stage} />
      <section id="try" aria-label="Try it" className="try__panel">
        <h2>The last one in the shop</h2>
        <p>Two shoppers press “buy” at the same moment. One gift is left. What happens depends on when the database reduces the stock.</p>
        <div className="flex flex-wrap gap-3">{Object.entries(RUNS).map(([k, r]) => <button key={k} type="button" className={`btn ${mode === k && at > 0 ? "btn-primary" : "btn-quiet"}`} onClick={() => start(k)}>{r.label}</button>)}</div>
        <p className="race__stock" aria-live="polite">Stock <span className="num" data-bad={stock < 0}>{stock < 0 ? `−${-stock}` : stock}</span></p>
        <div className="race" data-started={at > 0}>
          <p>First shopper</p><p>Second shopper</p>
          <ol>
            {run.steps.map((s, i) => <li key={s.who + s.text} data-who={s.who} data-on={i < at} data-tone={s.bad ? "bad" : s.good ? "good" : s.wait ? "wait" : undefined}>{s.text}</li>)}
          </ol>
        </div>
        <p className="race__end" role="status">{over ? run.end : ""}</p>
        <p className="note">A step-by-step illustration. Bushal’s earlier migrations reduced stock at confirmation. Migration 043 replaced that with one locked transaction. The repository does not yet include a concurrency test.</p>
      </section>
    </div>
  );
}
